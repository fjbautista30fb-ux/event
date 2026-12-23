"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket } from "@/lib/socket";

interface FacilitatorAKOListenerProps {
  children: React.ReactNode;
}

export function FacilitatorAKOListener({
  children,
}: FacilitatorAKOListenerProps) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const socket = getSocket();

    const handleScoreSubmitted = () => {
      console.log(
        "Score submitted, refetching facilitator-ako scoring query..."
      );
      queryClient.invalidateQueries({
        queryKey: ["facilitator-ako-scoring"],
      });
      // Force immediate refetch
      queryClient.refetchQueries({
        queryKey: ["facilitator-ako-scoring"],
      });
    };

    // Wait for socket to be connected before setting up listeners
    const setupListeners = () => {
      console.log(
        "FacilitatorAKO: Setting up listeners, socket connected:",
        socket.connected
      );

      // Remove any existing listeners to prevent duplicates
      socket.off("score-submitted", handleScoreSubmitted);

      // Listen for score submissions
      socket.on("score-submitted", handleScoreSubmitted);
    };

    // If already connected, set up listeners immediately
    if (socket.connected) {
      setupListeners();
    } else {
      // Otherwise wait for connection
      console.log("FacilitatorAKO: Socket not connected, waiting...");
      socket.once("connect", setupListeners);

      // Also try to connect if disconnected
      if (socket.disconnected) {
        socket.connect();
      }
    }

    // Handle reconnection
    const handleReconnect = () => {
      console.log(
        "FacilitatorAKO: Socket reconnected, setting up listeners..."
      );
      setupListeners();
    };

    socket.on("reconnect", handleReconnect);

    return () => {
      socket.off("score-submitted", handleScoreSubmitted);
      socket.off("connect", setupListeners);
      socket.off("reconnect", handleReconnect);
    };
  }, [queryClient]);

  return <>{children}</>;
}
