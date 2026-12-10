import { useMemo, useState } from "react";
import {
  useDeleteFollowMutation,
  useLazyGetFollowsQuery,
  useLazyGetProfilesQuery,
  useUpdateProfileMutation,
} from "../../api/apiSlice.js";

const EMPTY_LIST = [];

function useProfileFollows(user) {
  const [showList, setShowList] = useState("");
  const [followLoading, setFollowLoading] = useState(false);
  const [loadFollows, followsQuery] = useLazyGetFollowsQuery();
  const [loadProfiles, profilesQuery] = useLazyGetProfilesQuery();
  const [deleteFollowRequest] = useDeleteFollowMutation();
  const [updateProfileRequest] = useUpdateProfileMutation();
  const follows = followsQuery.data || EMPTY_LIST;
  const profiles = profilesQuery.data || EMPTY_LIST;

  const followUsers = useMemo(() => {
    if (!showList) return [];

    return follows
      .filter((item) =>
        showList === "followers"
          ? item.following === user
          : item.follower === user,
      )
      .map((item) => {
        const username =
          showList === "followers" ? item.follower : item.following;
        const profile = profiles.find((person) => person.username === username);
        return { ...item, username, profileImage: profile?.profileImage };
      });
  }, [follows, profiles, showList, user]);

  async function openFollowList(type) {
    try {
      await Promise.all([
        loadFollows().unwrap(),
        loadProfiles().unwrap(),
      ]);
      setShowList(type);
    } catch (error) {
      console.error("Unable to load follow list:", error);
      alert("Unable to load follow list");
    }
  }

  async function removeFollow(item) {
    if (followLoading) return;

    const action =
      showList === "followers" ? "remove this follower" : "unfollow this user";
    if (!window.confirm(`Are you sure you want to ${action}?`)) return;

    setFollowLoading(true);
    try {
      await deleteFollowRequest(item.id).unwrap();
      const remainingFollows = follows.filter(
        (follow) => follow.id !== item.id,
      );
      const myProfile = profiles.find(
        (profile) => profile.username === user,
      );
      const otherUsername =
        showList === "followers" ? item.follower : item.following;
      const otherProfile = profiles.find(
        (profile) => profile.username === otherUsername,
      );

      if (!myProfile || !otherProfile) {
        throw new Error("Profile not found");
      }

      const myFollowers = remainingFollows.filter(
        (follow) => follow.following === user,
      ).length;
      const myFollowing = remainingFollows.filter(
        (follow) => follow.follower === user,
      ).length;
      const otherFollowers = remainingFollows.filter(
        (follow) => follow.following === otherUsername,
      ).length;
      const otherFollowing = remainingFollows.filter(
        (follow) => follow.follower === otherUsername,
      ).length;

      await Promise.all([
        updateProfileRequest({
          id: myProfile.id,
          followers: myFollowers,
          following: myFollowing,
        }).unwrap(),
        updateProfileRequest({
          id: otherProfile.id,
          followers: otherFollowers,
          following: otherFollowing,
        }).unwrap(),
      ]);

    } catch (error) {
      console.error("Unable to update follow relationship:", error);
      alert("Unable to update follow relationship");
    } finally {
      setFollowLoading(false);
    }
  }

  return {
    showList,
    setShowList,
    followUsers,
    followLoading,
    openFollowList,
    removeFollow,
  };
}

export default useProfileFollows;
