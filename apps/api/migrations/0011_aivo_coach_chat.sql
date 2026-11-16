-- AIVO coach chat schema.
--
-- The chat is a conversation between the user and the coach. The questions of
-- the user are sensitive: they describe a body, a diet and a worry. They
-- stay in the conversation of their owner and never leave the API.
--
-- The coach never invents a number: the answer carries the numbers the
-- deterministic engine calculated, and the model only writes the sentence
-- around them. The context of an answer is therefore not stored here: it is
-- rebuilt from the owning domains on every request.

-- A conversation with the coach.
--
-- The conversation belongs to one user: the unique index on
-- `(user_id, id)` is what makes a conversation of another user unreachable.
CREATE TABLE IF NOT EXISTS "coach_conversation" (
  "id" text not null primary key,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  -- The title of the conversation, when the user gave one.
  "title" text,
  -- The locale the conversation is written in.
  "locale" text not null default 'vi',
  "created_at" date not null,
  "updated_at" date not null
);

CREATE UNIQUE INDEX IF NOT EXISTS "coach_conversation_user_id_unique"
  ON "coach_conversation" ("user_id", "id");

-- The conversations of a user, most recent first.
CREATE INDEX IF NOT EXISTS "coach_conversation_user_idx"
  ON "coach_conversation" ("user_id", "updated_at" DESC);

-- The messages of a conversation.
--
-- The role is a fact about the conversation: `user` wrote it, or `coach`
-- answered. The coach never claims to be the user.
CREATE TABLE IF NOT EXISTS "coach_chat_message" (
  "id" text not null primary key,
  "conversation_id" text not null references "coach_conversation" ("id") on delete cascade,
  "user_id" text not null references "auth_user" ("id") on delete cascade,
  "role" text not null,
  "content" text not null,
  "created_at" date not null
);

-- The messages of a conversation, oldest first.
CREATE INDEX IF NOT EXISTS "coach_chat_message_conversation_idx"
  ON "coach_chat_message" ("conversation_id", "created_at");
