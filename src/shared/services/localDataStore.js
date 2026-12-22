import seedData from "../../../db.json";

const STORAGE_KEY = "insta-demo-data-v1";
const COLLECTIONS = [
  "user",
  "profiles",
  "posts",
  "follows",
  "story",
  "suggestion",
];

function createInitialData() {
  const data = structuredClone(seedData);
  delete data.$schema;
  COLLECTIONS.forEach((collection) => {
    if (!Array.isArray(data[collection])) data[collection] = [];
  });
  data.chatMessages = [];
  migratePostIds(data);
  return data;
}

function readData() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === null) {
    const data = createInitialData();
    writeData(data);
    return data;
  }

  let data;
  try {
    data = JSON.parse(saved);
  } catch (error) {
    throw new Error(
      "Saved app data is invalid. Clear this site's local storage to restart.",
      { cause: error },
    );
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error(
      "Saved app data is invalid. Clear this site's local storage to restart.",
    );
  }
  COLLECTIONS.forEach((collection) => {
    if (!Array.isArray(data[collection])) data[collection] = [];
  });
  if (!Array.isArray(data.chatMessages)) data.chatMessages = [];
  if (migratePostIds(data)) writeData(data);
  return data;
}

function writeData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    if (error?.name === "QuotaExceededError") {
      throw new Error(
        "Browser storage is full. Remove some media or clear this site's stored data.",
        { cause: error },
      );
    }
    throw error;
  }
}

function getCollection(name, filters = {}) {
  if (!COLLECTIONS.includes(name))
    throw new Error(`Unknown data collection: ${name}`);
  const collection = readData()[name];
  return collection.filter((item) =>
    Object.entries(filters).every(
      ([key, value]) =>
        value === undefined || value === "" || item[key] === value,
    ),
  );
}

function createItem(name, item) {
  if (!COLLECTIONS.includes(name))
    throw new Error(`Unknown data collection: ${name}`);
  const data = readData();
  const created = { ...item, id: item.id ?? crypto.randomUUID() };
  data[name].push(created);
  writeData(data);
  return created;
}

function migratePostIds(data) {
  let changed = false;
  data.posts.forEach((post) => {
    const author =
      data.user.find(
        (user) =>
          post.userId !== undefined && String(user.id) === String(post.userId),
      ) ?? data.user.find((user) => user.username === post.username);
    if (!author) return;

    if (post.recordId === undefined) {
      post.recordId = post.id;
      changed = true;
    }
    if (post.id !== author.id) {
      post.id = author.id;
      changed = true;
    }
    if (String(post.userId) !== String(author.id)) {
      post.userId = author.id;
      changed = true;
    }
  });
  return changed;
}

function updateItem(name, id, updates) {
  if (!COLLECTIONS.includes(name))
    throw new Error(`Unknown data collection: ${name}`);
  const data = readData();
  const item = data[name].find((entry) => {
    const entryId = name === "posts" ? (entry.recordId ?? entry.id) : entry.id;
    return String(entryId) === String(id);
  });
  if (!item) throw new Error("The requested item was not found.");
  Object.assign(item, updates);
  writeData(data);
  return item;
}

function deleteItem(name, id) {
  if (!COLLECTIONS.includes(name))
    throw new Error(`Unknown data collection: ${name}`);
  const data = readData();
  const index = data[name].findIndex((entry) => {
    const entryId = name === "posts" ? (entry.recordId ?? entry.id) : entry.id;
    return String(entryId) === String(id);
  });
  if (index === -1) throw new Error("The requested item was not found.");
  const [removed] = data[name].splice(index, 1);
  writeData(data);
  return removed;
}

function nextNumericId(items) {
  const ids = new Set(
    items
      .map((item) => item.id)
      .filter((id) => /^\d+$/.test(String(id)))
      .map(Number)
      .filter(Number.isSafeInteger),
  );
  const highestId = [...ids].reduce((highest, id) => Math.max(highest, id), 0);
  let nextId = highestId + 1;
  while (ids.has(nextId)) nextId += 1;
  if (!Number.isSafeInteger(nextId)) {
    throw new Error("Unable to generate a unique numeric ID.");
  }
  return nextId;
}

