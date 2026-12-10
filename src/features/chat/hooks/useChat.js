import { useEffect, useMemo, useRef, useState } from "react";
import useChatSocket from "./useChatSocket.js";
import { API_BASE_URL } from "../../../shared/config/appConfig.js";

function useChat(username, requestedContact) {
  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState("");
  const [draft, setDraft] = useState("");
  const [replyToId, setReplyToId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const latestMessageRef = useRef(null);
  const messageInputRef = useRef(null);
  const { messages, connection, error, setError, sendAction } = useChatSocket(
    username,
    setOpenMenuId,
  );

  useEffect(() => {
    const controller = new AbortController();

    async function loadContacts() {
      try {
        const response = await fetch(`${API_BASE_URL}profiles`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Unable to load profiles (${response.status}).`);
        }

        const profiles = await response.json();
        if (!Array.isArray(profiles)) {
          throw new Error("The profiles response was invalid.");
        }

        const people = profiles.filter(
          (profile) => profile.username && profile.username !== username,
        );
        setContacts(people);
        setSelectedContact((current) => {
          if (people.some((person) => person.username === requestedContact)) {
            return requestedContact;
          }
          return people.some((person) => person.username === current)
            ? current
            : "";
        });
      } catch (loadError) {
        if (loadError.name !== "AbortError") {
          setError(loadError.message || "Unable to load people to chat with.");
        }
      } finally {
        if (!controller.signal.aborted) setLoadingContacts(false);
      }
    }

    if (username) loadContacts();
    return () => controller.abort();
  }, [requestedContact, setError, username]);

  const conversation = useMemo(
    () =>
      messages
        .filter(
          (message) =>
            (message.sender === username &&
              message.recipient === selectedContact) ||
            (message.sender === selectedContact &&
              message.recipient === username),
        )
        .sort(
          (first, second) =>
            Date.parse(first.createdAt) - Date.parse(second.createdAt),
        ),
    [messages, selectedContact, username],
  );
  const replyToMessage = conversation.find((message) => message.id === replyToId);

  useEffect(() => {
    latestMessageRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation]);

  function clearComposer() {
    setDraft("");
    setReplyToId(null);
    setEditingId(null);
  }

  function selectContact(contact) {
    setSelectedContact(contact);
    setOpenMenuId(null);
    clearComposer();
  }

  function toggleMessageMenu(messageId) {
    setOpenMenuId((current) => (current === messageId ? null : messageId));
  }

  function startReply(message) {
    setReplyToId(message.id);
    setEditingId(null);
    setDraft("");
    setOpenMenuId(null);
    messageInputRef.current?.focus();
  }

  function startEdit(message) {
    setEditingId(message.id);
    setReplyToId(null);
    setDraft(message.text);
    setOpenMenuId(null);
    messageInputRef.current?.focus();
  }

  function unsendMessage(message) {
    if (sendAction({ type: "unsend", messageId: message.id })) {
      setOpenMenuId(null);
    }
  }

  function sendMessage(event) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !selectedContact) return;

    const action = editingId
      ? { type: "edit", messageId: editingId, text }
      : {
          type: "message",
          recipient: selectedContact,
          text,
          ...(replyToId && { replyToId }),
        };

    if (sendAction(action)) clearComposer();
  }

  return {
    contacts,
    selectedContact,
    conversation,
    draft,
    setDraft,
    replyToId,
    editingId,
    openMenuId,
    connection,
    error,
    loadingContacts,
    replyToMessage,
    latestMessageRef,
    messageInputRef,
    selectContact,
    clearComposer,
    sendMessage,
    toggleMessageMenu,
    startReply,
    startEdit,
    unsendMessage,
  };
}

export default useChat;
