import { Link } from "react-router-dom";
import profilePath from "../../profile/profilePath.js";

function ChatContactList({
  contacts,
  currentUser,
  selectedContact,
  loading,
  onSelect,
}) {
  if (loading) {
    return <p className="chat-message--status">Loading people...</p>;
  }

  if (!contacts.length) {
    return <p className="chat-message--status">No other users found.</p>;
  }

  return contacts.map((contact) => (
    <div
      className={`chat-contact${selectedContact === contact.username ? " chat-contact--active" : ""}`}
      key={contact.id ?? contact.username}
      onClick={(event) => {
        if (!event.target.closest("a")) onSelect(contact.username);
      }}
    >
      <div className="chat-contact__profile">
        <button
          aria-label={`Open chat with ${contact.username}`}
          className="chat-contact__avatar-button button-icon"
          type="button"
        >
          {contact.profileImage ? (
            <img
              className="chat-contact__avatar"
              src={contact.profileImage}
              alt=""
            />
          ) : (
            <span className="chat-contact__avatar chat-contact__avatar--fallback">
              {contact.username.charAt(0).toUpperCase()}
            </span>
          )}
        </button>
        <Link
          className="chat-contact__name"
          to={profilePath(contact.username, currentUser)}
        >
          {contact.username}
        </Link>
      </div>
    </div>
  ));
}

export default ChatContactList;
