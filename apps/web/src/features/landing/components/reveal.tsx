"use client";

import { useEffect, useRef, useState, type ElementType } from "react";

/**
 * Reveals a block of content the first time it enters the viewport.
 *
 * The reveal is a plain CSS transition driven by a data attribute, so the
 * content stays in the document for crawlers and screen readers. The
 * "hidden" state only exists when the browser reports that motion is
 * welcome, so a visitor without JavaScript still sees the full page.
 *
 * The element type can be changed so the wrapper keeps the semantics of its
 * parent — a step in a list stays a list item.
 */
export function Reveal({
  as: Tag = "div",
  children,
  className,
  delay = 0,
}: {
  as?: ElementType;
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = ref.current;
    if (!target) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    if (prefersReducedMotion.matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      className={`aivo-reveal ${className ?? ""}`}
      data-visible={visible}
      ref={ref as never}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  );
}
