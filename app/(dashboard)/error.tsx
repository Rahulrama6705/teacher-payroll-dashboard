"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/state";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center gap-4">
      <ErrorState title="Something went wrong" description={error.message} />
      <Button variant="secondary" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
