"use client";

import { SessionDetailScreen } from "@/src/features/coach/session-detail-screen";

/**
 * The detail of one workout session.
 */
export default function CoachSessionDetailPage({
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
