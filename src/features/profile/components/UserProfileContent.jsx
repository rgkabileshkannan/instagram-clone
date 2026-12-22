function UserProfileContent({
  profile,
  posts,
  currentUser,
  isFollowing,
  followPending,
  followError,
  onFollow,
  onMessage,
}) {
  return (
    <section
      className="profile-page"
      aria-label={`${profile.username}'s profile`}
    >
      <header className="profile-header">
        {profile.profileImage ? (
          <img
            src={profile.profileImage}
            className="profile-avatar rounded-circle"
            alt={`${profile.username}'s profile`}
          />
        ) : (
          <span className="profile-avatar profile-avatar--fallback">
            {profile.username.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="profile-stats">
          <span>
            <b>{posts.length}</b> posts
          </span>
          <span>
            <b>{profile.followers ?? 0}</b> followers
          </span>
          <span>
            <b>{profile.following ?? 0}</b> following
          </span>
        </div>
      </header>

      <div className="user-profile-heading">
        <h5>{profile.username}</h5>
        {profile.username !== currentUser && (
          <div className="user-profile-actions">
            <button
              className="user-profile-action user-profile-action--primary"
              disabled={isFollowing === null || followPending || isFollowing}
              onClick={onFollow}
              type="button"
            >
              {followPending
                ? "Following..."
                : isFollowing
                  ? "Following"
                  : isFollowing === null
                    ? "Checking..."
                    : "Follow"}
            </button>
            <button
              className="user-profile-action"
              onClick={onMessage}
              type="button"
            >
              Message
            </button>
          </div>
        )}
      </div>
      {followError && <p role="alert">{followError}</p>}
      {profile.bio && <p>{profile.bio}</p>}

      <hr />
      {posts.length ? (
        <div className="profile-post-grid">
          {posts.map((post) => (
            <div className="profile-post" key={post.recordId ?? post.id}>
              <div className="profile-post-media">
                {post.postImage?.startsWith("data:video/") ? (
                  <video
                    className="profile-post-image"
                    src={post.postImage}
                    controls
                  />
                ) : (
                  <img
                    src={post.postImage}
                    className="profile-post-image"
                    alt={post.caption || `${profile.username}'s post`}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p>No posts yet.</p>
      )}
    </section>
  );
}

export default UserProfileContent;
