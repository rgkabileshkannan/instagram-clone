import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout, profileUpdated } from "../features/authslice";

function Suggestion() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const user = useSelector((state) => state.auth.user);

  const [profile, setprofile] = useState(null);
  const [suggestion, setsuggestion] = useState([]);
  const [followingId, setfollowingId] = useState(null);

  // Load profile and suggestions
  useEffect(() => {
    async function loadData() {
      try {
        const [profileRes, profilesRes, followsRes] = await Promise.all([
          fetch(
            `http://localhost:3001/profiles?username=${encodeURIComponent(user)}`,
          ),
          fetch("http://localhost:3001/profiles"),
          fetch(
            `http://localhost:3001/follows?follower=${encodeURIComponent(user)}`,
          ),
        ]);

        if (!profileRes.ok || !profilesRes.ok || !followsRes.ok) {
          throw new Error("Unable to load suggestion data");
        }

        const myProfile = await profileRes.json();
        const allProfiles = await profilesRes.json();
        const follows = await followsRes.json();

        setprofile(myProfile[0]);

        const followedUsers = follows.map((item) => item.following);

        const otherUsers = allProfiles.filter(
          (item) =>
            item.username !== user && !followedUsers.includes(item.username),
        );

        setsuggestion(otherUsers);
      } catch (error) {
        console.log("Suggestion loading error:", error);
      }
    }

    if (user) {
      loadData();
    }
  }, [user]);

  // Follow user
  async function handleFollow(targetUser) {
    if (followingId) return;

    setfollowingId(targetUser.id);

    try {
      // Get latest follow records to prevent duplicate follows
      const followsRes = await fetch(
        `http://localhost:3001/follows?follower=${encodeURIComponent(user)}&following=${encodeURIComponent(targetUser.username)}`,
      );

      if (!followsRes.ok) {
        throw new Error("Unable to check follow relationship");
      }

      const existingFollows = await followsRes.json();

      if (existingFollows.length > 0) {
        setsuggestion((prev) =>
          prev.filter((item) => item.username !== targetUser.username),
        );
        return;
      }

      // Get latest profiles
      const profilesRes = await fetch("http://localhost:3001/profiles");

      if (!profilesRes.ok) {
        throw new Error("Unable to load profiles");
      }

      const profiles = await profilesRes.json();

      const myProfile = profiles.find((item) => item.username === user);

      const targetProfile = profiles.find(
        (item) => item.username === targetUser.username,
      );

      if (!myProfile || !targetProfile) {
        throw new Error("Profile not found");
      }

      // Save follow relationship
      const followRes = await fetch("http://localhost:3001/follows", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          follower: user,
          following: targetUser.username,
        }),
      });

      if (!followRes.ok) {
        throw new Error("Unable to save follow");
      }

      // Increase target user's followers
      const targetRes = await fetch(
        `http://localhost:3001/profiles/${targetProfile.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            followers: (targetProfile.followers ?? 0) + 1,
          }),
        },
      );

      if (!targetRes.ok) {
        throw new Error("Unable to update followers");
      }

      // Increase current user's following
      const myRes = await fetch(
        `http://localhost:3001/profiles/${myProfile.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            following: (myProfile.following ?? 0) + 1,
          }),
        },
      );

      if (!myRes.ok) {
        throw new Error("Unable to update following");
      }

      // Update current UI
      setprofile((prev) => ({
        ...prev,
        following: (prev.following ?? 0) + 1,
      }));

      // Remove followed user from suggestions
      setsuggestion((prev) =>
        prev.filter((item) => item.username !== targetUser.username),
      );

      // Refresh profile using Redux
      dispatch(profileUpdated());
    } catch (error) {
      console.log("Follow error:", error);
      alert("Unable to follow user. Please try again.");
    } finally {
      setfollowingId(null);
    }
  }

  return (
    <div className="suggestion-panel">
      <section className="suggestion-card suggestion-account-card">
        <div className="suggestion-account">
          {profile ? (
            <div className="suggestion-account__details">
              <img
                className="suggestion-avatar"
                src={profile.profileImage}
                alt={`${profile.username} profile`}
              />

              <div className="suggestion-account__text">
                <h2 className="suggestion-account__name">{profile.username}</h2>

                <button
                  type="button"
                  className="suggestion-button suggestion-switch"
                >
                  Switch
                </button>
              </div>
            </div>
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

        {suggestion.map((sugg) => (
          <div className="suggestion-row" key={sugg.id}>
            <div className="suggestion-row__user">
              <img
                className="suggestion-avatar"
                src={sugg.profileImage}
                alt={`${sugg.username} profile`}
              />

              <span className="suggestion-row__name">{sugg.username}</span>
            </div>

            <div className="suggestion-row__action">
              <button
                className="suggestion-button suggestion-follow"
                disabled={followingId === sugg.id}
                onClick={() => handleFollow(sugg)}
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

export default Suggestion;
