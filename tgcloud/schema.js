import { table, text, integer, index } from "sdk/db";
export const sessions = table(
  "sessions",
  {
    key: text("entry_key").notNull().unique(),
    owner: integer("owner").notNull(),
    revision: integer("revision").notNull(),
    payload: text("payload").notNull(),
  },
  (t) => ({ byUser: index("sessions_owner").on(t.owner, t.key) }),
);
