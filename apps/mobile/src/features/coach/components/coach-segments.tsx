import { usePathname, useRouter } from "expo-router";

import { PageTabsHeader } from "@/components/page-tabs-header";
import { useLocale } from "@/features/settings/locale-provider";

/**
 * The two views of the AI assistant, fixed at the top of both.
 *
 * The chat answers "what should I do", and the analysis shows what the
 * answer is based on. Each view has its own route, so a link can open the
 * analysis directly; switching replaces one by the other instead of
 * stacking them, and the header sits at the same place on both.
 */
export function CoachSegments() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLocale();

  return (
    <PageTabsHeader
      onChange={(id) => router.replace(id === "analysis" ? "/coach/analysis" : "/coach")}
      tabs={[
        { id: "chat", label: t("coach.segment.chat") },
        { id: "analysis", label: t("analysis.title") },
      ]}
      testID="coach-segment"
      value={pathname.startsWith("/coach/analysis") ? "analysis" : "chat"}
    />
  );
}
