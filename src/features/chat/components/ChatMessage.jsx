function ChatMessage({
  message,
  isOwnMessage,
  reply,
  isOpen,
  onToggle,
  onReply,
  onEdit,
  onUnsend,
}) {
  return (
    <div
      className={`chat-message-wrap${isOwnMessage ? " chat-message-wrap--own" : ""}`}
    >
      <article
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label={`Message from ${message.sender}: ${message.text}`}
        className={`chat-message${isOwnMessage ? " chat-message--own" : ""}`}
        onClick={onToggle}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onToggle();
          }
        }}
        role="button"
        tabIndex={0}
      >
        {message.replyToId && (
          <div className="chat-message__reply">
            <span>{reply?.sender ?? "Message"}</span>
            <p>{reply?.text ?? "Original message unavailable"}</p>
          </div>
        )}
        <p>{message.text}</p>
        <div className="chat-message__details">
          {message.editedAt && <span>Edited</span>}
          <time dateTime={message.createdAt}>
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            })}
          </time>
        </div>
      </article>

      {isOpen && (
        <div
          aria-label="Message actions"
          className="chat-message-actions"
          role="group"
        >
          <button onClick={onReply} type="button">Reply</button>
          {isOwnMessage && (
            <>
              <button onClick={onEdit} type="button">Edit</button>
              <button onClick={onUnsend} type="button">Unsend</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default ChatMessage;
