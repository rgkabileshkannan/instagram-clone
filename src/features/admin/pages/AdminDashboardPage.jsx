import { useState } from "react";
import {
  deleteUserAndRelatedData,
  getCollection,
  publicUser,
  updateItem,
} from "../../../shared/services/localDataStore.js";
import { apiSlice, useGetPostsQuery } from "../../api/apiSlice.js";
import { useDispatch } from "react-redux";
import Sidebar from "../../../shared/components/layout/Sidebar.jsx";
import "../admin-dashboard.css";
import AdminUsersTable from "../components/AdminUsersTable.jsx";

function getInitialUsers() {
  try {
    return { users: getCollection("user").map(publicUser), error: "" };
  } catch (error) {
    console.error("Unable to load users:", error);
    return { users: [], error: "Unable to load users from browser storage." };
  }
}

function AdminDashboardPage() {
  const [userState, setUserState] = useState(getInitialUsers);
  const { users, error: usersError } = userState;
  const [editId, seteditId] = useState(null);
  const [newUsername, setnewUsername] = useState("");
  const dispatch = useDispatch();
  const postsQuery = useGetPostsQuery();
  const posts = postsQuery.data ?? [];
  const loading = postsQuery.isLoading;
  //------------------------get user and post

  async function deleteUser(id) {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this user?",
    );

    if (!confirmDelete) return;

    try {
      deleteUserAndRelatedData(id);
      setUserState((previous) => ({
        ...previous,
        users: previous.users.filter((user) => user.id !== id),
      }),
      );
      dispatch(
        apiSlice.util.invalidateTags(["Profile", "Post", "Follow", "Story"]),
      );
    } catch (error) {
      console.error("Unable to delete user and related data:", error);
      alert("Unable to delete user and related data");
    }
  }
  //------------------------delete the user

  function editUser(user) {
    seteditId(user.id);
    setnewUsername(user.username);
  }

  function updateUser(id) {
    try {
      const updatedUser = updateItem("user", id, { username: newUsername });
      setUserState((previous) => ({
        ...previous,
        users: previous.users.map((user) =>
          user.id === id ? publicUser(updatedUser) : user,
        ),
      }));
      seteditId(null);
      setnewUsername("");
      alert("Username updated successfully");
    } catch (error) {
      console.error("Unable to update user:", error);
      alert("Unable to update user");
    }
  }
  //------------------------update the user

  return (
    <div className="admin-layout">
      <aside className="admin-layout__sidebar" aria-label="Sidebar">
        <Sidebar variant="admin" />
      </aside>

      <main className="admin-layout__content">
        <div className="container mt-5">
          <h2>Admin Dashboard</h2>

          <p>Welcome Admin!</p>
          {usersError && <p role="alert">{usersError}</p>}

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

        </div>
      </main>
    </div>
  );
}

export default AdminDashboardPage;
