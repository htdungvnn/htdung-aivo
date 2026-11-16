import { SessionDetailScreen } from "@/features/coach/screens/session-detail-screen";

/**
 * The detail of one workout session.
 */
export default function CoachSessionDetailRoute({
  params,
}: {
  params: Record<string, string | string[]>;
}) {
  const sessionId = params.sessionId;
  const id = Array.isArray(sessionId) ? sessionId[0] : sessionId;

  if (!id) {
    return null;
  }

  return <SessionDetailScreen sessionId={id} />;
}
