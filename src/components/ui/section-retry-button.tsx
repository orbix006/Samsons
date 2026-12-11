"use client";

import { useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export interface SectionRetryButtonProps {
  label?: string;
}

export function SectionRetryButton({
  label = "Try Again",
}: SectionRetryButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      isLoading={isPending}
      leftIcon={<RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />}
      onClick={() => {
        startTransition(() => {
          router.refresh();
        });
      }}
    >
      {label}
    </Button>
  );
}
