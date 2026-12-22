import { useState } from "react";

function AdminPostsTable({ posts, onDelete }) {
  const [usernameFilter, setUsernameFilter] = useState("");
  const normalizedFilter = usernameFilter.trim().toLowerCase();
  const filteredPosts = posts.filter((post) =>
    (post.username ?? "").toLowerCase().includes(normalizedFilter),
  );

  return (
    <>
      <div className="admin-post-filters">
        <div>
          <label className="form-label" htmlFor="admin-post-username">
            Username
          </label>
          <input
            id="admin-post-username"
            className="form-control"
            type="search"
            placeholder="Search username"
            value={usernameFilter}
            onChange={(event) => setUsernameFilter(event.target.value)}
          />
        </div>
      </div>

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
          {filteredPosts.length > 0 ? (
            filteredPosts.map((post) => (
              <tr key={post.recordId ?? post.id}>
                <td>{post.id}</td>
                <td>{post.username}</td>
                <td>{post.caption}</td>
                <td>
                  <img
                    src={post.postImage}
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
                    onClick={() => onDelete(post.recordId ?? post.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="5" className="text-center">
                {posts.length > 0
                  ? "No posts match this username"
                  : "No posts found"}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}

export default AdminPostsTable;
