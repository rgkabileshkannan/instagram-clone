import { Link } from "react-router-dom";
import profilePath from "../../profile/profilePath.js";

function StoryItem({ group, seen, currentUser, onOpen, onAdd }) {
  const firstStory = group.stories[0];

  return (
    <div className="story-item">
      <div className="story-item__profile">
        {firstStory ? (
          <button
            type="button"
            className="story-item__ring-button button-icon"
            aria-label={`View ${group.username}'s stories`}
            onClick={() => onOpen(firstStory)}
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
          </button>
        ) : (
          <Link
            className="story-item__ring-link"
            to={profilePath(group.username, currentUser)}
            aria-label={`View ${group.username}'s profile`}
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
          </Link>
        )}
        <Link
          className="story-item__name"
          to={profilePath(group.username, currentUser)}
        >
          {group.username}
        </Link>
      </div>

      {group.isCurrentUser && (
        <button
          type="button"
          className="story-item__add button-icon"
          aria-label="Add story"
          onClick={onAdd}
        >
          +
        </button>
      )}
    </div>
  );
}

export default StoryItem;
