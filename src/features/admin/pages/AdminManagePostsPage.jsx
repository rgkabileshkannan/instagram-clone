import { useState } from "react";
import {
  useDeletePostMutation,
  useGetPostsQuery,
} from "../../api/apiSlice.js";
import Sidebar from "../../../shared/components/layout/Sidebar.jsx";
import AdminPostsTable from "../components/AdminPostsTable.jsx";
import "../admin-dashboard.css";

function AdminManagePostsPage() {
  const postsQuery = useGetPostsQuery();
  const [deletePostRequest] = useDeletePostMutation();
  const [deleteError, setDeleteError] = useState("");
  const posts = postsQuery.data ?? [];

  async function deletePost(id) {
    if (!window.confirm("Are you sure you want to delete this post?")) return;

    setDeleteError("");
    try {
      await deletePostRequest(id).unwrap();
    } catch (error) {
      console.error("Unable to delete post:", error);
      setDeleteError("Unable to delete post.");
    }
  }

  return (
    <div className="admin-layout">
      <aside className="admin-layout__sidebar" aria-label="Sidebar">
        <Sidebar variant="admin" />
      </aside>

      <main className="admin-layout__content">
        <div className="container mt-5">
          <h2>Manage Posts</h2>
          {deleteError && <p role="alert">{deleteError}</p>}

          <div className="admin-dashboard__section mt-4">
            {postsQuery.isLoading ? (
              <p>Loading posts...</p>
            ) : (
              <AdminPostsTable posts={posts} onDelete={deletePost} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default AdminManagePostsPage;
