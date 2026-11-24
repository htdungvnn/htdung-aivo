"use client";

import Link from "next/link";

import type { CoachChatSampleSubject } from "@aivo/coach-content";
import { COACH_CHAT_SAMPLES } from "@aivo/coach-content";

import { useLocale } from "@/src/features/settings/locale-provider";

import {
  Beef,
  CalendarCheck,
  Dumbbell,
  Moon,
  Scale,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

/**
 * The icon of every subject of a sample message.
 *
 * The samples live in the shared package, so the Web app and the Mobile app
 * offer the same questions. The icon is not shared: the name of an icon
 * belongs to the icon set of the client, so the Web app maps the subject of
 * the sample onto the icon of its own set.
 */
const SAMPLE_ICONS: Record<CoachChatSampleSubject, LucideIcon> = {
  plan: CalendarCheck,
  meal: UtensilsCrossed,
  protein: Beef,
  workout: Dumbbell,
  weight: Scale,
  recovery: Moon,
};

/**
 * The starter questions of the coach.
 *
 * The list of the samples lives in the shared package, so the Web app and
 * the Mobile app offer the same questions. A user who learned a question on
 * one platform finds it on the other.
 *
 * Every chip opens the conversation with the question already written, so
 * the user only has to press send.
 */
export function CoachSampleChips({
  onSelect,
}: {
  /**
   * The action of a chip.
   *
   * The screen of a new conversation sends the question itself, so it passes
   * a handler. The screen of a conversation links to a new one, so it lets
   * the chip render a link.
   */
  onSelect?: (question: string) => void;
}) {
  const { t } = useLocale();

  return (
    <div
      className="flex flex-wrap gap-2"
      data-testid="coach-chat-samples"
    >
      {COACH_CHAT_SAMPLES.map((sample) => {
        const question = t(sample.key);
        const Icon = SAMPLE_ICONS[sample.subject];

        const shared = {
          className:
            "inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-brand/40 hover:bg-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
          "data-subject": sample.subject,
          "data-testid": `coach-chat-sample-${sample.subject}`,
        };

        if (onSelect) {
          return (
            <button
              key={sample.key}
              onClick={() => onSelect(question)}
              {...shared}
              type="button"
            >
              <Icon aria-hidden className="text-brand" size={16} />
              {question}
            </button>
          );
        }

        return (
          <Link
            key={sample.key}
            href={`/coach/chat/new?question=${encodeURIComponent(question)}`}
            {...shared}
          >
            <Icon aria-hidden className="text-brand" size={16} />
            {question}
          </Link>
        );
      })}
    </div>
  );
}
