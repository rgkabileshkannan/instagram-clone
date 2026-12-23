import { Link } from "react-router-dom";
import profilePath from "../../profile/profilePath.js";

function StoryViewerContent({
  story,
  user,
  isOwner,
  deleting,
  mediaType,
  media,
  mediaError,
  setMediaError,
  currentIndex,
  storyCount,
  viewers,
  loadError,
  viewerError,
  deleteError,
  onClose,
  onDelete,
  onPrevious,
  onNext,
}) {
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
              className="d-inline-flex align-items-center"
              onClick={onClose}
            >
              Close
            </button>
          </div>

          <header className="story-viewer__header">
            <div className="story-viewer__user">
              <Link
                className="story-viewer__profile"
                to={profilePath(story.username, user)}
              >
                {story.profileImage && (
                  <img
                    src={story.profileImage}
                    alt=""
                    className="story-viewer__avatar"
                  />
                )}
                <strong>{story.username}</strong>
              </Link>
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
                onClick={onDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            )}
          </header>

          <div className="story-viewer__media">
            <button
              type="button"
              className="story-navigation button-icon"
              aria-label="Previous story"
              disabled={currentIndex === 0}
              onClick={onPrevious}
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
                onEnded={onNext}
                onError={() => setMediaError(true)}
              />
            ) : (
              <img
                key={story.id}
                className="makesize"
                src={media}
                alt={`${story.username}'s story`}
                onError={() => setMediaError(true)}
              />
            )}

            <button
              type="button"
              className="story-navigation button-icon"
              aria-label="Next story"
              disabled={currentIndex === storyCount - 1}
              onClick={onNext}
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

export default StoryViewerContent;
