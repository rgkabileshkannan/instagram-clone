import { useState } from "react";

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
  const [usernameFilter, setUsernameFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  if (loading) return <p>Loading...</p>;

  const normalizedUsernameFilter = usernameFilter.trim().toLowerCase();
  const filteredUsers = users.filter(
    (user) =>
      (user.username ?? "").toLowerCase().includes(normalizedUsernameFilter) &&
      (roleFilter === "all" || user.role === roleFilter),
  );

  return (
    <>
      <div className="admin-user-filters">
        <div className="admin-user-filters__search">
          <label className="form-label" htmlFor="admin-user-search">
            Username
          </label>
          <input
            id="admin-user-search"
            className="form-control"
            type="search"
            placeholder="Search username"
            value={usernameFilter}
            onChange={(event) => setUsernameFilter(event.target.value)}
          />
        </div>
        <div className="admin-user-filters__role">
          <label className="form-label" htmlFor="admin-user-role">
            Role
          </label>
          <select
            id="admin-user-role"
            className="form-select"
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
          >
            <option value="all">All roles</option>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>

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
          {filteredUsers.length > 0 ? (
            filteredUsers.map((user) => (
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
                        <button
                          className="btn btn-primary"
                          onClick={() => onUpdate(user.id)}
                        >
                          Save
                        </button>
                        <button className="btn btn-secondary" onClick={onCancel}>
                          Cancel
                        </button>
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
                {users.length > 0
                  ? "No users match these filters"
                  : "No users found"}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}

export default AdminUsersTable;
