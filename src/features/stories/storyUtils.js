export function isStoryActive(story, now = Date.now()) {
  if (!story.expiresAt) return true;

  const expiresAt = Date.parse(story.expiresAt);
  return Number.isFinite(expiresAt) && expiresAt > now;
}

export function orderStories(stories, username) {
  const chronological = [...stories].sort(
    (first, second) =>
      (Date.parse(first.createdAt ?? "") || 0) -
      (Date.parse(second.createdAt ?? "") || 0),
  );

  return [
    ...chronological.filter((story) => story.username === username),
    ...chronological.filter((story) => story.username !== username),
  ];
}

export function getStoryMediaType(story) {
  if (story.mediaType === "video") return "video";

  const media = story.postImage ?? story.media ?? "";
  return media.startsWith("data:video/") ||
    /\.(mp4|webm|mov)(?:$|\?)/i.test(media)
    ? "video"
    : "image";
}
