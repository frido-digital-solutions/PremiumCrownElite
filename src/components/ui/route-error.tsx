"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * The page a customer sees when something in the browser goes wrong.
 *
 * It says plainly what happened, offers a way out, and never leaves the
 * customer staring at a dead page with no explanation.
 */
export function RouteError({
  title = "This page could not be loaded",
  description = "Something went wrong while this page was being prepared. Nothing has been lost — try again, and if it keeps happening our support team can look into it.",
  error,
  reset,
}: {
  title?: string;
  description?: string;
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[page] failed to render:", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-5 py-16">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-700">
          <AlertTriangle className="size-6" aria-hidden />
        </span>

        <h1 className="mt-5 text-[20px] font-semibold tracking-tight text-body">
          {title}
        </h1>
        <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">
          {description}
        </p>

        {error.digest ? (
          <p className="mt-3 text-[11.5px] text-muted tabular">
            Reference {error.digest}
          </p>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Button onClick={reset}>
            <RefreshCw className="size-4" aria-hidden />
            Reload the page
          </Button>
          <Button variant="secondary" onClick={() => window.location.assign("/")}>
            Back to the home page
          </Button>
        </div>
      </div>
    </div>
  );
}
