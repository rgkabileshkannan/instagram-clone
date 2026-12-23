import { MAX_CHAT_MESSAGE_LENGTH } from "../../../shared/config/appConfig.js";

function MessageComposer({
  draft,
  setDraft,
  onSubmit,
  connection,
  editingId,
  replyToId,
  replyToMessage,
  onCancel,
  inputRef,
}) {
  return (
    <form className="chat-composer" onSubmit={onSubmit}>
      {(replyToId || editingId) && (
        <div className="chat-composer__context">
          <span>
            {editingId
              ? "Edit message"
              : `Replying to ${replyToMessage?.sender ?? "message"}${
                  replyToMessage
                    ? `: ${replyToMessage.text}`
                    : " (original message unavailable)"
                }`}
          </span>
          <button className="btn btn-secondary" onClick={onCancel} type="button">
            Cancel
          </button>
        </div>
      )}
      <input
        aria-label="Write a message"
        autoComplete="off"
        maxLength={MAX_CHAT_MESSAGE_LENGTH}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={editingId ? "Edit message..." : "Message..."}
        ref={inputRef}
        value={draft}
      />
      <button
        className="btn btn-primary"
        disabled={!draft.trim() || connection !== "connected"}
        type="submit"
      >
        {editingId ? "Save" : "Send"}
      </button>
    </form>
  );
}

export default MessageComposer;
