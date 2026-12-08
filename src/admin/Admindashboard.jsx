import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logout } from "../features/authslice";

function AdminDashboard() {
  const navigate = useNavigate();

  const [users, setusers] = useState([]);
  const [posts, setposts] = useState([]);
  const [loading, setloading] = useState(true);
  const [editId, seteditId] = useState(null);
  const [newUsername, setnewUsername] = useState("");
  const dispatch = useDispatch();

  useEffect(() => {
    Promise.all([
      axios.get("http://localhost:3001/user"),
      axios.get("http://localhost:3001/posts"),
    ])
      .then(([userRes, postRes]) => {
        setusers(userRes.data);
        setposts(postRes.data);
      })
      .catch((err) => {
        console.log(err);
      })
      .finally(() => {
        setloading(false);
      });
  }, []);
  //------------------------get user and post

  useEffect(() => {
    const role = localStorage.getItem("role");

    if (role !== "admin") {
      navigate("/", { replace: true });
    }
  }, [navigate]);
  //------------------------check admin

  async function deleteUser(id) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this user?",
    );

    if (!confirmDelete) return;

    const userToDelete = users.find((user) => user.id === id);

    if (!userToDelete) {
      alert("Unable to find user");
      return;
    }

    try {
      const username = userToDelete.username;
      const [postsRes, profilesRes, suggestionsRes, followsRes, storiesRes] =
        await Promise.all([
          axios.get("http://localhost:3001/posts"),
          axios.get("http://localhost:3001/profiles"),
          axios.get("http://localhost:3001/suggestion"),
          axios.get("http://localhost:3001/follows"),
          axios.get("http://localhost:3001/story"),
        ]);

      const userPosts = postsRes.data.filter(
        (post) => post.username === username,
      );
      const userProfiles = profilesRes.data.filter(
        (profile) => profile.username === username,
      );
      const userSuggestions = suggestionsRes.data.filter(
        (suggestion) => suggestion.username === username,
      );
      const userFollows = followsRes.data.filter(
        (follow) =>
          follow.follower === username || follow.following === username,
      );
      const userStories = storiesRes.data.filter(
        (story) => story.username === username,
      );
      const postsLikedByUser = postsRes.data.filter(
        (post) =>
          post.username !== username && (post.likedBy ?? []).includes(username),
      );

      await Promise.all([
        ...userPosts.map((post) =>
          axios.delete(`http://localhost:3001/posts/${post.id}`),
        ),
        ...userProfiles.map((profile) =>
          axios.delete(`http://localhost:3001/profiles/${profile.id}`),
        ),
        ...userSuggestions.map((suggestion) =>
          axios.delete(`http://localhost:3001/suggestion/${suggestion.id}`),
        ),
        ...userFollows.map((follow) =>
          axios.delete(`http://localhost:3001/follows/${follow.id}`),
        ),
        ...userStories.map((story) =>
          axios.delete(`http://localhost:3001/story/${story.id}`),
        ),
        ...postsLikedByUser.map((post) => {
          const likedBy = post.likedBy ?? [];
          const updatedLikedBy = likedBy.filter((name) => name !== username);

          return axios.patch(`http://localhost:3001/posts/${post.id}`, {
            likedBy: updatedLikedBy,
            likes: Math.max(
              (post.likes ?? likedBy.length) -
                (likedBy.length - updatedLikedBy.length),
              0,
            ),
          });
        }),
      ]);

      await axios.delete(`http://localhost:3001/user/${id}`);

      setusers((previousUsers) =>
        previousUsers.filter((user) => user.id !== id),
      );
      setposts((previousPosts) =>
        previousPosts.filter((post) => post.username !== username),
      );
    } catch (err) {
      console.log(err);
      alert("Unable to delete user and related data");
    }
  }
  //------------------------delete the user

  function editUser(user) {
    seteditId(user.id);
    setnewUsername(user.username);
  }

  function updateUser(id) {
    axios
      .patch(`http://localhost:3001/user/${id}`, {
        username: newUsername,
      })
      .then((res) => {
        setusers(users.map((u) => (u.id === id ? res.data : u)));

        seteditId(null);
        setnewUsername("");
        alert("Username updated successfully");
      })
      .catch((err) => {
        console.log(err);
      });
  }
  //------------------------update the user

  function deletePost(id) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this post?",
    );

    if (confirmDelete) {
      axios
        .delete(`http://localhost:3001/posts/${id}`)
        .then(() => {
          setposts((previousPosts) => previousPosts.filter((p) => p.id !== id));

          alert("Post deleted successfully");
        })
        .catch((err) => {
          console.log(err);
        });
    }
  }
  //------------------------delete the post

  function adminLogout() {
    localStorage.removeItem("user");
    localStorage.removeItem("role");

    dispatch(logout());

    navigate("/", { replace: true });
  }
  //------------------------remove user and role from local storage and navigate to login page

  return (
    <div className="container mt-5">
      <h2>Admin Dashboard</h2>

      <button className="btn btn-danger" onClick={adminLogout}>
        Logout
      </button>

      <p>Welcome Admin!</p>

      <div className="d-flex gap-4 mt-4">
        <div className="card p-4">
          <h5>Total Users</h5>
          <h2>{users.filter((u) => u.role === "user").length}</h2>
        </div>

        <div className="card p-4">
          <h5>Total Posts</h5>
          <h2>{posts.length}</h2>
        </div>
      </div>

      <div className="mt-5">
        <h3>Manage Users</h3>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <table className="table table-bordered">
            <thead>
              <tr>
                <th>ID</th>
                <th>Username</th>
                <th>Role</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {users.length > 0 ? (
                users.map((u) => (
                  <tr key={u.id}>
                    <td>{u.id}</td>
                    <td>{u.username}</td>
                    <td>{u.role}</td>
                    <td>
                      {u.role === "user" && (
                        <>
                          {editId === u.id ? (
                            <>
                              <input
                                type="text"
                                value={newUsername}
                                onChange={(e) => setnewUsername(e.target.value)}
                              />

                              <button onClick={() => updateUser(u.id)}>
                                Save
                              </button>

                              <button onClick={() => seteditId(null)}>
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => editUser(u)}
                                className="btn btn-primary btn-sm me-2"
                              >
                                Edit
                              </button>

                              <button
                                onClick={() => deleteUser(u.id)}
                                className="btn btn-danger btn-sm"
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="text-center">
                    No users found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <div className="mt-5">
        <h3>Manage Posts</h3>

        <table className="table table-bordered">
          <thead>
            <tr>
              <th>Post ID</th>
              <th>Username</th>
              <th>Caption</th>
              <th>Post Image</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {posts.length > 0 ? (
              posts.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.username}</td>
                  <td>{p.caption}</td>
                  <td>
                    <img
                      src={p.postImage}
                      alt="Post"
                      style={{
                        width: "80px",
                        height: "80px",
                        objectFit: "cover",
                      }}
                    />
                  </td>
                  <td>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => deletePost(p.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="text-center">
                  No posts found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminDashboard;
