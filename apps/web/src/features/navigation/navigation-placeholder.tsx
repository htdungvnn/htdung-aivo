"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Construction } from "lucide-react";

import {
  DESTINATION_METADATA,
  resolveDestinationOrHome,
} from "@aivo/navigation";

import { useLocale } from "@/src/features/settings/locale-provider";

/**
 * The placeholder of a route that is not implemented yet.
 *
 * A route of the tree always answers with something: a route whose feature is
 * still being built explains what will live there and offers the closest
 * working screen. A link never leads to a blank page.
 */
export function NavigationPlaceholder() {
  const pathname = usePathname();
  const { t } = useLocale();
  const destination = resolveDestinationOrHome(pathname);
  const metadata = DESTINATION_METADATA[destination];

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-5 px-6 text-center">
      <span
        aria-hidden="true"
        className="grid h-14 w-14 place-items-center rounded-[var(--radius-card)] bg-mist text-brand"
      >
        <Construction className="h-6 w-6" strokeWidth={1.8} />
      </span>

      <div className="flex flex-col gap-2">
        {/*
          The placeholder is shown on a page of its own and inside a
          destination that already has a heading. It therefore never opens a
          heading of level one: the shell of the signed-in area already
          carries the single `<h1>` of the screen.
        */}
        <h2 className="text-2xl font-semibold tracking-[-0.02em] text-ink">
          {t("navigation.placeholder.title")}
        </h2>
        <p className="text-[1.0625rem] leading-relaxed text-muted">
          {t("navigation.placeholder.body", {
            destination: t(metadata.labelKey),
          })}
        </p>
      </div>

      <Link
        className="rounded-full bg-brand-surface px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
        href={DESTINATION_METADATA.home.href}
      >
        {t("navigation.placeholder.back")}
      </Link>
    </div>
  );
}