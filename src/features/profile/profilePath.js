function profilePath(username, currentUser) {
  return username === currentUser
    ? "/home/profile"
    : `/home/users/${encodeURIComponent(username)}`;
}

export default profilePath;
