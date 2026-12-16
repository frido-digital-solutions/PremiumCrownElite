"use client";

import { RouteError } from "@/components/ui/route-error";

export default function AdminConsoleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      title="This console page could not be loaded"
      description="Something went wrong while this page was being prepared. Nothing has been changed — try again, and if it keeps happening the platform log will show the reason."
      error={error}
      reset={reset}
    />
  );
}
