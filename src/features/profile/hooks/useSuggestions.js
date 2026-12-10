import { useState } from "react";
import {
  useAddFollowMutation,
  useGetFollowsQuery,
  useGetProfilesQuery,
  useLazyGetFollowsQuery,
  useUpdateProfileMutation,
} from "../../api/apiSlice.js";

function useSuggestions(user) {
  const [followingId, setFollowingId] = useState(null);
  const [hiddenUsernames, setHiddenUsernames] = useState([]);
  const { data: myProfiles = [] } = useGetProfilesQuery(user, {
    skip: !user,
  });
  const { data: profiles = [] } = useGetProfilesQuery(undefined, {
    skip: !user,
  });
  const { data: follows = [] } = useGetFollowsQuery(
    { follower: user },
    { skip: !user },
  );
  const [loadExactFollows] = useLazyGetFollowsQuery();
  const [addFollowRequest] = useAddFollowMutation();
  const [updateProfileRequest] = useUpdateProfileMutation();

  const profile = myProfiles[0] ?? null;
  const followedUsers = new Set(follows.map((follow) => follow.following));
  const suggestions = profiles.filter(
    (item) =>
      item.username !== user &&
      !followedUsers.has(item.username) &&
      !hiddenUsernames.includes(item.username),
  );

  async function followUser(targetUser) {
    if (followingId) return;
    setFollowingId(targetUser.id);

    try {
      const existingFollows = await loadExactFollows({
        follower: user,
        following: targetUser.username,
      }).unwrap();
      if (existingFollows.length > 0) {
        setHiddenUsernames((current) => [...current, targetUser.username]);
        return;
      }

      const myProfile = profiles.find((item) => item.username === user);
      const targetProfile = profiles.find(
        (item) => item.username === targetUser.username,
      );
      if (!myProfile || !targetProfile) {
        throw new Error("Profile not found");
      }

      await addFollowRequest({
        follower: user,
        following: targetUser.username,
      }).unwrap();
      await Promise.all([
        updateProfileRequest({
          id: targetProfile.id,
          followers: (targetProfile.followers ?? 0) + 1,
        }).unwrap(),
        updateProfileRequest({
          id: myProfile.id,
          following: (myProfile.following ?? 0) + 1,
        }).unwrap(),
      ]);
    } catch (error) {
      console.error("Follow error:", error);
      alert("Unable to follow user. Please try again.");
    } finally {
      setFollowingId(null);
    }
  }

  return { profile, suggestions, followingId, followUser };
}

export default useSuggestions;
