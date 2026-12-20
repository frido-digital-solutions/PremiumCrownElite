"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, X } from "lucide-react";

export interface Announcement {
  title: string;
  body?: string | null;
  link?: string | null;
}

/**
 * The site-wide announcement bar.
 *
 * Administrators publish these from the console; when none is running, the
 * platform keeps a standing notice about how deposits are verified, which is
 * true of the product rather than a marketing claim.
 */
export function AnnouncementBar({ announcement }: { announcement?: Announcement | null }) {
  const [dismissed, setDismissed] = useState(false);

  if (!announcement || dismissed) return null;

  const message = announcement.body?.trim()
    ? `${announcement.title} ${announcement.body}`.trim()
    : announcement.title;

  return (
    <div className="relative z-50 bg-[#0b1220] text-white">
      <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-5 py-3 sm:px-6 lg:px-8">
        <p className="flex-1 text-[12.5px] leading-snug text-slate-300">
          <span className="mr-2 inline-block size-1.5 rotate-45 bg-gold align-middle" aria-hidden />
          {message}
          {announcement.link ? (
            <Link
              href={announcement.link}
              className="ml-2 inline-flex items-center gap-1 font-medium text-gold-soft underline-offset-4 hover:underline"
            >
              {announcement.link === "/join" || announcement.link === "/register"
                ? "Join with a referral code"
                : "Learn more"}
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          ) : null}
        </p>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
