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
import { Buffer } from "node:buffer";
import {
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { WebSocket, WebSocketServer } from "ws";

try {
  process.loadEnvFile();
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

function readPositiveNumber(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;

  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive number.`);
  }
  return value;
}

function readPositiveInteger(name, fallback) {
  const value = readPositiveNumber(name, fallback);
  if (!Number.isInteger(value)) {
    throw new Error(`${name} must be a positive integer.`);
  }
  return value;
}

const port = readPositiveInteger("PORT", 3001);
if (port > 65535) throw new Error("PORT must be between 1 and 65535.");
const host = process.env.HOST?.trim() || "localhost";
const corsOrigins = (process.env.CORS_ORIGINS ??
  "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
if (corsOrigins.length === 0) {
  throw new Error("CORS_ORIGINS must contain at least one origin.");
}
const maxRequestSizeBytes =
  readPositiveNumber("VITE_MAX_REQUEST_SIZE_MB", 50) * 1024 * 1024;
const maxMediaSizeMb = readPositiveNumber("VITE_MAX_MEDIA_SIZE_MB", 30);
const maxMediaSizeBytes = maxMediaSizeMb * 1024 * 1024;
const maxChatPayloadBytes = readPositiveInteger("CHAT_MAX_PAYLOAD_BYTES", 8192);
const maxChatMessageLength = readPositiveInteger(
  "VITE_MAX_CHAT_MESSAGE_LENGTH",
  2000,
);
const storyDurationMs =
  readPositiveNumber("VITE_STORY_DURATION_HOURS", 24) * 60 * 60 * 1000;

const dbPath = resolve(
  process.env.DB_FILE ?? fileURLToPath(new URL("./db.json", import.meta.url)),
);
const chatDbPath = resolve(
  process.env.CHAT_DB_FILE ??
    fileURLToPath(new URL("./chat-messages.json", import.meta.url)),
);
const observer = new Observer(
  new NormalizedAdapter(new JSONFile(dbPath)),
);
const db = new Low(observer, {});
const chatDb = new Low(new JSONFile(chatDbPath), { messages: [] });

await db.read();
await chatDb.read();
chatDb.data.messages = Array.isArray(chatDb.data.messages)
  ? chatDb.data.messages
  : [];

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
    story.expiresAt = new Date(createdAtTime + storyDurationMs).toISOString();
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
const passwordHashBytes = 64;
const reservedQueryKeys = new Set([
  "_sort",
  "_page",
  "_per_page",
  "_embed",
  "_where",
]);

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return {
    passwordSalt: salt,
    passwordHash: scryptSync(password, salt, passwordHashBytes).toString("hex"),
  };
}

function passwordMatches(account, password) {
  if (!account.passwordHash || !account.passwordSalt) {
    return account.password === password;
  }

  const expected = Buffer.from(account.passwordHash, "hex");
  const actual = scryptSync(password, account.passwordSalt, passwordHashBytes);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function publicUser(account) {
  const result = { ...account };
  delete result.password;
  delete result.passwordHash;
  delete result.passwordSalt;
  return result;
}

function publicData(name, data) {
  if (name !== "user" || data == null) return data;
  return Array.isArray(data) ? data.map(publicUser) : publicUser(data);
}

function rejectOversizedMedia(body, res) {
  const hasOversizedMedia = ["profileImage", "postImage", "media"].some(
    (key) => {
      const value = body[key];
      if (typeof value !== "string" || !value.startsWith("data:")) return false;

      const separator = value.indexOf(",");
      const header = value.slice(0, separator);
      const content = value.slice(separator + 1);
      const size = header.endsWith(";base64")
        ? Buffer.from(content, "base64").length
        : Buffer.byteLength(content);
      return size > maxMediaSizeBytes;
    },
  );

  if (!hasOversizedMedia) return false;

  res.status(413).json({
    error: `Media files must be ${maxMediaSizeMb} MB or smaller.`,
  });
  return true;
}

let migratedPasswords = false;
for (const account of db.data.user ?? []) {
  if (typeof account.password === "string" && !account.passwordHash) {
    const hashedPassword = hashPassword(account.password);
    delete account.password;
    Object.assign(account, hashedPassword);
    migratedPasswords = true;
  }
}

if (migratedPasswords) {
  await db.write();
}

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
    if (rejectOversizedMedia(req.body, res)) return;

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
    if (rejectOversizedMedia(req.body, res)) return;

    res.locals.data = await action(name, id, req.body);
    next?.();
  };
}

app
  .use((req, res, next) =>
    cors({
      origin: corsOrigins,
      allowedHeaders: req.headers["access-control-request-headers"]
        ?.split(",")
        .map((header) => header.trim()),
    })(req, res, next),
  )
  .options("*", cors({ origin: corsOrigins }));

app.use(json({ payloadLimit: maxRequestSizeBytes }));

app.post("/auth/login", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (
    typeof username !== "string" ||
    !username.trim() ||
    typeof password !== "string" ||
    !password ||
    password.length > 256
  ) {
    res.status(400).json({ error: "Enter a username and password." });
    return;
  }

  const identity = username.trim().toLowerCase();
  const account = db.data.user?.find(
    (user) =>
      (typeof user.username === "string" &&
        user.username.toLowerCase() === identity) ||
      (typeof user.email === "string" &&
        user.email.toLowerCase() === identity),
  );
  if (!account || !passwordMatches(account, password)) {
    res.status(401).json({ error: "Invalid username or password." });
    return;
  }

  // Upgrade existing demo accounts the next time they sign in.
  if (account.password && !account.passwordHash) {
    const hashedPassword = hashPassword(password);
    delete account.password;
    Object.assign(account, hashedPassword);
    try {
      await db.write();
    } catch (error) {
      console.error("Unable to upgrade stored password:", error);
      res.status(500).json({ error: "Unable to sign in. Please try again." });
      return;
    }
  }

  res.json(publicUser(account));
});

app.post("/auth/signup", async (req, res) => {
  const { fullname, email, username, password, profileImage } = req.body ?? {};
  if (
    typeof fullname !== "string" ||
    !fullname.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    typeof username !== "string" ||
    !username.trim() ||
    typeof password !== "string" ||
    !password ||
    password.length > 256 ||
    typeof profileImage !== "string"
  ) {
    res.status(400).json({ error: "Complete all required fields." });
    return;
  }
  if (rejectOversizedMedia({ profileImage }, res)) return;

  const users = db.data.user;
  if (!Array.isArray(users) || !Array.isArray(db.data.profiles)) {
    res.status(500).json({ error: "Account storage is unavailable." });
    return;
  }

  const cleanFullname = fullname.trim();
  const cleanEmail = email.trim();
  const cleanUsername = username.trim();
  const duplicate = users.some(
    (user) =>
      (typeof user.username === "string" &&
        user.username.toLowerCase() === cleanUsername.toLowerCase()) ||
      (typeof user.email === "string" &&
        user.email.toLowerCase() === cleanEmail.toLowerCase()),
  );
  if (duplicate) {
    res.status(409).json({ error: "Username or email already exists." });
    return;
  }

  let newUser;
  try {
    newUser = await service.create("user", {
      fullname: cleanFullname,
      email: cleanEmail,
      username: cleanUsername,
      role: "user",
      ...hashPassword(password),
    });
  } catch (error) {
    console.error("Unable to create account:", error);
    res.status(500).json({ error: "Unable to create account." });
    return;
  }
  if (!newUser) {
    res.status(500).json({ error: "Unable to create account." });
    return;
  }

  try {
    const profile = await service.create("profiles", {
      fullname: cleanFullname,
      username: cleanUsername,
      profileImage,
      bio: "",
      followers: 0,
      following: 0,
    });
    if (!profile) throw new Error("Unable to create profile.");
  } catch (error) {
    try {
      await service.destroyById("user", newUser.id);
    } catch (rollbackError) {
      console.error("Unable to roll back account signup:", rollbackError);
    }
    console.error("Unable to create profile during signup:", error);
    res.status(500).json({ error: "Unable to create account. Please try again." });
    return;
  }

  res.status(201).json(publicUser(newUser));
});

app.get("/", (_req, res) =>
  res.json({ ...db.data, user: publicData("user", db.data.user) }),
);
app.post("/user", (_req, res) => {
  res.status(405).json({ error: "Create accounts through /auth/signup." });
});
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
  const { name = "" } = req.params;
  const { data } = res.locals;

  if (data === undefined) {
    res.status(404).json({ error: "Not Found" });
    return;
  }

  if (req.method === "POST") {
    res.status(201);
  }

  res.json(publicData(name, data));
});

watch(dbPath).on("change", () => {
  if (!writing) {
    db.read().catch((error) => {
      console.error("Unable to reload database:", error);
    });
  }
});

const httpServer = app.listen(
  port,
  () => {
    console.log(`JSON Server started at http://${host}:${port}`);
    console.log(`Chat WebSocket available at ws://${host}:${port}/chat`);
    console.log(`Watching ${dbPath}`);
    console.log(
      `Media request limit: ${maxRequestSizeBytes / (1024 * 1024)} MiB`,
    );
    console.log(`Endpoints: ${Object.keys(db.data).join(", ")}`);
  },
  host,
);
const chatServer = new WebSocketServer({
  server: httpServer,
  path: "/chat",
  maxPayload: maxChatPayloadBytes,
});
let messageQueue = Promise.resolve();

function sendChatError(socket, message) {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: "error", message }));
  }
}

