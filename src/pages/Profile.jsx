import { useEffect, useState } from "react";
import axios from "axios";
import { useSelector, useDispatch } from "react-redux";
import { updateusername } from "../features/authslice";

function Profile() {
  const user = useSelector((state) => state.auth.user);

  const [profile, setprofile] = useState(null);
  const [posts, setposts] = useState([]);
  const [edit, setedit] = useState(false);
  const [addPost, setaddPost] = useState(false);

  const [postImage, setpostImage] = useState("");
  const [caption, setcaption] = useState("");
  const [location, setlocation] = useState("");

  const [showList, setshowList] = useState("");
  const [followUsers, setfollowUsers] = useState([]);
  const [followLoading, setfollowLoading] = useState(false);

  const dispatch = useDispatch();

  // Load profile and posts
  useEffect(() => {
    axios
      .get(
        `http://localhost:3001/profiles?username=${encodeURIComponent(user)}`,
      )
      .then((res) => setprofile(res.data[0]))
      .catch((err) => console.log(err));

    axios
      .get(`http://localhost:3001/posts?username=${encodeURIComponent(user)}`)
      .then((res) => setposts(res.data))
      .catch((err) => console.log(err));
  }, [user]);

  // Refresh profile counts after Follow, Unfollow or Remove
  useEffect(() => {
    function refreshProfile() {
      axios
        .get(
          `http://localhost:3001/profiles?username=${encodeURIComponent(user)}`,
        )
        .then((res) => setprofile(res.data[0]))
        .catch((err) => console.log(err));
    }

    refreshProfile();
    // window.addEventListener("followCountsUpdated", refreshProfile);

    // return () => {
    //   window.removeEventListener("followCountsUpdated", refreshProfile);
    // };
  }, [user]);

  console.log("profile", profile);

  // Load followers or following list
  async function openFollowList(type) {
    try {
      const [followsRes, profilesRes] = await Promise.all([
        axios.get("http://localhost:3001/follows"),
        axios.get("http://localhost:3001/profiles"),
      ]);

      const follows = followsRes.data;
      const profiles = profilesRes.data;

      let selectedFollows = [];

      if (type === "followers") {
        selectedFollows = follows.filter((item) => item.following === user);
      } else {
        selectedFollows = follows.filter((item) => item.follower === user);
      }

      const users = selectedFollows.map((item) => {
        const username = type === "followers" ? item.follower : item.following;

        const userProfile = profiles.find((p) => p.username === username);

        return {
          ...item,
          username,
          profileImage: userProfile?.profileImage,
        };
      });

      setfollowUsers(users);
      setshowList(type);
    } catch (error) {
      console.log("Follow list error:", error);
      alert("Unable to load follow list");
    }
  }

  // Remove follower or unfollow user
  async function removeFollow(item) {
    if (followLoading) return;

    const action =
      showList === "followers" ? "remove this follower" : "unfollow this user";

    if (!window.confirm(`Are you sure you want to ${action}?`)) {
      return;
    }

    setfollowLoading(true);

    try {
      // Delete follow relationship
      await axios.delete(`http://localhost:3001/follows/${item.id}`);

      // Get updated data
      const [followsRes, profilesRes] = await Promise.all([
        axios.get("http://localhost:3001/follows"),
        axios.get("http://localhost:3001/profiles"),
      ]);

      const follows = followsRes.data;
      const profiles = profilesRes.data;

      const myProfile = profiles.find((p) => p.username === user);

      const otherUsername =
        showList === "followers" ? item.follower : item.following;

      const otherProfile = profiles.find((p) => p.username === otherUsername);

      if (!myProfile || !otherProfile) {
        throw new Error("Profile not found");
      }

      // Recalculate current user's counts
      const myFollowers = follows.filter((f) => f.following === user).length;

      const myFollowing = follows.filter((f) => f.follower === user).length;

      // Recalculate other user's counts
      const otherFollowers = follows.filter(
        (f) => f.following === otherUsername,
      ).length;

      const otherFollowing = follows.filter(
        (f) => f.follower === otherUsername,
      ).length;

      await Promise.all([
        axios.patch(`http://localhost:3001/profiles/${myProfile.id}`, {
          followers: myFollowers,
          following: myFollowing,
        }),

        axios.patch(`http://localhost:3001/profiles/${otherProfile.id}`, {
          followers: otherFollowers,
          following: otherFollowing,
        }),
      ]);

      setprofile((prev) => ({
        ...prev,
        followers: myFollowers,
        following: myFollowing,
      }));

      setfollowUsers((prev) => prev.filter((person) => person.id !== item.id));

      // Refresh suggestions and other profile counts
      window.dispatchEvent(new Event("followCountsUpdated"));
    } catch (error) {
      console.log("Unfollow/remove error:", error);
      alert("Unable to update follow relationship");
    } finally {
      setfollowLoading(false);
    }
  }

  function handleonchange(e) {
    setprofile((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  }

  // Profile image upload
  function handleimagechange(e) {
    const file = e.target.files[0];

    if (file) {
      const reader = new FileReader();

      reader.onload = () => {
        setprofile((prev) => ({
          ...prev,
          profileImage: reader.result,
        }));
      };

      reader.readAsDataURL(file);
    }
  }

  // Photo and video upload
  function handlepostimage(e) {
    const file = e.target.files[0];

    if (!file) return;

    if (file.type.startsWith("video/")) {
      const video = document.createElement("video");
      const videoURL = URL.createObjectURL(file);

      video.preload = "metadata";

      video.onloadedmetadata = () => {
        const duration = video.duration;
        URL.revokeObjectURL(videoURL);

        if (duration > 30) {
          alert("Video must be 30 seconds or less");
          e.target.value = "";
          setpostImage("");
          return;
        }

        const reader = new FileReader();

        reader.onload = () => {
          setpostImage(reader.result);
        };

        reader.readAsDataURL(file);
      };

      video.onerror = () => {
        URL.revokeObjectURL(videoURL);
        alert("Unable to read video");
        e.target.value = "";
      };

      video.src = videoURL;
    } else if (file.type.startsWith("image/")) {
      const reader = new FileReader();

      reader.onload = () => {
        setpostImage(reader.result);
      };

      reader.readAsDataURL(file);
    } else {
      alert("Select an image or video");
      e.target.value = "";
    }
  }

  // Add new post
  async function handleaddpost() {
    if (!profile) {
      alert("Profile is loading");
      return;
    }

    if (!postImage) {
      alert("Please select an image or video");
      return;
    }

    try {
      const res = await axios.post("http://localhost:3001/posts", {
        username: user,
        profileImage: profile.profileImage,
        postImage: postImage,
        location: location,
        caption: caption,
        likes: 0,
        likedBy: [],
        comments: 0,
        time: "Just now",
        isLiked: false,
      });

      setposts((prev) => [res.data, ...prev]);

      setpostImage("");
      setcaption("");
      setlocation("");
      setaddPost(false);

      alert("Post added successfully");
    } catch (error) {
      console.log("Post error:", error);
      alert("Unable to add post");
    }
  }

  // Delete post
  async function deletePost(id) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this post?",
    );

    if (!confirmDelete) return;

    try {
      await axios.delete(`http://localhost:3001/posts/${id}`);

      setposts((prev) => prev.filter((post) => post.id !== id));

      alert("Post deleted successfully");
    } catch (error) {
      console.log("Delete error:", error);
      alert("Unable to delete post");
    }
  }

  // Update profile
  const handleupdate = async () => {
    try {
      const res = await axios.patch(
        `http://localhost:3001/profiles/${profile.id}`,
        {
          username: profile.username,
          bio: profile.bio,
          profileImage: profile.profileImage,
        },
      );

      const userres = await axios.get(
        `http://localhost:3001/user?username=${encodeURIComponent(user)}`,
      );

      if (userres.data.length > 0) {
        await axios.patch(`http://localhost:3001/user/${userres.data[0].id}`, {
          username: profile.username,
        });
      }

      const postres = await axios.get(
        `http://localhost:3001/posts?username=${encodeURIComponent(user)}`,
      );

      await Promise.all(
        postres.data.map((post) =>
          axios.patch(`http://localhost:3001/posts/${post.id}`, {
            username: profile.username,
            profileImage: profile.profileImage,
          }),
        ),
      );

      localStorage.setItem("user", profile.username);
      dispatch(updateusername(profile.username));

      setprofile(res.data);

      setposts(
        postres.data.map((post) => ({
          ...post,
          username: profile.username,
          profileImage: profile.profileImage,
        })),
      );

      setedit(false);
    } catch (error) {
      console.log("Update error:", error);
      alert("Unable to update profile");
    }
  };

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

              <span
                style={{ cursor: "pointer" }}
                onClick={() => openFollowList("followers")}
              >
                <b>{profile.followers ?? 0}</b> followers
              </span>

              <span
                style={{ cursor: "pointer" }}
                onClick={() => openFollowList("following")}
              >
                <b>{profile.following ?? 0}</b> following
              </span>

              <i
                className="bi bi-pencil-fill"
                onClick={() => setedit(true)}
                style={{ cursor: "pointer" }}
              >
                edit
              </i>
            </div>
          </div>

          <h5>{profile.username}</h5>
          <p>{profile.bio}</p>

          <button
            className="btn btn-primary"
            onClick={() => setaddPost(!addPost)}
          >
            + Add Post
          </button>

          {/* Edit profile */}
          {edit && (
            <div>
              <div className="my-3">
                <img
                  src={profile.profileImage}
                  alt="profile preview"
                  className="rounded-circle"
                  style={{
                    width: "100px",
                    height: "100px",
                    objectFit: "cover",
                  }}
                />

                <input
                  type="file"
                  accept="image/*"
                  className="form-control my-3"
                  onChange={handleimagechange}
                />
              </div>

              <input
                type="text"
                value={profile.username}
                name="username"
                className="form-control my-4"
                onChange={handleonchange}
              />

              <input
                type="text"
                value={profile.bio}
                name="bio"
                className="form-control"
                placeholder="Enter your bio"
                onChange={handleonchange}
              />

              <button className="btn btn-primary my-4" onClick={handleupdate}>
                Update
              </button>
            </div>
          )}

          {/* Add post */}
          {addPost && (
            <div className="card p-4 my-4">
              <h5 className="mb-3">Create New Post</h5>

              <input
                type="file"
                accept="image/*,video/*"
                className="form-control mb-3"
                onChange={handlepostimage}
              />

              {postImage &&
                (postImage.startsWith("data:video") ? (
                  <video
                    src={postImage}
                    controls
                    width="200"
                    className="mb-3"
                  />
                ) : (
                  <img
                    src={postImage}
                    alt="post preview"
                    width="200"
                    className="mb-3"
                  />
                ))}

              <input
                type="text"
                className="form-control mb-3"
                placeholder="Write a caption..."
                value={caption}
                onChange={(e) => setcaption(e.target.value)}
              />

              <input
                type="text"
                className="form-control mb-3"
                placeholder="Add location"
                value={location}
                onChange={(e) => setlocation(e.target.value)}
              />

              <div className="d-flex gap-3">
                <button className="btn btn-primary" onClick={handleaddpost}>
                  Share
                </button>

                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setaddPost(false);
                    setpostImage("");
                    setcaption("");
                    setlocation("");
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div>loading...</div>
      )}

      <div className="icon-container">
        <i className="bi bi-layout-three-columns"></i>
      </div>

      <hr />

      {/* Display user posts with delete button */}
      <div className="profile-post-grid">
        {posts.map((post) => (
          <div key={post.id} className="profile-post">
            <img
              src={post.postImage}
              className="profile-post-image"
              alt="post"
            />

            <button
              className="btn btn-danger btn-sm w-100 mt-2"
              onClick={() => deletePost(post.id)}
            >
              <i className="bi bi-trash"></i> Delete Post
            </button>
          </div>
        ))}
      </div>

      {/* Followers and Following popup */}
      {showList && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex justify-content-center align-items-center"
          style={{
            background: "rgba(0,0,0,0.5)",
            zIndex: 9999,
          }}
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
              <h5>{showList === "followers" ? "Followers" : "Following"}</h5>

              <button
                className="btn-close"
                onClick={() => setshowList("")}
              ></button>
            </div>

            {followUsers.length > 0 ? (
              followUsers.map((item) => (
                <div
                  key={item.id}
                  className="d-flex align-items-center gap-2 my-3"
                >
                  <img
                    src={item.profileImage}
                    className="rounded-circle"
                    alt=""
                    style={{
                      width: "40px",
                      height: "40px",
                      objectFit: "cover",
                    }}
                  />

                  <b>{item.username}</b>

                  <button
                    className="btn btn-outline-danger btn-sm ms-auto"
                    disabled={followLoading}
                    onClick={() => removeFollow(item)}
                  >
                    {showList === "followers" ? "Remove" : "Unfollow"}
                  </button>
                </div>
              ))
            ) : (
              <p className="text-center">No users found</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Profile;
