import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  useDeleteStoryMutation,
  useGetStoriesQuery,
  useUpdateStoryMutation,
} from "../../api/apiSlice.js";
import {
  getStoryMediaType,
  isStoryActive,
  orderStories,
} from "../storyUtils.js";
import StoryViewerContent from "../components/StoryViewerContent.jsx";
import { IMAGE_STORY_DURATION_MS } from "../../../shared/config/appConfig.js";

const EMPTY_STORIES = [];

function StoryViewerPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const storiesQuery = useGetStoriesQuery();
  const [updateStory] = useUpdateStoryMutation();
  const [deleteStoryRequest, { isLoading: deleting }] =
    useDeleteStoryMutation();
  const [viewerErrorState, setViewerErrorState] = useState(null);
  const [deleteErrorState, setDeleteErrorState] = useState(null);
  const [mediaErrorState, setMediaErrorState] = useState(null);
  const rawStories = storiesQuery.data ?? EMPTY_STORIES;
  const stories = useMemo(
    () => orderStories(rawStories.filter(isStoryActive), user),
    [rawStories, user],
  );
  const currentIndex = stories.findIndex(
    (story) => String(story.id) === String(id),
  );
  const story = currentIndex >= 0 ? stories[currentIndex] : null;
  const storyId = story?.id;
  const storyExpiresAt = story?.expiresAt;
  const mediaType = story ? getStoryMediaType(story) : "";
  const media = story?.postImage ?? story?.media ?? "";
  const nextStoryId = stories[currentIndex + 1]?.id;
  const isOwner = story?.username === user;
  const viewers = story?.viewers ? [...new Set(story.viewers)] : [];
  const loadError = storiesQuery.isError
    ? "Unable to load this story. Please try again."
    : "";
  const viewerError =
    viewerErrorState?.id === id ? viewerErrorState.message : "";
  const deleteError =
    deleteErrorState?.id === id ? deleteErrorState.message : "";
  const mediaError = mediaErrorState?.id === id;

  useEffect(() => {
    if (storiesQuery.isLoading || storiesQuery.isError) return;
    if (!story) {
      navigate("/home", { replace: true });
      return;
    }

    const storyViewers = Array.isArray(story.viewers) ? story.viewers : [];
    if (
      user &&
      story.username !== user &&
      !storyViewers.includes(user)
    ) {
      updateStory({
        id: story.id,
        viewers: [...new Set([...storyViewers, user])],
      })
        .unwrap()
        .catch((error) => {
          console.error("Story viewer update error:", error);
          setViewerErrorState({
            id,
            message: "Unable to record this story view.",
          });
        });
    }
  }, [id, navigate, storiesQuery.isError, storiesQuery.isLoading, story, updateStory, user]);

  function navigateToStory(index) {
    if (index < 0 || index >= stories.length) return;
    navigate(`/story/${stories[index].id}/${stories.length}`);
  }

  function advanceStory() {
    if (nextStoryId !== undefined) {
      navigate(`/story/${nextStoryId}/${stories.length}`);
    } else {
      navigate("/home");
    }
  }

  useEffect(() => {
    if (storyId === undefined || storyId === null) return undefined;

    const expiration = storyExpiresAt
      ? Date.parse(storyExpiresAt)
      : Number.POSITIVE_INFINITY;
    const timeUntilExpiration = Number.isFinite(expiration)
      ? Math.max(expiration - Date.now(), 0)
      : Number.POSITIVE_INFINITY;
    const delay =
      mediaType === "video"
        ? timeUntilExpiration
        : Math.min(IMAGE_STORY_DURATION_MS, timeUntilExpiration);

    if (!Number.isFinite(delay)) return undefined;

    const timer = window.setTimeout(() => {
      if (nextStoryId !== undefined) {
        navigate(`/story/${nextStoryId}/${stories.length}`);
      } else {
        navigate("/home");
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [mediaType, navigate, nextStoryId, storyExpiresAt, storyId, stories.length]);

  async function deleteStory() {
    if (!story || !isOwner || deleting) return;
    if (!window.confirm("Delete this story?")) return;

    setDeleteErrorState({ id, message: "" });
    try {
      await deleteStoryRequest(story.id).unwrap();
      const remainingStories = stories.filter(
        (item) => String(item.id) !== String(story.id),
      );

      if (remainingStories.length === 0) {
        navigate("/home", { replace: true });
        return;
      }

      const nextIndex = Math.min(currentIndex, remainingStories.length - 1);
      navigate(
        `/story/${remainingStories[nextIndex].id}/${remainingStories.length}`,
        { replace: true },
      );
    } catch (error) {
      console.error("Story deletion error:", error);
      setDeleteErrorState({
        id,
        message: "Unable to delete this story. Please try again.",
      });
    }
  }

  return (
    <StoryViewerContent
      story={story}
      user={user}
      isOwner={isOwner}
      deleting={deleting}
      mediaType={mediaType}
      media={media}
      mediaError={mediaError}
      setMediaError={() => setMediaErrorState({ id })}
      currentIndex={currentIndex}
      storyCount={stories.length}
      viewers={viewers}
      loadError={loadError}
      viewerError={viewerError}
      deleteError={deleteError}
      onClose={() => navigate("/home")}
      onDelete={deleteStory}
      onPrevious={() => navigateToStory(currentIndex - 1)}
      onNext={advanceStory}
    />
  );
}

export default StoryViewerPage;
