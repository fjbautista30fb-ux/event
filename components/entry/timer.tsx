"use client";

import { useState, useEffect, useRef } from "react";
import { getSocket } from "@/lib/socket";
import { useTimer } from "@/lib/timer-context";
import { Score } from "./score";

interface TimerProps {
  teamId: number;
}

export function Timer({ teamId }: TimerProps) {
  const [seconds, setSeconds] = useState<number | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const { setIsTimerDone } = useTimer();

  // Separate effect to sync timer done state with seconds
  useEffect(() => {
    if (seconds === 0) {
      setIsTimerDone(true);
    } else if (seconds !== null && seconds > 0) {
      setIsTimerDone(false);
    }
  }, [seconds, setIsTimerDone]);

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

  return (
    <div className="border-b bg-background/50">
      <div className="container mx-auto px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <Score teamId={teamId} />
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-1">Time Remaining</p>
            <p className="text-2xl font-mono font-semibold">
              {seconds !== null ? seconds : "0"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
