const env = import.meta.env ?? {};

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

export const MAX_MEDIA_SIZE_MB = readPositiveNumber(
  "VITE_MAX_MEDIA_SIZE_MB",
  1,
);
export const MAX_MEDIA_SIZE_BYTES = MAX_MEDIA_SIZE_MB * 1024 * 1024;
export const MAX_REQUEST_SIZE_MB = readPositiveNumber(
  "VITE_MAX_REQUEST_SIZE_MB",
  2,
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
