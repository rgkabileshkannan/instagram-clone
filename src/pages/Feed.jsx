import Stories from "../components/Stories";
import Post from "../components/Post";

function Feed() {
  return (
    <div style={{ padding: "0 60px" }}>
      <div>
        <Stories />
      </div>
      <div>
        <Post />
      </div>
    </div>
  );
}

export default Feed;
