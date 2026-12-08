import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

const STORY_API = "http://localhost:3001/story";
const IMAGE_STORY_DURATION = 5000;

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

function getMediaType(story) {
  if (story.mediaType === "video") return "video";

  const media = story.postImage ?? story.media ?? "";
  return media.startsWith("data:video/") ||
    /\.(mp4|webm|mov)(?:$|\?)/i.test(media)
    ? "video"
    : "image";
}

function Viewstory() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);

  const [stories, setstories] = useState(null);
  const [loadError, setloadError] = useState("");
  const [viewerError, setviewerError] = useState("");
  const [deleteError, setdeleteError] = useState("");
  const [deleting, setdeleting] = useState(false);
  const [mediaError, setmediaError] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadStories() {
      try {
        const response = await fetch(STORY_API);
        if (!response.ok) {
          throw new Error(`Unable to load stories (${response.status})`);
        }

        const data = await response.json();
        const activeStories = orderStories(
          data.filter(isStoryActive),
          user,
        );
        const currentStory = activeStories.find(
          (story) => String(story.id) === String(id),
        );

        if (!active) return;

        setstories(activeStories);
        setloadError("");
        setdeleteError("");
        setmediaError(false);

        if (!currentStory) {
          navigate("/home", { replace: true });
          return;
        }

        const viewers = Array.isArray(currentStory.viewers)
          ? [...new Set(currentStory.viewers)]
          : [];

        if (user && currentStory.username !== user && !viewers.includes(user)) {
          try {
            const updatedViewers = [...viewers, user];
            const viewerResponse = await fetch(
              `${STORY_API}/${encodeURIComponent(currentStory.id)}`,
              {
                method: "PATCH",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ viewers: updatedViewers }),
              },
            );

            if (!viewerResponse.ok) {
              throw new Error(
                `Unable to save story view (${viewerResponse.status})`,
              );
            }

            const updatedStory = await viewerResponse.json();
            if (active) {
              setstories((currentStories) =>
                currentStories?.map((story) =>
                  String(story.id) === String(updatedStory.id)
                    ? updatedStory
                    : story,
                ),
              );
            }
          } catch (error) {
            console.error("Story viewer update error:", error);
            if (active) {
              setviewerError("Unable to record this story view.");
            }
          }
        }
      } catch (error) {
        console.error("Story loading error:", error);
        if (active) {
          setloadError("Unable to load this story. Please try again.");
        }
      }
    }

    loadStories();

    return () => {
      active = false;
    };
  }, [id, user, navigate]);

  const currentIndex = stories
    ? stories.findIndex((story) => String(story.id) === String(id))
    : -1;
  const story = currentIndex >= 0 ? stories[currentIndex] : null;
  const storyId = story?.id;
  const storyExpiresAt = story?.expiresAt;
  const mediaType = story ? getMediaType(story) : "";
  const media = story?.postImage ?? story?.media ?? "";
  const nextStoryId = stories?.[currentIndex + 1]?.id;
  const isOwner = story?.username === user;
  const viewers = story?.viewers
    ? [...new Set(story.viewers)]
    : [];

  function navigateToStory(index) {
    if (!stories || index < 0 || index >= stories.length) return;
    navigate(`/story/${stories[index].id}/${stories.length}`);
  }

  function advanceStory() {
    if (nextStoryId !== undefined) {
      navigate(`/story/${nextStoryId}/${stories.length}`);
    } else {
      navigate("/home");
    }
  }

  useEffect(() => {
    if (storyId === undefined || storyId === null) return undefined;

    const expiration = storyExpiresAt
      ? Date.parse(storyExpiresAt)
      : Number.POSITIVE_INFINITY;
    const timeUntilExpiration = Number.isFinite(expiration)
      ? Math.max(expiration - Date.now(), 0)
      : Number.POSITIVE_INFINITY;
    const delay =
      mediaType === "video"
        ? timeUntilExpiration
        : Math.min(IMAGE_STORY_DURATION, timeUntilExpiration);

    if (!Number.isFinite(delay)) return undefined;

    const timer = window.setTimeout(() => {
      if (nextStoryId !== undefined) {
        navigate(`/story/${nextStoryId}/${stories.length}`);
      } else {
        navigate("/home");
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [
    storyId,
    storyExpiresAt,
    mediaType,
    nextStoryId,
    stories?.length,
    navigate,
  ]);

  async function deleteStory() {
    if (!story || !isOwner || deleting) return;

    if (!window.confirm("Delete this story?")) return;

    setdeleting(true);
    setdeleteError("");

    try {
      const response = await fetch(
        `${STORY_API}/${encodeURIComponent(story.id)}`,
        { method: "DELETE" },
      );

      if (!response.ok) {
        throw new Error(`Unable to delete story (${response.status})`);
      }

      const remainingStories = stories.filter(
        (item) => String(item.id) !== String(story.id),
      );

      if (remainingStories.length === 0) {
        navigate("/home", { replace: true });
        return;
      }

      const nextIndex = Math.min(currentIndex, remainingStories.length - 1);
      setstories(remainingStories);
      navigate(
        `/story/${remainingStories[nextIndex].id}/${remainingStories.length}`,
        { replace: true },
      );
    } catch (error) {
      console.error("Story deletion error:", error);
      setdeleteError("Unable to delete this story. Please try again.");
    } finally {
      setdeleting(false);
    }
  }

  return (
    <div className="storycontainer">
      {loadError ? (
        <p className="story-viewer__message" role="alert">
          {loadError}
        </p>
      ) : !story ? (
        <p className="story-viewer__message">Loading story...</p>
      ) : (
        <section className="story-viewer">
          <div className="viewback d-flex justify-content-end">
            <button
              type="button"
              className="viewbu d-inline-flex align-items-center"
              onClick={() => navigate("/home")}
            >
              Close
            </button>
          </div>

          <header className="story-viewer__header">
            <div className="story-viewer__user">
              {story.profileImage && (
                <img
                  src={story.profileImage}
                  alt=""
                  className="story-viewer__avatar"
                />
              )}
              <strong>{story.username}</strong>
              {story.createdAt && (
                <time dateTime={story.createdAt}>
                  {new Date(story.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              )}
            </div>

            {isOwner && (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm"
                onClick={deleteStory}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            )}
          </header>

          <div className="story-viewer__media">
            <button
              type="button"
              className="story-navigation"
              aria-label="Previous story"
              disabled={currentIndex === 0}
              onClick={() => navigateToStory(currentIndex - 1)}
            >
              <i
                className="bi bi-arrow-left-square-fill"
                aria-hidden="true"
              ></i>
            </button>

            {mediaError ? (
              <div className="story-viewer__media-error" role="alert">
                Unable to play this story.
              </div>
            ) : mediaType === "video" ? (
              <video
                key={story.id}
                className="makesize"
                src={media}
                autoPlay
                muted
                controls
                playsInline
                onEnded={advanceStory}
                onError={() => setmediaError(true)}
              />
            ) : (
              <img
                key={story.id}
                className="makesize"
                src={media}
                alt={`${story.username}'s story`}
                onError={() => setmediaError(true)}
              />
            )}

            <button
              type="button"
              className="story-navigation"
              aria-label="Next story"
              disabled={currentIndex === stories.length - 1}
              onClick={advanceStory}
            >
              <i
                className="bi bi-arrow-right-square-fill"
                aria-hidden="true"
              ></i>
            </button>
          </div>

          {story.caption && (
            <p className="story-viewer__caption">{story.caption}</p>
          )}

          {viewerError && (
            <p className="story-viewer__message" role="alert">
              {viewerError}
            </p>
          )}
          {deleteError && (
            <p className="story-viewer__message" role="alert">
              {deleteError}
            </p>
          )}

          {isOwner && (
            <details className="story-viewers">
              <summary>Viewed by {viewers.length}</summary>
              {viewers.length > 0 ? (
                <ul>
                  {viewers.map((viewer) => (
                    <li key={viewer}>{viewer}</li>
                  ))}
                </ul>
              ) : (
                <p>No viewers yet.</p>
              )}
            </details>
          )}
        </section>
      )}
    </div>
  );
}

export default Viewstory;
