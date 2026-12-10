import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  useGetProfilesQuery,
  useGetStoriesQuery,
} from "../../api/apiSlice.js";
import StoryComposer from "./StoryComposer.jsx";
import StoryItem from "./StoryItem.jsx";
import { isStoryActive, orderStories } from "../storyUtils.js";

const EMPTY_STORIES = [];

function StoryBar() {
  const [composerOpen, setcomposerOpen] = useState(false);
  const [now, setNow] = useState(Date.now);
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const storiesQuery = useGetStoriesQuery();
  const profilesQuery = useGetProfilesQuery(user, { skip: !user });
  const allStories = storiesQuery.data ?? EMPTY_STORIES;
  const profiles = profilesQuery.data ?? [];
  const story = useMemo(
    () =>
      orderStories(
        allStories.filter((item) => isStoryActive(item, now)),
        user,
      ),
    [allStories, now, user],
  );
  const currentProfile = profiles.find((profile) => profile.username === user);
  const profileImage =
    currentProfile?.profileImage ??
    story.find((item) => item.username === user)?.profileImage ??
    "";
  const loading = storiesQuery.isLoading || profilesQuery.isLoading;
  const loadError =
    storiesQuery.isError || profilesQuery.isError
      ? "Unable to load stories"
      : "";

  useEffect(() => {
    const nextExpiration = story.reduce((soonest, item) => {
      const expiresAt = Date.parse(item.expiresAt ?? "");
      return Number.isFinite(expiresAt) && expiresAt < soonest
        ? expiresAt
        : soonest;
    }, Infinity);

    if (!Number.isFinite(nextExpiration)) return undefined;

    const timer = window.setTimeout(
      () => {
        setNow(Date.now());
      },
      Math.max(nextExpiration - Date.now() + 10, 0),
    );

    return () => window.clearTimeout(timer);
  }, [story]);

  const groups = useMemo(() => {
    const groupedStories = new Map();

    story.forEach((item) => {
      if (!groupedStories.has(item.username)) {
        groupedStories.set(item.username, {
          username: item.username,
          profileImage: item.profileImage,
          stories: [],
        });
      }

      groupedStories.get(item.username).stories.push(item);
    });

    return [...groupedStories.values()];
  }, [story]);

  const currentUserGroup = groups.find((group) => group.username === user);
  const displayGroups = user
    ? [
        {
          username: user,
          profileImage: profileImage || currentUserGroup?.profileImage || "",
          stories: currentUserGroup?.stories ?? [],
          isCurrentUser: true,
        },
        ...groups.filter((group) => group.username !== user),
      ]
    : groups;

  function openComposer() {
    setcomposerOpen(true);
  }

  function openStory(storyToOpen) {
    navigate(`/story/${storyToOpen.id}/${story.length}`);
  }

  return (
    <>
      <div className="story-list" aria-label="Stories">
        {displayGroups.map((group) => (
          <StoryItem
            key={group.username}
            group={group}
            currentUser={user}
            seen={
              group.stories.length > 0 &&
              group.stories.every((item) => (item.viewers ?? []).includes(user))
            }
            onOpen={openStory}
            onAdd={openComposer}
          />
        ))}

        {loading && <p className="stories-loading">Loading stories...</p>}
        {!loading && loadError && (
          <p className="stories-loading" role="alert">
            {loadError}
          </p>
        )}
        {!loading && !loadError && displayGroups.length === 0 && (
          <p className="stories-loading">No stories available</p>
        )}
      </div>

      {composerOpen && (
        <StoryComposer
          user={user}
          profileImage={profileImage}
          onClose={() => setcomposerOpen(false)}
        />
      )}
    </>
  );
}

export default StoryBar;
