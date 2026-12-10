import { getChatSocketUrl } from "../../../shared/config/appConfig.js";

function createChatSocket(username) {
  return new WebSocket(getChatSocketUrl(username));
}

export default createChatSocket;
