"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket } from "@/lib/socket";
import type { Socket } from "socket.io-client";

interface JudgeScoringListenerProps {
  children: React.ReactNode;
  accessCode: string;
}

export function JudgeScoringListener({
  children,
  accessCode,
}: JudgeScoringListenerProps) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = getSocket();

    const handleRubricChanged = () => {
      console.log("Rubric changed, refetching judge scoring query...");
      queryClient.invalidateQueries({
        queryKey: ["judge-scoring", accessCode],
      });
      // Force immediate refetch
      queryClient.refetchQueries({
        queryKey: ["judge-scoring", accessCode],
      });
    };

    const handleCriteriaChanged = () => {
      console.log("Criteria changed, refetching judge scoring query...");
      queryClient.invalidateQueries({
        queryKey: ["judge-scoring", accessCode],
      });
      // Force immediate refetch
      queryClient.refetchQueries({
        queryKey: ["judge-scoring", accessCode],
      });
    };

    const handleParticipantChanged = () => {
      console.log("Participant changed, refetching judge scoring query...");
      queryClient.invalidateQueries({
        queryKey: ["judge-scoring", accessCode],
      });
      // Force immediate refetch
      queryClient.refetchQueries({
        queryKey: ["judge-scoring", accessCode],
      });
    };

    // Wait for socket to be connected before setting up listeners
    const setupListeners = () => {
      console.log(
        "JudgeScoring: Setting up listeners, socket connected:",
        socket.connected
      );

      // Remove any existing listeners to prevent duplicates
      socket.off("rubric-changed", handleRubricChanged);
      socket.off("criteria-changed", handleCriteriaChanged);
      socket.off("participant-changed", handleParticipantChanged);

      // Listen for rubric, criteria, and participant changes
      socket.on("rubric-changed", handleRubricChanged);
      socket.on("criteria-changed", handleCriteriaChanged);
      socket.on("participant-changed", handleParticipantChanged);
    };

    // If already connected, set up listeners immediately
    if (socket.connected) {
      setupListeners();
    } else {
      // Otherwise wait for connection
      console.log("JudgeScoring: Socket not connected, waiting...");
      socket.once("connect", setupListeners);

      // Also try to connect if disconnected
      if (socket.disconnected) {
        socket.connect();
      }
    }

    // Handle reconnection
    const handleReconnect = () => {
      console.log("JudgeScoring: Socket reconnected, setting up listeners...");
      setupListeners();
    };

    socket.on("reconnect", handleReconnect);

    return () => {
      socket.off("rubric-changed", handleRubricChanged);
      socket.off("criteria-changed", handleCriteriaChanged);
      socket.off("participant-changed", handleParticipantChanged);
      socket.off("connect", setupListeners);
      socket.off("reconnect", handleReconnect);
    };
  }, [queryClient, accessCode]);

  return <>{children}</>;
}