function createPost(post) {
  const data = readData();
  const author = data.user.find((user) => user.username === post.username);
  if (!author) throw new Error("Unable to find the post author.");

  let recordId = crypto.randomUUID();
  while (
    data.posts.some(
      (item) => String(item.recordId ?? item.id) === String(recordId),
    )
  ) {
    recordId = crypto.randomUUID();
  }

  const created = { ...post, id: author.id, recordId, userId: author.id };
  data.posts.push(created);
  writeData(data);
  return created;
}

function publicUser(account) {
  const result = { ...account };
  delete result.password;
  return result;
}

function login(credentials) {
  const username = credentials?.username?.trim();
  const password = credentials?.password;
  if (
    !username ||
    typeof password !== "string" ||
    !password ||
    password.length > 256
  ) {
    throw new Error("Enter a username and password.");
  }

  const identity = username.toLowerCase();
  const account = getCollection("user").find(
    (user) =>
      user.username?.toLowerCase() === identity ||
      user.email?.toLowerCase() === identity,
  );
  if (!account || account.password !== password) {
    throw new Error("Invalid username or password.");
  }
  return publicUser(account);
}

function signup(account) {
  const fullname = account?.fullname?.trim();
  const email = account?.email?.trim();
  const username = account?.username?.trim();
  const password = account?.password;
  const profileImage = account?.profileImage;
  if (
    !fullname ||
    !email ||
    !username ||
    typeof password !== "string" ||
    !password ||
    password.length > 256 ||
    typeof profileImage !== "string"
  ) {
    throw new Error("Complete all required fields.");
  }

  const data = readData();
  const duplicate = data.user.some(
    (user) =>
      user.username?.toLowerCase() === username.toLowerCase() ||
      user.email?.toLowerCase() === email.toLowerCase(),
  );
  if (duplicate) throw new Error("Username or email already exists.");

  const created = {
    id: nextNumericId(data.user),
    fullname,
    email,
    username,
    role: "user",
    password,
  };
  data.user.push(created);
  data.profiles.push({
    id: crypto.randomUUID(),
    userId: created.id,
    fullname,
    username,
    profileImage,
    bio: "",
    followers: 0,
    following: 0,
  });
  writeData(data);
  return publicUser(created);
}

function renameUserAndPosts({ currentUsername, newUsername, profileImage }) {
  const data = readData();
  const account = data.user.find((user) => user.username === currentUsername);
  if (account) account.username = newUsername;
  data.posts.forEach((post) => {
    if (post.username === currentUsername) {
      post.username = newUsername;
      post.profileImage = profileImage;
    }
  });
  writeData(data);
  return { username: newUsername };
}

function deleteUserAndRelatedData(id) {
  const data = readData();
  const index = data.user.findIndex((user) => String(user.id) === String(id));
  if (index === -1) throw new Error("The requested user was not found.");
  const [user] = data.user.splice(index, 1);
  const username = user.username;

  data.posts = data.posts
    .filter((post) => post.username !== username)
    .map((post) => {
      if (!Array.isArray(post.likedBy) || !post.likedBy.includes(username))
        return post;
      const likedBy = post.likedBy.filter((name) => name !== username);
      return {
        ...post,
        likedBy,
        likes: Math.max((post.likes ?? post.likedBy.length) - 1, 0),
      };
    });
  data.profiles = data.profiles.filter(
    (profile) => profile.username !== username,
  );
  data.suggestion = data.suggestion.filter(
    (item) => item.username !== username,
  );
  data.follows = data.follows.filter(
    (follow) => follow.follower !== username && follow.following !== username,
  );
  data.story = data.story.filter((story) => story.username !== username);

  data.chatMessages = data.chatMessages.filter(
    (message) => message.sender !== username && message.recipient !== username,
  );
  writeData(data);
}

function getChatMessages() {
  return readData().chatMessages;
}

function saveChatMessages(messages) {
  const data = readData();
  data.chatMessages = messages;
  writeData(data);
}

export {
  createItem,
  createPost,
  deleteItem,
  deleteUserAndRelatedData,
  getChatMessages,
  getCollection,
  login,
  publicUser,
  renameUserAndPosts,
  signup,
  saveChatMessages,
  updateItem,
};
