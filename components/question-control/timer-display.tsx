"use client";

import { useState, useEffect, useRef } from "react";
import { getSocket } from "@/lib/socket";
import { Badge } from "@/components/ui/badge";

export function TimerDisplay() {
  const [seconds, setSeconds] = useState<number | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const socket = getSocket();

    const handleTimerStarted = (data: {
      questionId: number;
      seconds: number;
    }) => {
      // Clear any existing interval
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }

      // Set the initial timer value
      setSeconds(data.seconds);

      // Start countdown
      intervalRef.current = setInterval(() => {
        setSeconds((prev) => {
          if (prev === null || prev <= 1) {
            if (intervalRef.current) {
              clearInterval(intervalRef.current);
              intervalRef.current = null;
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    };

    socket.on("timer-started", handleTimerStarted);

    return () => {
      socket.off("timer-started", handleTimerStarted);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  if (seconds === null) {
    return null;
  }

  return (
    <Badge variant="outline" className="gap-1.5 font-mono">
      <span className="text-xs text-muted-foreground">Timer:</span>
      <span className="text-sm font-semibold">{seconds}s</span>
    </Badge>
  );
}
