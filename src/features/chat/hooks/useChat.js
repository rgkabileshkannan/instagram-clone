import { useEffect, useMemo, useRef, useState } from "react";
import useLocalChat from "./useLocalChat.js";
import { useGetProfilesQuery } from "../../api/apiSlice.js";

function useChat(username, requestedContact) {
  const [selectedContactState, setSelectedContactState] = useState("");
  const [draft, setDraft] = useState("");
  const [replyToId, setReplyToId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);
  const latestMessageRef = useRef(null);
  const messageInputRef = useRef(null);
  const profilesQuery = useGetProfilesQuery(undefined, { skip: !username });
  const contacts = useMemo(
    () =>
      (profilesQuery.data ?? []).filter(
        (profile) => profile.username && profile.username !== username,
      ),
    [profilesQuery.data, username],
  );
  const selectedContact = contacts.some(
    (person) => person.username === requestedContact,
  )
    ? requestedContact
    : contacts.some((person) => person.username === selectedContactState)
      ? selectedContactState
      : "";
  const { messages, connection, error, sendAction } = useLocalChat(
    username,
    setOpenMenuId,
  );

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
    setSelectedContactState(contact);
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
    error: profilesQuery.error?.data?.error || error,
    loadingContacts: profilesQuery.isLoading,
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
