function ProfileEditor({ profile, onChange, onImageChange, onSave, onCancel }) {
  return (
    <div>
      <div className="my-3">
        <img
          src={profile.profileImage}
          alt="Profile preview"
          className="rounded-circle"
          style={{ width: "100px", height: "100px", objectFit: "cover" }}
        />
        <input
          type="file"
          accept="image/*"
          className="form-control my-3"
          onChange={onImageChange}
        />
      </div>
      <input
        type="text"
        value={profile.username}
        name="username"
        className="form-control my-4"
        onChange={onChange}
      />
      <input
        type="text"
        value={profile.bio}
        name="bio"
        className="form-control"
        placeholder="Enter your bio"
        onChange={onChange}
      />
      <div className="d-flex gap-3 my-4">
        <button type="button" className="btn btn-primary" onClick={onSave}>
          Update
        </button>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export default ProfileEditor;
