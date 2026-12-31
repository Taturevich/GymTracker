import { api } from "sdk";
export default async function (message) {
  if (message.chat.type === "private" && message.text === "/start")
    await api.sendMessage({
      chat_id: message.chat.id,
      text: "Open GymTracker from the menu to log sets and see your progress.",
    });
}
