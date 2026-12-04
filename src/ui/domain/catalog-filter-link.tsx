"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

/** Filter links keep URL sharing; double-click always clears that one filter. */
export function CatalogFilterLink({
  href,
  clearHref,
  pressed,
  className,
  children,
}: {
  href: string;
  clearHref: string;
  pressed: boolean;
  className: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (clickTimer.current) clearTimeout(clickTimer.current);
  }, []);

  return (
    <Link
      href={href}
      aria-pressed={pressed}
      className={className}
      onClick={(event) => {
        event.preventDefault();
        if (clickTimer.current) {
          clearTimeout(clickTimer.current);
          clickTimer.current = null;
        }

        if (event.detail >= 2 && pressed) {
          router.replace(clearHref);
          return;
        }

        if (event.detail === 0) {
          router.push(href);
          return;
        }

        clickTimer.current = setTimeout(() => {
          clickTimer.current = null;
          router.push(href);
        }, 280);
      }}
    >
      {children}
    </Link>
  );
}
