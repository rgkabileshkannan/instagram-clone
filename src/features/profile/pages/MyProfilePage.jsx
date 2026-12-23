import { useDispatch, useSelector } from "react-redux";
import FollowListDialog from "../components/FollowListDialog.jsx";
import PostComposer from "../components/PostComposer.jsx";
import ProfileEditor from "../components/ProfileEditor.jsx";
import ProfileModal from "../components/ProfileModal.jsx";
import useMyProfileData from "../hooks/useMyProfileData.js";
import useProfileEditor from "../hooks/useProfileEditor.js";
import useProfileFollows from "../hooks/useProfileFollows.js";
import useProfilePosts from "../hooks/useProfilePosts.js";

function MyProfilePage() {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const { profile, posts, error } = useMyProfileData(user);
  const follows = useProfileFollows(user);
  const profilePosts = useProfilePosts(user, profile);
  const editor = useProfileEditor(user, profile, dispatch);

  if (error) {
    return (
      <div className="profile-page">
        <p role="alert">Unable to load your profile.</p>
      </div>
    );
  }

  return (
    <div className="profile-page">
      {profile ? (
        <div>
          <div className="profile-header">
            <img
              src={profile.profileImage}
              className="profile-avatar rounded-circle"
              alt="profile"
            />
            <div className="profile-stats">
              <span>
                <b>{posts.length}</b> posts
              </span>
              <button
                className="button-plain"
                type="button"
                onClick={() => follows.openFollowList("followers")}
              >
                <b>{profile.followers ?? 0}</b> followers
              </button>
              <button
                className="button-plain"
                type="button"
                onClick={() => follows.openFollowList("following")}
              >
                <b>{profile.following ?? 0}</b> following
              </button>
              <button
                className="button-plain"
                type="button"
                onClick={editor.startEdit}
              >
                <i className="bi bi-pencil-fill" aria-hidden="true"></i> edit
              </button>
            </div>
          </div>

          <h5>{profile.username}</h5>
          <p>{profile.bio}</p>
          <button
            className="btn btn-primary"
            onClick={() => profilePosts.setAddPost(true)}
          >
            + Add Post
          </button>

          {editor.edit && (
            <ProfileModal title="Edit profile" onClose={editor.cancelEdit}>
              <ProfileEditor
                profile={editor.draft ?? profile}
                onChange={editor.handleChange}
                onImageChange={editor.handleImageChange}
                onSave={editor.updateProfile}
                onCancel={editor.cancelEdit}
              />
            </ProfileModal>
          )}
          {profilePosts.addPost && (
            <ProfileModal
              title="Create New Post"
              onClose={profilePosts.cancelPost}
            >
              <PostComposer
                postImage={profilePosts.postImage}
                caption={profilePosts.caption}
                location={profilePosts.location}
                onImageChange={profilePosts.handlePostImage}
                onCaptionChange={(event) =>
                  profilePosts.setCaption(event.target.value)
                }
                onLocationChange={(event) =>
                  profilePosts.setLocation(event.target.value)
                }
                onShare={profilePosts.addProfilePost}
                onCancel={profilePosts.cancelPost}
              />
            </ProfileModal>
          )}
        </div>
      ) : (
        <div>loading...</div>
      )}

      <div className="icon-container">
        <i className="bi bi-layout-three-columns"></i>
      </div>
      <hr />
      <div className="profile-post-grid">
        {posts.map((post) => (
          <div key={post.recordId ?? post.id} className="profile-post">
            <div className="profile-post-media">
              <img
                src={post.postImage}
                className="profile-post-image"
                alt="post"
              />
            </div>
            <button
              className="btn btn-danger btn-sm w-100 mt-2"
              onClick={() => profilePosts.deletePost(post.recordId ?? post.id)}
            >
              <i className="bi bi-trash"></i> Delete Post
            </button>
          </div>
        ))}
      </div>

      <FollowListDialog
        type={follows.showList}
        users={follows.followUsers}
        currentUser={user}
        loading={follows.followLoading}
        onClose={() => follows.setShowList("")}
        onAction={follows.removeFollow}
      />
    </div>
  );
}

export default MyProfilePage;
