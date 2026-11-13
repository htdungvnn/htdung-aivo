import Link from "next/link";

import { Logo } from "./logo";
import { Container } from "./section";

const PRODUCT_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#ai-coach", label: "AI Coach" },
  { href: "#progress", label: "Progress" },
] as const;

/**
 * The footer.
 *
 * Every link points at a page or an anchor that exists. There are no
 * placeholder links to pages that were never built.
 */
export function Footer() {
  return (
    <footer className="border-t border-line bg-canvas py-14">
      <Container>
        <div className="flex flex-col gap-10 lg:flex-row lg:justify-between">
          <div className="max-w-[30ch]">
            <Link
              className="flex items-center gap-2.5 text-[1.0625rem] font-extrabold tracking-[-0.02em] text-forest"
              href="/"
            >
              <Logo />
              AIVO
            </Link>
            <p className="mt-4 text-[0.9375rem] leading-[1.7] text-muted">
              Your AI wellness companion.
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-10 sm:gap-16"
          >
            <div>
              <p className="text-[0.6875rem] font-semibold tracking-[0.18em] text-muted uppercase">
                Product
              </p>
              <ul className="mt-4 space-y-3">
                {PRODUCT_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      className="text-[0.9375rem] text-ink transition-colors hover:text-forest"
                      href={link.href}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-[0.6875rem] font-semibold tracking-[0.18em] text-muted uppercase">
                Get started
              </p>
              <ul className="mt-4 space-y-3">
                <li>
                  <Link
                    className="text-[0.9375rem] font-medium text-forest transition-colors hover:opacity-70"
                    href="/login"
                  >
                    Start free
                  </Link>
                </li>
                <li>
                  <Link
                    className="text-[0.9375rem] text-ink transition-colors hover:text-forest"
                    href="/login"
                  >
                    Sign in
                  </Link>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.8125rem] text-muted">
            &copy; {new Date().getFullYear()} AIVO
          </p>
          <p className="text-[0.8125rem] text-muted">Made in Vietnam</p>
        </div>
      </Container>
    </footer>
  );
}
