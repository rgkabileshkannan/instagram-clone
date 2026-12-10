import { Link } from "react-router-dom";
import ChatMessage from "./ChatMessage.jsx";
import MessageComposer from "./MessageComposer.jsx";
import profilePath from "../../profile/profilePath.js";

function Conversation({
  username,
  contact,
  messages,
  draft,
  setDraft,
  replyToId,
  editingId,
  openMenuId,
  connection,
  replyToMessage,
  latestMessageRef,
  messageInputRef,
  onSubmit,
  onCancel,
  onToggleMenu,
  onReply,
  onEdit,
  onUnsend,
}) {
  if (!contact) {
    return (
      <section className="chat-conversation" aria-label="Conversation">
        <div className="chat-conversation__empty">
          <i className="bi bi-chat-dots" aria-hidden="true"></i>
          <p>Select someone to start chatting.</p>
        </div>
      </section>
    );
  }

  return (
    <section
      className="chat-conversation"
      aria-label={`Conversation with ${contact}`}
    >
      <header className="chat-conversation__header">
        <h2>
          <Link
            className="chat-conversation__profile"
            to={profilePath(contact, username)}
          >
            {contact}
          </Link>
        </h2>
      </header>

      <div className="chat-messages" aria-live="polite">
        {messages.length ? (
          messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              isOwnMessage={message.sender === username}
              reply={messages.find((item) => item.id === message.replyToId)}
              isOpen={openMenuId === message.id}
              onToggle={() => onToggleMenu(message.id)}
              onReply={() => onReply(message)}
              onEdit={() => onEdit(message)}
              onUnsend={() => onUnsend(message)}
            />
          ))
        ) : (
          <div className="chat-conversation__empty">
            <i className="bi bi-chat-dots" aria-hidden="true"></i>
            <p>No messages yet. Say hello!</p>
          </div>
        )}
        <div ref={latestMessageRef} />
      </div>

      <MessageComposer
        draft={draft}
        setDraft={setDraft}
        onSubmit={onSubmit}
        connection={connection}
        editingId={editingId}
        replyToId={replyToId}
        replyToMessage={replyToMessage}
        onCancel={onCancel}
        inputRef={messageInputRef}
      />
    </section>
  );
}

export default Conversation;
