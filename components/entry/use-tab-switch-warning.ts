"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { getSocket } from "@/lib/socket";

// Warns a team that left the quiz page and reports it to the quizmaster
export function useTabSwitchWarning(
  teamId: number,
  teamName: string,
  enabled: boolean
) {
  useEffect(() => {
    if (!enabled) return;

    let hasLeft = false;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        hasLeft = true;
        getSocket().emit("tab-switched", { teamId, teamName });
      } else if (hasLeft) {
        hasLeft = false;
        toast.warning("You left the quiz page", {
          description: "This has been reported to the quizmaster.",
          duration: 8000,
        });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [teamId, teamName, enabled]);
}
