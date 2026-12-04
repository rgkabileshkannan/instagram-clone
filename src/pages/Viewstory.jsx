import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

function Viewstory() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);

  const [stories, setstories] = useState(null);

  useEffect(() => {
    fetch("http://localhost:3001/story")
      .then((data) => data.json())
      .then((data) => {
        const sortedStory = [
          ...data.filter((s) => s.username === user),
          ...data.filter((s) => s.username !== user),
        ];

        setstories(sortedStory);

        const check = sortedStory.find((s) => String(s.id) === String(id));

        if (!check) {
          navigate("/home", { replace: true });
        }
      })
      .catch((err) => console.log(err));
  }, [id, user, navigate]);

  const currentIndex = stories
    ? stories.findIndex((s) => String(s.id) === String(id))
    : -1;

  const story = currentIndex >= 0 ? stories[currentIndex] : null;

  return (
    <>
      <div>
        {story ? (
          <div className="storycontainer justify-content-center">
            <div className="viewback d-flex justify-content-end">
              <button
                className="viewbu d-inline-flex align-items-center"
                onClick={() => navigate("/home")}
              >
                <i className="bi bi-arrow-left"></i> Back
              </button>
            </div>

            {currentIndex > 0 && (
              <Link
                to={`/story/${stories[currentIndex - 1].id}/${stories.length}`}
              >
                <i className="bi bi-arrow-left-square-fill"></i>
              </Link>
            )}

            <img className="makesize" src={story.postImage} alt="story" />

            {currentIndex < stories.length - 1 && (
              <Link
                to={`/story/${stories[currentIndex + 1].id}/${stories.length}`}
              >
                <i className="bi bi-arrow-right-square-fill w-10"></i>
              </Link>
            )}
          </div>
        ) : (
          <div>loading</div>
        )}
      </div>
    </>
  );
}

export default Viewstory;
