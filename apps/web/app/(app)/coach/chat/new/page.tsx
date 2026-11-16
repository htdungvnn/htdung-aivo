import { CoachNewConversationScreen } from "@/src/features/coach/chat-screen";

/**
 * A new conversation with the coach.
 *
 * The route opens the conversation that does not exist yet: the server
 * creates it with the first question.
 */
export default function CoachNewConversationPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const question = searchParams["question"];
  const initialQuestion = typeof question === "string" ? question : undefined;

  return <CoachNewConversationScreen initialQuestion={initialQuestion} />;
}
