"use client";

import { useEffect, useState, useCallback } from "react";
import { getSocket, disconnectSocket } from "./socket";
import type { Socket } from "socket.io-client";

type ConnectionStatus = "connecting" | "connected" | "disconnected";

interface UseWebSocketOptions {
  onQuestionStatusChange?: (data: { questionId: number; is_active: boolean }) => void;
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");

  useEffect(() => {
    const socketInstance = getSocket();
    setSocket(socketInstance);

    const handleConnect = () => {
      console.log("WebSocket connected");
      setStatus("connected");
    };

    const handleDisconnect = () => {
      console.log("WebSocket disconnected");
      setStatus("disconnected");
    };

    const handleConnectError = (error: Error) => {
      console.error("WebSocket connection error:", error);
      setStatus("disconnected");
    };

    socketInstance.on("connect", handleConnect);
    socketInstance.on("disconnect", handleDisconnect);
    socketInstance.on("connect_error", handleConnectError);

    // Set initial status
    if (socketInstance.connected) {
      setStatus("connected");
    } else {
      setStatus("connecting");
    }

    // Listen for question status changes
    if (options.onQuestionStatusChange) {
      socketInstance.on(
        "question-status-changed",
        options.onQuestionStatusChange
      );
    }

    return () => {
      socketInstance.off("connect", handleConnect);
      socketInstance.off("disconnect", handleDisconnect);
      socketInstance.off("connect_error", handleConnectError);
      if (options.onQuestionStatusChange) {
        socketInstance.off(
          "question-status-changed",
          options.onQuestionStatusChange
        );
      }
    };
  }, [options.onQuestionStatusChange]);

  return {
    socket,
    status,
    isConnected: status === "connected",
  };
}

