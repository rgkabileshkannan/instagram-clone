import { Link } from "react-router-dom";
import profilePath from "../profilePath.js";

function FollowListDialog({
  type,
  users,
  currentUser,
  loading,
  onClose,
  onAction,
}) {
  if (!type) return null;

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center"
      style={{ background: "rgba(0,0,0,0.5)", zIndex: 9999 }}
    >
      <div
        className="bg-white rounded p-4"
        style={{
          width: "min(350px, calc(100vw - 32px))",
          maxHeight: "min(450px, calc(100dvh - 32px))",
          overflowY: "auto",
        }}
      >
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5>{type === "followers" ? "Followers" : "Following"}</h5>
          <button
            className="btn-close button-icon"
            aria-label="Close"
            onClick={onClose}
          />
        </div>

        {users.length ? (
          users.map((person) => (
            <div
              key={person.id}
              className="d-flex align-items-center gap-2 my-3"
            >
              <Link
                className="profile-follow-user"
                to={profilePath(person.username, currentUser)}
              >
                <img
                  src={person.profileImage}
                  className="rounded-circle"
                  alt=""
                  style={{ width: "40px", height: "40px", objectFit: "cover" }}
                />
                <b>{person.username}</b>
              </Link>
              <button
                className="btn btn-outline-danger btn-sm ms-auto"
                disabled={loading}
                onClick={() => onAction(person)}
              >
                {type === "followers" ? "Remove" : "Unfollow"}
              </button>
            </div>
          ))
        ) : (
          <p className="text-center">No users found</p>
        )}
      </div>
    </div>
  );
}

export default FollowListDialog;
