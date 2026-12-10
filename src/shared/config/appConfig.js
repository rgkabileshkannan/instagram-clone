const env = import.meta.env ?? {};
const defaultHost =
  typeof window === "undefined" ? "localhost" : window.location.hostname;
const defaultProtocol =
  typeof window !== "undefined" && window.location.protocol === "https:"
    ? "https:"
    : "http:";

function readPositiveNumber(name, fallback) {
  const raw = env[name];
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

const apiUrl = new URL(
  env.VITE_API_URL?.trim() || `${defaultProtocol}//${defaultHost}:3001/`,
);
if (!["http:", "https:"].includes(apiUrl.protocol) || apiUrl.search || apiUrl.hash) {
  throw new Error("VITE_API_URL must be an HTTP(S) URL without query or hash.");
}

export const API_BASE_URL = `${apiUrl.origin}${apiUrl.pathname.replace(/\/?$/, "/")}`;
export const MAX_MEDIA_SIZE_MB = readPositiveNumber(
  "VITE_MAX_MEDIA_SIZE_MB",
  30,
);
export const MAX_MEDIA_SIZE_BYTES = MAX_MEDIA_SIZE_MB * 1024 * 1024;
export const MAX_REQUEST_SIZE_MB = readPositiveNumber(
  "VITE_MAX_REQUEST_SIZE_MB",
  50,
);
export const MAX_REQUEST_SIZE_BYTES = MAX_REQUEST_SIZE_MB * 1024 * 1024;
export const MAX_VIDEO_DURATION_SECONDS = readPositiveNumber(
  "VITE_MAX_VIDEO_DURATION_SECONDS",
  30,
);
export const STORY_DURATION_HOURS = readPositiveNumber(
  "VITE_STORY_DURATION_HOURS",
  24,
);
export const STORY_DURATION_MS = STORY_DURATION_HOURS * 60 * 60 * 1000;
export const IMAGE_STORY_DURATION_MS = readPositiveInteger(
  "VITE_IMAGE_STORY_DURATION_MS",
  5000,
);
export const MAX_STORY_CAPTION_LENGTH = readPositiveInteger(
  "VITE_MAX_STORY_CAPTION_LENGTH",
  300,
);
export const MAX_CHAT_MESSAGE_LENGTH = readPositiveInteger(
  "VITE_MAX_CHAT_MESSAGE_LENGTH",
  2000,
);

export function getChatSocketUrl(username) {
  const url = new URL("/chat", API_BASE_URL);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.searchParams.set("username", username);
  return url.toString();
}
