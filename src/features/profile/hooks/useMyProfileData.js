import {
  useGetPostsQuery,
  useGetProfilesQuery,
} from "../../api/apiSlice.js";

function useMyProfileData(user) {
  const profileQuery = useGetProfilesQuery(user, { skip: !user });
  const postsQuery = useGetPostsQuery(user, { skip: !user });

  return {
    profile: profileQuery.data?.[0] ?? null,
    posts: postsQuery.data ?? [],
    loading: profileQuery.isLoading || postsQuery.isLoading,
    error: profileQuery.error || postsQuery.error,
  };
}

export default useMyProfileData;
