import { App } from "@tinyhttp/app";
import { cors } from "@tinyhttp/cors";
import { watch } from "chokidar";
import { Low } from "lowdb";
import { JSONFile } from "lowdb/node";
import { json } from "milliparsec";
import { resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { NormalizedAdapter } from "json-server/lib/adapters/normalized-adapter.js";
import { Observer } from "json-server/lib/adapters/observer.js";
import { parseWhere } from "json-server/lib/parse-where.js";
import { isItem, Service } from "json-server/lib/service.js";

const dbPath = resolve(
  process.env.DB_FILE ?? fileURLToPath(new URL("./db.json", import.meta.url)),
);
const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? "localhost";
const observer = new Observer(
  new NormalizedAdapter(new JSONFile(dbPath)),
);
const db = new Low(observer, {});

await db.read();

let writing = false;
observer.onWriteStart = () => {
  writing = true;
};
observer.onWriteEnd = () => {
  writing = false;
};

const now = Date.now();
let migratedStories = false;
db.data.story = Array.isArray(db.data.story) ? db.data.story : [];
db.data.story.forEach((story) => {
  if (!story.createdAt) {
    story.createdAt = new Date(now).toISOString();
    migratedStories = true;
  }

  if (!story.expiresAt) {
    const createdAt = Date.parse(story.createdAt);
    const createdAtTime = Number.isFinite(createdAt) ? createdAt : now;
    story.expiresAt = new Date(createdAtTime + 24 * 60 * 60 * 1000).toISOString();
    migratedStories = true;
  }

  if (!Array.isArray(story.viewers)) {
    story.viewers = [];
    migratedStories = true;
  }

  if (typeof story.caption !== "string") {
    story.caption = "";
    migratedStories = true;
  }

  if (!story.mediaType) {
    const media = story.postImage ?? story.media ?? "";
    story.mediaType =
      media.startsWith("data:video/") ||
      /\.(mp4|webm|mov)(?:$|\?)/i.test(media)
        ? "video"
        : "image";
    migratedStories = true;
  }
});

if (migratedStories) {
  await db.write();
}

const service = new Service(db);
const app = new App();
const reservedQueryKeys = new Set([
  "_sort",
  "_page",
  "_per_page",
  "_embed",
  "_where",
]);

function parseListParams(req) {
  const params = new URLSearchParams(req.url.split("?")[1] ?? "");
  const filters = new URLSearchParams();

  for (const [key, value] of params.entries()) {
    if (!reservedQueryKeys.has(key)) {
      filters.append(key, value);
    }
  }

  let where = parseWhere(filters.toString());
  const rawWhere = params.get("_where");

  if (rawWhere) {
    try {
      const parsedWhere = JSON.parse(rawWhere);
      if (typeof parsedWhere === "object" && parsedWhere !== null) {
        where = parsedWhere;
      }
    } catch {
      // Fall back to the standard query parameters when _where is invalid.
    }
  }

  const page = Number.parseInt(params.get("_page"), 10);
  const perPage = Number.parseInt(params.get("_per_page"), 10);

  return {
    where,
    sort: params.get("_sort") ?? undefined,
    page: Number.isNaN(page) ? undefined : page,
    perPage: Number.isNaN(perPage) ? undefined : perPage,
    embed: req.query._embed,
  };
}

function withBody(action) {
  return async (req, res, next) => {
    const { name = "" } = req.params;

    if (!isItem(req.body)) {
      res.status(400).json({ error: "Body must be a JSON object" });
      return;
    }

    res.locals.data = await action(name, req.body);
    next?.();
  };
}

function withIdAndBody(action) {
  return async (req, res, next) => {
    const { name = "", id = "" } = req.params;

    if (!isItem(req.body)) {
      res.status(400).json({ error: "Body must be a JSON object" });
      return;
    }

    res.locals.data = await action(name, id, req.body);
    next?.();
  };
}

app
  .use((req, res, next) =>
    cors({
      allowedHeaders: req.headers["access-control-request-headers"]
        ?.split(",")
        .map((header) => header.trim()),
    })(req, res, next),
  )
  .options("*", cors());

app.use(json({ payloadLimit: 50 * 1024 * 1024 }));

app.get("/", (_req, res) => res.json(db.data));
app.get("/:name", (req, res, next) => {
  const { name = "" } = req.params;
  const { where, sort, page, perPage, embed } = parseListParams(req);

  res.locals.data = service.find(name, {
    where,
    sort,
    page,
    perPage,
    embed,
  });
  next?.();
});
app.get("/:name/:id", (req, res, next) => {
  const { name = "", id = "" } = req.params;
  res.locals.data = service.findById(name, id, req.query);
  next?.();
});
app.post("/:name", withBody(service.create.bind(service)));
app.put("/:name", withBody(service.update.bind(service)));
app.put("/:name/:id", withIdAndBody(service.updateById.bind(service)));
app.patch("/:name", withBody(service.patch.bind(service)));
app.patch("/:name/:id", withIdAndBody(service.patchById.bind(service)));
app.delete("/:name/:id", async (req, res, next) => {
  const { name = "", id = "" } = req.params;
  res.locals.data = await service.destroyById(
    name,
    id,
    req.query._dependent,
  );
  next?.();
});
app.use("/:name", (req, res) => {
  const { data } = res.locals;

  if (data === undefined) {
    res.status(404).json({ error: "Not Found" });
    return;
  }

  if (req.method === "POST") {
    res.status(201);
  }

  res.json(data);
});

watch(dbPath).on("change", () => {
  if (!writing) {
    db.read().catch((error) => {
      console.error("Unable to reload database:", error);
    });
  }
});

app.listen(port, host, () => {
  console.log(`JSON Server started at http://${host}:${port}`);
  console.log(`Watching ${dbPath}`);
  console.log(`Media request limit: 50 MiB`);
  console.log(`Endpoints: ${Object.keys(db.data).join(", ")}`);
});
