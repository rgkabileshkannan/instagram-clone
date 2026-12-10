function PostComposer({
  postImage,
  caption,
  location,
  onImageChange,
  onCaptionChange,
  onLocationChange,
  onShare,
  onCancel,
}) {
  return (
    <div className="card p-4 my-4">
      <h5 className="mb-3">Create New Post</h5>
      <input
        type="file"
        accept="image/*,video/*"
        className="form-control mb-3"
        onChange={onImageChange}
      />
      {postImage &&
        (postImage.startsWith("data:video") ? (
          <video src={postImage} controls width="200" className="mb-3" />
        ) : (
          <img
            src={postImage}
            alt="Post preview"
            width="200"
            className="mb-3"
          />
        ))}
      <input
        type="text"
        className="form-control mb-3"
        placeholder="Write a caption..."
        value={caption}
        onChange={onCaptionChange}
      />
      <input
        type="text"
        className="form-control mb-3"
        placeholder="Add location"
        value={location}
        onChange={onLocationChange}
      />
      <div className="d-flex gap-3">
        <button className="btn btn-primary" onClick={onShare}>Share</button>
        <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

export default PostComposer;
