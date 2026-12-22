import { useCallback, useEffect, useState } from "react";
import {
  getChatMessages,
  sendChatAction as sendLocalChatAction,
  subscribeToChat,
} from "../services/localChatService.js";

function getInitialChatState() {
  try {
    return { messages: getChatMessages(), error: "" };
  } catch (error) {
    return {
      messages: [],
      error: error.message || "Unable to load saved chat messages.",
    };
  }
}

function useLocalChat(username, closeDeletedMenu) {
  const [chatState, setChatState] = useState(getInitialChatState);
  const { messages, error } = chatState;
  const connection = username ? "connected" : "disconnected";

  useEffect(() => {
    if (!username) return undefined;

    return subscribeToChat((updatedMessages) => {
      setChatState({ messages: updatedMessages, error: "" });
      closeDeletedMenu((current) =>
        current && !updatedMessages.some((message) => message.id === current)
          ? null
          : current,
      );
    });
  }, [closeDeletedMenu, username]);

  const setError = useCallback((message) => {
    setChatState((current) => ({ ...current, error: message }));
  }, []);

  const sendAction = useCallback(
    (action) => {
      try {
        sendLocalChatAction(username, action);
        setChatState((current) => ({ ...current, error: "" }));
        return true;
      } catch (sendError) {
        setChatState((current) => ({
          ...current,
          error: sendError.message || "Unable to send this message.",
        }));
        return false;
      }
    },
    [username],
  );

  return { messages, connection, error, setError, sendAction };
}

export default useLocalChat;
