"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { buttonStyles } from "./buttonStyles";

export interface Back {
  href: string;
  label: string;
  /** En las vistas de cerca, Escape también vuelve. */
  onEscape?: true;
}

export function BackLink({ href, label, onEscape }: Back) {
  const router = useRouter();
  useEffect(() => {
    if (!onEscape) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") router.push(href);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [router, href, onEscape]);
  return (
    <Link href={href} className={`${buttonStyles("quiet")} -ml-3`}>
      {label}
    </Link>
  );
}
