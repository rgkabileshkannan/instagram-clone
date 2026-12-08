import Stories from "../components/Stories";
import Post from "../components/Post";

function Feed() {
  return (
    <div className="feed-page">
      <Stories />
      <Post />
    </div>
  );
}

export default Feed;
