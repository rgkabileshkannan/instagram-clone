import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

const STORY_API = "http://localhost:3001/story";
const PROFILE_API = "http://localhost:3001/profiles";
const MAX_STORY_FILE_SIZE = 30 * 1024 * 1024;
const MAX_STORY_REQUEST_SIZE = 50 * 1024 * 1024;
const MAX_VIDEO_DURATION = 30;
const STORY_DURATION = 24 * 60 * 60 * 1000;

function isStoryActive(story) {
  if (!story.expiresAt) return true;

  const expiresAt = Date.parse(story.expiresAt);
  return Number.isFinite(expiresAt) && expiresAt > Date.now();
}

function orderStories(stories, username) {
  const chronologicalStories = [...stories].sort((first, second) => {
    const firstCreatedAt = Date.parse(first.createdAt ?? "") || 0;
    const secondCreatedAt = Date.parse(second.createdAt ?? "") || 0;
    return firstCreatedAt - secondCreatedAt;
  });

  return [
    ...chronologicalStories.filter((story) => story.username === username),
    ...chronologicalStories.filter((story) => story.username !== username),
  ];
}

function Stories() {
  const [story, setstory] = useState([]);
  const [profileImage, setprofileImage] = useState("");
  const [loading, setloading] = useState(true);
  const [loadError, setloadError] = useState("");
  const [composerOpen, setcomposerOpen] = useState(false);
  const [mediaData, setmediaData] = useState("");
  const [mediaType, setmediaType] = useState("");
  const [caption, setcaption] = useState("");
  const [mediaError, setmediaError] = useState("");
  const [postError, setpostError] = useState("");
  const [posting, setposting] = useState(false);
  const fileInput = useRef(null);
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);

  useEffect(() => {
    let active = true;

    async function loadStories() {
      try {
        const [storiesResponse, profileResponse] = await Promise.all([
          fetch(STORY_API),
          fetch(
            `${PROFILE_API}?username=${encodeURIComponent(user ?? "")}`,
          ),
        ]);

        if (!storiesResponse.ok || !profileResponse.ok) {
          throw new Error("Unable to load story data");
        }

        const [allStories, profiles] = await Promise.all([
          storiesResponse.json(),
          profileResponse.json(),
        ]);
        const activeStories = allStories.filter(isStoryActive);
        const currentProfile = profiles.find(
          (profile) => profile.username === user,
        );

        if (active) {
          setstory(orderStories(activeStories, user));
          setprofileImage(
            currentProfile?.profileImage ??
              activeStories.find((item) => item.username === user)
                ?.profileImage ??
              "",
          );
          setloadError("");
        }
      } catch (error) {
        console.error("Story loading error:", error);
        if (active) {
          setloadError("Unable to load stories");
        }
      } finally {
        if (active) {
          setloading(false);
        }
      }
    }

    loadStories();

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    const nextExpiration = story.reduce((soonest, item) => {
      const expiresAt = Date.parse(item.expiresAt ?? "");
      return Number.isFinite(expiresAt) && expiresAt < soonest
        ? expiresAt
        : soonest;
    }, Infinity);

    if (!Number.isFinite(nextExpiration)) return undefined;

    const timer = window.setTimeout(() => {
      setstory((currentStories) =>
        orderStories(currentStories.filter(isStoryActive), user),
      );
    }, Math.max(nextExpiration - Date.now() + 10, 0));

    return () => window.clearTimeout(timer);
  }, [story, user]);

  const groups = useMemo(() => {
    const groupedStories = new Map();

    story.forEach((item) => {
      if (!groupedStories.has(item.username)) {
        groupedStories.set(item.username, {
          username: item.username,
          profileImage: item.profileImage,
          stories: [],
        });
      }

      groupedStories.get(item.username).stories.push(item);
    });

    return [...groupedStories.values()];
  }, [story]);

  const currentUserGroup = groups.find((group) => group.username === user);
  const displayGroups = user
    ? [
        {
          username: user,
          profileImage:
            profileImage || currentUserGroup?.profileImage || "",
          stories: currentUserGroup?.stories ?? [],
          isCurrentUser: true,
        },
        ...groups.filter((group) => group.username !== user),
      ]
    : groups;

  function openComposer() {
    setcomposerOpen(true);
    setpostError("");
    setmediaError("");
  }

  function resetComposer() {
    setcomposerOpen(false);
    setmediaData("");
    setmediaType("");
    setcaption("");
    setmediaError("");
    setpostError("");

    if (fileInput.current) {
      fileInput.current.value = "";
    }
  }

  function closeComposer() {
    if (posting) return;
    resetComposer();
  }

  function handleMediaChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setmediaData("");
    setmediaError("");

    const selectedMediaType = file.type.startsWith("video/")
      ? "video"
      : file.type.startsWith("image/")
        ? "image"
        : "";

    if (!selectedMediaType) {
      setmediaError("Choose an image or video file.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_STORY_FILE_SIZE) {
      setmediaError("Story media must be 30 MB or smaller.");
      event.target.value = "";
      return;
    }

    setmediaType(selectedMediaType);

    const readFile = () => {
      const reader = new FileReader();

      reader.onload = () => {
        if (typeof reader.result !== "string") {
          setmediaError("Unable to read the selected file.");
          return;
        }

        setmediaData(reader.result);
      };

      reader.onerror = () => {
        setmediaError("Unable to read the selected file.");
      };

      reader.readAsDataURL(file);
    };

    if (selectedMediaType === "video") {
      const videoURL = URL.createObjectURL(file);
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        const duration = video.duration;
        URL.revokeObjectURL(videoURL);

        if (duration > MAX_VIDEO_DURATION) {
          setmediaError("Story videos must be 30 seconds or shorter.");
          event.target.value = "";
          return;
        }

        readFile();
      };
      video.onerror = () => {
        URL.revokeObjectURL(videoURL);
        setmediaError("Unable to read the selected video.");
        event.target.value = "";
      };
      video.src = videoURL;
      return;
    }

    readFile();
  }

  async function handlePostStory(event) {
    event.preventDefault();

    if (!user || !mediaData || posting) return;

    setposting(true);
    setpostError("");

    const createdAt = new Date();

    try {
      const storyData = JSON.stringify({
        username: user,
        profileImage,
        postImage: mediaData,
        mediaType,
        caption: caption.trim(),
        createdAt: createdAt.toISOString(),
        expiresAt: new Date(
          createdAt.getTime() + STORY_DURATION,
        ).toISOString(),
        viewers: [],
      });

      if (new Blob([storyData]).size > MAX_STORY_REQUEST_SIZE) {
        setpostError(
          "This story is too large to upload. Choose a smaller media file.",
        );
        return;
      }

      const response = await fetch(STORY_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: storyData,
      });

      if (!response.ok) {
        throw new Error(`Story upload failed (${response.status})`);
      }

      const savedStory = await response.json();
      setstory((currentStories) =>
        orderStories(
          [...currentStories.filter(isStoryActive), savedStory],
          user,
        ),
      );
      resetComposer();
    } catch (error) {
      console.error("Story upload error:", error);
      setpostError("Unable to post your story. Please try again.");
    } finally {
      setposting(false);
    }
  }

  return (
    <>
      <div className="story-list" aria-label="Stories">
        {displayGroups.map((group) => {
          const seen =
            group.stories.length > 0 &&
            group.stories.every((item) =>
              (item.viewers ?? []).includes(user),
            );
          const firstStory = group.stories[0];

          return (
            <div className="story-item" key={group.username}>
              <button
                type="button"
                className="story-item__open"
                aria-label={
                  group.isCurrentUser && !firstStory
                    ? "Add your first story"
                    : `View ${group.username}'s stories`
                }
                onClick={() => {
                  if (firstStory) {
                    navigate(`/story/${firstStory.id}/${story.length}`);
                  } else {
                    openComposer();
                  }
                }}
              >
                <span
                  className={`story-item__ring${seen ? " story-item__ring--seen" : ""}`}
                >
                  {group.profileImage ? (
                    <img
                      src={group.profileImage}
                      alt=""
                      className="story-item__avatar"
                    />
                  ) : (
                    <span className="story-item__avatar-fallback">
                      {group.username.charAt(0).toUpperCase()}
                    </span>
                  )}
                </span>
                <span className="story-item__name">{group.username}</span>
              </button>

              {group.isCurrentUser && (
                <button
                  type="button"
                  className="story-item__add"
                  aria-label="Add story"
                  onClick={openComposer}
                >
                  +
                </button>
              )}
            </div>
          );
        })}

        {loading && <p className="stories-loading">Loading stories...</p>}
        {!loading && loadError && (
          <p className="stories-loading" role="alert">
            {loadError}
          </p>
        )}
        {!loading && !loadError && displayGroups.length === 0 && (
          <p className="stories-loading">No stories available</p>
        )}
      </div>

      {composerOpen && (
        <div
          className="story-composer-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeComposer();
          }}
        >
          <section
            className="story-composer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="story-composer-title"
          >
            <header className="story-composer__header">
              <h2 id="story-composer-title">Add to your story</h2>
              <button
                type="button"
                className="story-composer__close"
                aria-label="Close story creator"
                onClick={closeComposer}
              >
                ×
              </button>
            </header>

            <form onSubmit={handlePostStory}>
              <input
                ref={fileInput}
                type="file"
                accept="image/*,video/*"
                className="form-control mb-3"
                onChange={handleMediaChange}
              />

              {mediaData &&
                (mediaType === "video" ? (
                  <video
                    className="story-composer__preview"
                    src={mediaData}
                    controls
                    playsInline
                  />
                ) : (
                  <img
                    className="story-composer__preview"
                    src={mediaData}
                    alt="Story preview"
                  />
                ))}

              {mediaError && (
                <p className="story-form-error" role="alert">
                  {mediaError}
                </p>
              )}

              <textarea
                className="form-control my-3"
                value={caption}
                maxLength={300}
                placeholder="Add a caption"
                aria-label="Story caption"
                onChange={(event) => setcaption(event.target.value)}
              />

              {postError && (
                <p className="story-form-error" role="alert">
                  {postError}
                </p>
              )}

              <div className="story-composer__actions">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={closeComposer}
                  disabled={posting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!mediaData || posting}
                >
                  {posting ? "Posting..." : "Post story"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}

export default Stories;
