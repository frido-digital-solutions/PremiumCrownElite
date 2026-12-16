"use client";

import { RouteError } from "@/components/ui/route-error";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      title="This part of your account could not be loaded"
      description="Something went wrong while this page was being prepared. Your balance and your records are untouched — try again, and our support team can pick it up if it keeps happening."
      error={error}
      reset={reset}
    />
  );
}
