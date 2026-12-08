import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

function Post() {
  const [posts, setposts] = useState([]);
  const [loadingLike, setloadingLike] = useState(null);

  const user = useSelector((state) => state.auth.user);

  useEffect(() => {
    fetch("http://localhost:3001/posts")
      .then((data) => data.json())
      .then((data) => setposts(data))
      .catch((error) => console.log(error));
  }, []);

  async function handleLike(post) {
    if (!user || loadingLike === post.id) return;

    setloadingLike(post.id);

    try {
      const likedBy = post.likedBy ?? [];
      const alreadyLiked = likedBy.includes(user);

      const updatedLikedBy = alreadyLiked
        ? likedBy.filter((name) => name !== user)
        : [...likedBy, user];

      const updatedLikes = alreadyLiked
        ? Math.max((post.likes ?? 0) - 1, 0)
        : (post.likes ?? 0) + 1;

      const res = await fetch(`http://localhost:3001/posts/${post.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          likes: updatedLikes,
          likedBy: updatedLikedBy,
        }),
      });

      if (!res.ok) {
        throw new Error("Unable to update like");
      }

      const updatedPost = await res.json();

      setposts((prev) =>
        prev.map((item) => (item.id === post.id ? updatedPost : item)),
      );
    } catch (error) {
      console.log("Like error:", error);
      alert("Unable to update like");
    } finally {
      setloadingLike(null);
    }
  }

  return (
    <div className="post-feed">
      {posts.length > 0 ? (
        <div className="post-feed__list">
          {posts.map((post) => {
            const isLiked = (post.likedBy ?? []).includes(user);

            return (
              <article className="post-card" key={post.id}>
                <div className="post-card__header">
                  <img
                    className="post-card__avatar"
                    src={post.profileImage}
                    alt=""
                  />

                  <h2 className="post-card__username">{post.username}</h2>
                </div>

                <img
                  className="post-card__image"
                  src={post.postImage}
                  alt="post"
                />

                <div className="post-card__actions">
                  <button
                    type="button"
                    className={`post-card__like-button${isLiked ? " is-liked" : ""}`}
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

export default Post;
