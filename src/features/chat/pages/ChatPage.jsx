import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import ChatContactList from "../components/ChatContactList.jsx";
import Conversation from "../components/Conversation.jsx";
import useChat from "../hooks/useChat.js";

function ChatPage() {
  const username = useSelector((state) => state.auth.user);
  const [searchParams] = useSearchParams();
  const chat = useChat(username, searchParams.get("with") ?? "");

  const connectionText = {
    connected: "Connected",
    connecting: "Connecting...",
    disconnected: "Disconnected",
  }[chat.connection];

  return (
    <section className="chat-page" aria-labelledby="chat-title">
      <header className="chat-page__header">
        <h1 id="chat-title">Messages</h1>
        <span
          className={`chat-connection chat-connection--${chat.connection}`}
          role="status"
        >
          {connectionText}
        </span>
      </header>

      <div className="chat-page__layout">
        <aside className="chat-contacts" aria-label="People">
          <h2>People</h2>
          <ChatContactList
            contacts={chat.contacts}
            currentUser={username}
            selectedContact={chat.selectedContact}
            loading={chat.loadingContacts}
            onSelect={chat.selectContact}
          />
        </aside>

        <Conversation
          username={username}
          contact={chat.selectedContact}
          messages={chat.conversation}
          draft={chat.draft}
          setDraft={chat.setDraft}
          replyToId={chat.replyToId}
          editingId={chat.editingId}
          openMenuId={chat.openMenuId}
          connection={chat.connection}
          replyToMessage={chat.replyToMessage}
          latestMessageRef={chat.latestMessageRef}
          messageInputRef={chat.messageInputRef}
          onSubmit={chat.sendMessage}
          onCancel={chat.clearComposer}
          onToggleMenu={chat.toggleMessageMenu}
          onReply={chat.startReply}
          onEdit={chat.startEdit}
          onUnsend={chat.unsendMessage}
        />
      </div>

      {chat.error && (
        <p className="chat-error" role="alert">
          {chat.error}
        </p>
      )}
    </section>
  );
}

export default ChatPage;
