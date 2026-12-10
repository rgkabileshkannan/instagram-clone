import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../../auth/authSlice.js";
import profilePath from "../profilePath.js";
import useSuggestions from "../hooks/useSuggestions.js";

function SuggestionsPanel() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const user = useSelector((state) => state.auth.user);
  const { profile, suggestions, followingId, followUser } =
    useSuggestions(user);

  return (
    <div className="suggestion-panel">
      <section className="suggestion-card suggestion-account-card">
        <div className="suggestion-account">
          {profile ? (
            <Link
              className="suggestion-account__details"
              to={profilePath(profile.username, user)}
            >
              <img
                className="suggestion-avatar"
                src={profile.profileImage}
                alt={`${profile.username} profile`}
              />

              <div className="suggestion-account__text">
                <h2 className="suggestion-account__name">{profile.username}</h2>
              </div>
            </Link>
          ) : (
            <p className="suggestion-loading">Loading profile...</p>
          )}

          <button
            type="button"
            className="suggestion-button suggestion-logout"
            onClick={() => {
              localStorage.removeItem("user");
              localStorage.removeItem("role");

              dispatch(logout());

              navigate("/", { replace: true });
            }}
          >
            Log out
          </button>
        </div>
      </section>

      <section className="suggestion-card">
        <div className="suggestion-heading">
          <h2>Suggested for you</h2>
          <button type="button">See all</button>
        </div>

        {suggestions.map((sugg) => (
          <div className="suggestion-row" key={sugg.id}>
            <Link
              className="suggestion-row__user"
              to={profilePath(sugg.username, user)}
            >
              <img
                className="suggestion-avatar"
                src={sugg.profileImage}
                alt={`${sugg.username} profile`}
              />

              <span className="suggestion-row__name">{sugg.username}</span>
            </Link>

            <div className="suggestion-row__action">
              <button
                className="suggestion-button suggestion-follow"
                disabled={followingId === sugg.id}
                onClick={() => followUser(sugg)}
              >
                {followingId === sugg.id ? "Following..." : "Follow"}
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

export default SuggestionsPanel;