function isConversationMessage(message, firstUser, secondUser) {
  return (
    (message.sender === firstUser && message.recipient === secondUser) ||
    (message.sender === secondUser && message.recipient === firstUser)
  );
}

function broadcastToConversation(sender, recipient, event) {
  const encodedEvent = JSON.stringify(event);
  for (const client of chatServer.clients) {
    if (
      client.readyState === WebSocket.OPEN &&
      (client.username === sender || client.username === recipient)
    ) {
      client.send(encodedEvent);
    }
  }
}

function queueChatOperation(socket, operation) {
  messageQueue = messageQueue
    .then(operation)
    .catch((error) => {
      console.error("Unable to save chat message:", error);
      sendChatError(socket, "Unable to save the message. Please try again.");
    });
}

chatServer.on("connection", (socket, request) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host}`);
  const username = requestUrl.searchParams.get("username");
  const isRegisteredUser = db.data.user?.some(
    (account) => account.username === username && account.role === "user",
  );

  if (!username || !isRegisteredUser) {
    socket.close(1008, "Sign in with a valid user account.");
    return;
  }

  socket.username = username;
  socket.send(
    JSON.stringify({
      type: "history",
      messages: chatDb.data.messages.filter(
        (message) =>
          message.sender === username || message.recipient === username,
      ),
    }),
  );

  socket.on("message", (data) => {
    let payload;
    try {
      payload = JSON.parse(data.toString());
    } catch {
      sendChatError(socket, "Invalid message.");
      return;
    }

    if (payload?.type === "message") {
      const recipient = payload.recipient;
      const text = typeof payload.text === "string" ? payload.text.trim() : "";
      const isRegisteredRecipient = db.data.user?.some(
        (account) => account.username === recipient && account.role === "user",
      );

      if (
        !isRegisteredRecipient ||
        recipient === username ||
        !text ||
        text.length > maxChatMessageLength ||
        (payload.replyToId !== undefined &&
          typeof payload.replyToId !== "string")
      ) {
        sendChatError(socket, "Invalid message or recipient.");
        return;
      }

      queueChatOperation(socket, async () => {
        if (payload.replyToId) {
          const replyTarget = chatDb.data.messages.find(
            (message) => message.id === payload.replyToId,
          );
          if (
            !replyTarget ||
            !isConversationMessage(replyTarget, username, recipient)
          ) {
            sendChatError(socket, "The message you are replying to is unavailable.");
            return;
          }
        }

        const message = {
          id: randomUUID(),
          sender: username,
          recipient,
          text,
          createdAt: new Date().toISOString(),
          ...(payload.replyToId ? { replyToId: payload.replyToId } : {}),
        };
        chatDb.data.messages.push(message);
        try {
          await chatDb.write();
        } catch (error) {
          chatDb.data.messages = chatDb.data.messages.filter(
            (storedMessage) => storedMessage.id !== message.id,
          );
          throw error;
        }

        broadcastToConversation(username, recipient, {
          type: "message",
          message,
        });
      });
      return;
    }

    if (payload?.type === "edit") {
      const text = typeof payload.text === "string" ? payload.text.trim() : "";
      if (
        typeof payload.messageId !== "string" ||
        !text ||
        text.length > maxChatMessageLength
      ) {
        sendChatError(socket, "Invalid message edit.");
        return;
      }

      queueChatOperation(socket, async () => {
        const message = chatDb.data.messages.find(
          (item) => item.id === payload.messageId,
        );
        if (!message || message.sender !== username) {
          sendChatError(socket, "Only your own messages can be edited.");
          return;
        }

        const previousText = message.text;
        const previousEditedAt = message.editedAt;
        message.text = text;
        message.editedAt = new Date().toISOString();
        try {
          await chatDb.write();
        } catch (error) {
          message.text = previousText;
          if (previousEditedAt === undefined) {
            delete message.editedAt;
          } else {
            message.editedAt = previousEditedAt;
          }
          throw error;
        }

        broadcastToConversation(message.sender, message.recipient, {
          type: "messageUpdated",
          message,
        });
      });
      return;
    }

    if (payload?.type === "unsend") {
      if (typeof payload.messageId !== "string") {
        sendChatError(socket, "Invalid message.");
        return;
      }

      queueChatOperation(socket, async () => {
        const messageIndex = chatDb.data.messages.findIndex(
          (item) => item.id === payload.messageId,
        );
        const message = chatDb.data.messages[messageIndex];
        if (!message || message.sender !== username) {
          sendChatError(socket, "Only your own messages can be unsent.");
          return;
        }

        const [removedMessage] = chatDb.data.messages.splice(messageIndex, 1);
        try {
          await chatDb.write();
        } catch (error) {
          chatDb.data.messages.splice(messageIndex, 0, removedMessage);
          throw error;
        }

        broadcastToConversation(message.sender, message.recipient, {
          type: "messageDeleted",
          messageId: message.id,
        });
      });
      return;
    }

    sendChatError(socket, "Unsupported chat action.");
  });

  socket.on("error", (error) => {
    console.error("Chat WebSocket error:", error);
  });
});
