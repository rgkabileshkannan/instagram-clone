import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logout } from "../../auth/authSlice.js";
import httpClient from "../../../shared/services/httpClient.js";
import {
  apiSlice,
  useDeletePostMutation,
  useGetPostsQuery,
} from "../../api/apiSlice.js";
import Sidebar from "../../../shared/components/layout/Sidebar.jsx";
import "../admin-dashboard.css";
import AdminPostsTable from "../components/AdminPostsTable.jsx";
import AdminUsersTable from "../components/AdminUsersTable.jsx";

function AdminDashboardPage() {
  const navigate = useNavigate();

  const [users, setusers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [editId, seteditId] = useState(null);
  const [newUsername, setnewUsername] = useState("");
  const dispatch = useDispatch();
  const postsQuery = useGetPostsQuery();
  const [deletePostRequest] = useDeletePostMutation();
  const posts = postsQuery.data ?? [];
  const loading = usersLoading || postsQuery.isLoading;

  useEffect(() => {
    httpClient
      .get("user")
      .then((userRes) => {
        setusers(userRes.data);
      })
      .catch((err) => {
        console.log(err);
      })
      .finally(() => {
        setUsersLoading(false);
      });
  }, []);
  //------------------------get user and post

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
          httpClient.get("posts"),
          httpClient.get("profiles"),
          httpClient.get("suggestion"),
          httpClient.get("follows"),
          httpClient.get("story"),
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
        ...userPosts.map((post) => httpClient.delete(`posts/${post.id}`)),
        ...userProfiles.map((profile) =>
          httpClient.delete(`profiles/${profile.id}`),
        ),
        ...userSuggestions.map((suggestion) =>
          httpClient.delete(`suggestion/${suggestion.id}`),
        ),
        ...userFollows.map((follow) =>
          httpClient.delete(`follows/${follow.id}`),
        ),
        ...userStories.map((story) => httpClient.delete(`story/${story.id}`)),
        ...postsLikedByUser.map((post) => {
          const likedBy = post.likedBy ?? [];
          const updatedLikedBy = likedBy.filter((name) => name !== username);

          return httpClient.patch(`posts/${post.id}`, {
            likedBy: updatedLikedBy,
            likes: Math.max(
              (post.likes ?? likedBy.length) -
                (likedBy.length - updatedLikedBy.length),
              0,
            ),
          });
        }),
      ]);

      await httpClient.delete(`user/${id}`);

      setusers((previousUsers) =>
        previousUsers.filter((user) => user.id !== id),
      );
      dispatch(
        apiSlice.util.invalidateTags(["Profile", "Post", "Follow", "Story"]),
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
    httpClient
      .patch(`user/${id}`, {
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

  async function deletePost(id) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this post?",
    );

    if (!confirmDelete) return;

    try {
      await deletePostRequest(id).unwrap();
      alert("Post deleted successfully");
    } catch (error) {
      console.error("Unable to delete post:", error);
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
    <div className="admin-layout">
      <aside className="admin-layout__sidebar" aria-label="Sidebar">
        <Sidebar variant="admin" />
      </aside>

      <main className="admin-layout__content">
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

          <div className="admin-dashboard__section mt-5" id="manage-users">
            <h3>Manage Users</h3>

            <AdminUsersTable
              users={users}
              loading={loading}
              editId={editId}
              newUsername={newUsername}
              onUsernameChange={setnewUsername}
              onEdit={editUser}
              onUpdate={updateUser}
              onCancel={() => seteditId(null)}
              onDelete={deleteUser}
            />
          </div>

          <div className="admin-dashboard__section mt-5" id="manage-posts">
            <h3>Manage Posts</h3>

            <AdminPostsTable posts={posts} onDelete={deletePost} />
          </div>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboardPage;
