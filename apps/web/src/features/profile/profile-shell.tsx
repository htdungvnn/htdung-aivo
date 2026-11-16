import type { ReactNode } from "react";

/**
 * The shell of a profile sub-page.
 *
 * Every sub-page of the profile answers the same question in the same way:
 * a title, a sentence that says what the page is for, and then the panels.
 * The shell owns that rhythm, so a sub-page never re-invents the header.
 */
export function ProfileScreenShell({
  description,
  title,
  children,
}: {
  description: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.035em] text-ink">
          {title}
        </h1>
        <p className="text-[1.0625rem] text-muted">{description}</p>
      </header>

      {children}
    </div>
  );
}
