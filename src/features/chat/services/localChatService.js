import {
  getChatMessages,
  getCollection,
  saveChatMessages,
} from "../../../shared/services/localDataStore.js";

const listeners = new Set();
let channel;

function refreshListeners() {
  const messages = getChatMessages();
  listeners.forEach((listener) => listener(messages));
}

function getChannel() {
  if (!channel && typeof BroadcastChannel !== "undefined") {
    channel = new BroadcastChannel("insta-demo-chat");
    channel.addEventListener("message", refreshListeners);
  }
  return channel;
}

function subscribeToChat(listener) {
  listeners.add(listener);
  const broadcastChannel = getChannel();
  const onStorage = (event) => {
    if (event.key === "insta-demo-data-v1") refreshListeners();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    if (listeners.size === 0 && broadcastChannel) {
      broadcastChannel.close();
      channel = undefined;
    }
  };
}

function sendChatAction(username, action) {
  const data = getCollection("user");
  if (!data.some((account) => account.username === username && account.role === "user")) {
    throw new Error("Sign in with a valid user account.");
  }

  const messages = getChatMessages();
  const now = new Date().toISOString();
  if (action.type === "message") {
    const text = typeof action.text === "string" ? action.text.trim() : "";
    const isRecipient = data.some(
      (account) => account.username === action.recipient && account.role === "user",
    );
    if (!isRecipient || action.recipient === username || !text || text.length > 2000) {
      throw new Error("Unable to send this message.");
    }
    if (action.replyToId) {
      const replyTo = messages.find((message) => message.id === action.replyToId);
      if (
        !replyTo ||
        ![replyTo.sender, replyTo.recipient].includes(username) ||
        ![replyTo.sender, replyTo.recipient].includes(action.recipient)
      ) {
        throw new Error("The message you are replying to is unavailable.");
      }
    }
    messages.push({
      id: crypto.randomUUID(),
      sender: username,
      recipient: action.recipient,
      text,
      createdAt: now,
      ...(action.replyToId ? { replyToId: action.replyToId } : {}),
    });
  } else if (action.type === "edit" || action.type === "unsend") {
    const message = messages.find((item) => item.id === action.messageId);
    if (!message || message.sender !== username) {
      throw new Error(`Only your own messages can be ${action.type === "edit" ? "edited" : "unsent"}.`);
    }
    if (action.type === "edit") {
      const text = typeof action.text === "string" ? action.text.trim() : "";
      if (!text || text.length > 2000) throw new Error("Enter a valid message.");
      message.text = text;
      message.editedAt = now;
    } else {
      messages.splice(messages.indexOf(message), 1);
    }
  } else {
    throw new Error("Unsupported chat action.");
  }

  saveChatMessages(messages);
  refreshListeners();
  getChannel()?.postMessage({ type: "chat-updated" });
  return true;
}

export { getChatMessages, sendChatAction, subscribeToChat };
