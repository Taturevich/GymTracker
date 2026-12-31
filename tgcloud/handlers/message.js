import { api } from "sdk";
export default async function (message) {
  if (
    message.chat.type !== "private" ||
    !/^\/start(?:@\w+)?(?: |$)/.test(message.text ?? "")
  )
    return;
  const bot = await api.getMe();
  await api.sendMessage({
    chat_id: message.chat.id,
    text: "Log sets and check your progress.",
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: "Open GymTracker",
            url: "https://t.me/" + bot.username + "?startapp",
          },
        ],
      ],
    },
  });
}
