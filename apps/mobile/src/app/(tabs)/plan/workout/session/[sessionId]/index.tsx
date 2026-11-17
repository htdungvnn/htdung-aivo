import { useLocalSearchParams } from "expo-router";

import { SessionDetailScreen } from "@/features/coach/screens/session-detail-screen";

/**
 * The detail of one workout session.
 */
export default function CoachSessionDetailRoute() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();

  if (typeof sessionId !== "string" || sessionId.length === 0) {
    return null;
  }

  return <SessionDetailScreen sessionId={sessionId} />;
}
