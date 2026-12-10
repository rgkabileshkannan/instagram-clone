function AdminPostsTable({ posts, onDelete }) {
  return (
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
          posts.map((post) => (
            <tr key={post.id}>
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
                  onClick={() => onDelete(post.id)}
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
  );
}

export default AdminPostsTable;
