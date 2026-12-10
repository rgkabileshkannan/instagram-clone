function AdminUsersTable({
  users,
  loading,
  editId,
  newUsername,
  onUsernameChange,
  onEdit,
  onUpdate,
  onCancel,
  onDelete,
}) {
  if (loading) return <p>Loading...</p>;

  return (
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
          users.map((user) => (
            <tr key={user.id}>
              <td>{user.id}</td>
              <td>{user.username}</td>
              <td>{user.role}</td>
              <td>
                {user.role === "user" &&
                  (editId === user.id ? (
                    <>
                      <input
                        type="text"
                        value={newUsername}
                        onChange={(event) =>
                          onUsernameChange(event.target.value)
                        }
                      />
                      <button onClick={() => onUpdate(user.id)}>Save</button>
                      <button onClick={onCancel}>Cancel</button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => onEdit(user)}
                        className="btn btn-primary btn-sm me-2"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => onDelete(user.id)}
                        className="btn btn-danger btn-sm"
                      >
                        Delete
                      </button>
                    </>
                  ))}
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
  );
}

export default AdminUsersTable;
