"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function BackButton() {
  const router = useRouter();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => router.back()}
      className="size-10 rounded-full bg-image-surface text-background backdrop-blur-md hover:bg-image-surface/80"
      aria-label="Voltar"
    >
      <ArrowLeft className="size-5" />
    </Button>
  );
}
