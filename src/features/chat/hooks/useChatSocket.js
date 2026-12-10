import { useEffect, useRef, useState } from "react";
import createChatSocket from "../services/chatSocket.js";

function useChatSocket(username, closeDeletedMenu) {
  const [messages, setMessages] = useState([]);
  const [connection, setConnection] = useState("connecting");
  const [error, setError] = useState("");
  const socketRef = useRef(null);

  useEffect(() => {
    if (!username) return undefined;

    const socket = createChatSocket(username);
    socketRef.current = socket;
    socket.onopen = () => setConnection("connected");
    socket.onerror = () =>
      setError("Unable to connect to chat. Check that the server is running.");
    socket.onclose = (event) => {
      setConnection("disconnected");
      if (event.reason) setError(event.reason);
    };
    socket.onmessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        setError("Received an invalid response from the chat server.");
        return;
      }

      if (data.type === "history" && Array.isArray(data.messages)) {
        setMessages(data.messages);
      } else if (data.type === "message" && data.message?.id) {
        setMessages((current) =>
          current.some((message) => message.id === data.message.id)
            ? current
            : [...current, data.message],
        );
      } else if (data.type === "messageUpdated" && data.message?.id) {
        setMessages((current) =>
          current.map((message) =>
            message.id === data.message.id ? data.message : message,
          ),
        );
      } else if (data.type === "messageDeleted" && data.messageId) {
        setMessages((current) =>
          current.filter((message) => message.id !== data.messageId),
        );
        closeDeletedMenu((current) =>
          current === data.messageId ? null : current,
        );
      } else if (data.type === "error") {
        setError(data.message || "Unable to send this message.");
      }
    };

    return () => {
      socketRef.current = null;
      socket.close();
    };
  }, [closeDeletedMenu, username]);

  function sendAction(action) {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      setError("Chat is disconnected. Reconnect before sending.");
      return false;
    }

    socket.send(JSON.stringify(action));
    setError("");
    return true;
  }

  return { messages, connection, error, setError, sendAction };
}

export default useChatSocket;
