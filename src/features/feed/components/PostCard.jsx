import { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import profilePath from "../../profile/profilePath.js";
import {
  useGetPostsQuery,
  useUpdatePostMutation,
} from "../../api/apiSlice.js";

function PostCard() {
  const [loadingLike, setloadingLike] = useState(null);
  const user = useSelector((state) => state.auth.user);
  const { data: posts = [], isError, isLoading } = useGetPostsQuery();
  const [updatePost] = useUpdatePostMutation();

  async function handleLike(post) {
    const recordId = post.recordId ?? post.id;
    if (!user || loadingLike === recordId) return;

    setloadingLike(recordId);

    try {
      const likedBy = post.likedBy ?? [];
      const alreadyLiked = likedBy.includes(user);

      const updatedLikedBy = alreadyLiked
        ? likedBy.filter((name) => name !== user)
        : [...likedBy, user];

      const updatedLikes = alreadyLiked
        ? Math.max((post.likes ?? 0) - 1, 0)
        : (post.likes ?? 0) + 1;

      await updatePost({
        id: recordId,
        likes: updatedLikes,
        likedBy: updatedLikedBy,
      }).unwrap();
    } catch (error) {
      console.log("Like error:", error);
      alert("Unable to update like");
    } finally {
      setloadingLike(null);
    }
  }

  return (
    <div className="post-feed">
      {isLoading ? (
        <div>loading posts</div>
      ) : isError ? (
        <p role="alert">Unable to load posts.</p>
      ) : posts.length > 0 ? (
        <div className="post-feed__list">
          {posts.map((post) => {
            const isLiked = (post.likedBy ?? []).includes(user);
            const recordId = post.recordId ?? post.id;

            return (
              <article className="post-card" key={recordId}>
                <div className="post-card__header">
                  <Link
                    className="post-card__profile-link"
                    to={profilePath(post.username, user)}
                  >
                    <img
                      className="post-card__avatar"
                      src={post.profileImage}
                      alt=""
                    />
                    <h2 className="post-card__username">{post.username}</h2>
                  </Link>
                </div>

                <img
                  className="post-card__image"
                  src={post.postImage}
                  alt="post"
                />

                <div className="post-card__actions">
                  <button
                    type="button"
                    className={`post-card__like-button button-icon${isLiked ? " is-liked" : ""}`}
                    aria-label={isLiked ? "Unlike post" : "Like post"}
                    aria-pressed={isLiked}
                    onClick={() => handleLike(post)}
                  >
                    <i
                      className={isLiked ? "bi bi-heart-fill" : "bi bi-heart"}
                      aria-hidden="true"
                    ></i>
                  </button>
                  <i className="bi bi-chat" aria-hidden="true"></i>
                  <i className="bi bi-send" aria-hidden="true"></i>
                </div>

                <div className="post-card__likes">
                  <b>{post.likes ?? 0} likes</b>
                </div>

                <p className="post-card__caption">{post.caption}</p>
              </article>
            );
          })}
        </div>
      ) : (
        <div>loading posts</div>
      )}
    </div>
  );
}

export default PostCard;
