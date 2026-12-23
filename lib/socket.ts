import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    // Use the same origin as the current page, or fall back to environment variable
    const serverUrl =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3000";

    // Detect if on mobile device
    const isMobile =
      typeof window !== "undefined" &&
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );

    const newSocket = io(serverUrl, {
      path: "/socket.io/", // Match server path
      // For mobile, prefer polling first (more reliable on mobile networks)
      transports: isMobile
        ? ["polling", "websocket"]
        : ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: Infinity,
      reconnectionDelayMax: 5000,
      timeout: 45000, // Increased timeout for production
      forceNew: false,
      autoConnect: true,
      withCredentials: true,
      // Add connection state recovery
      // This helps recover from "transport close" errors
      // Ensure compatibility in production
      upgrade: true,
      rememberUpgrade: true,
    });

    // Add connection event listeners for debugging
    newSocket.on("connect", () => {
      console.log("Socket connected:", newSocket.id, "URL:", serverUrl);
      console.log("Transport:", newSocket.io.engine.transport.name);
    });

    newSocket.on("disconnect", (reason) => {
      console.log("Socket disconnected:", reason);
      // If it's a transport close, log more details
      if (reason === "transport close") {
        console.warn("Transport closed - this is common on mobile networks");
      }
    });

    newSocket.on("reconnect", (attemptNumber) => {
      console.log("Socket reconnected after", attemptNumber, "attempts");
    });

    newSocket.on("reconnect_attempt", (attemptNumber) => {
      console.log("Reconnection attempt", attemptNumber);
    });

    newSocket.on("reconnect_error", (error) => {
      console.error("Reconnection error:", error);
    });

    newSocket.on("reconnect_failed", () => {
      console.error("Reconnection failed - max attempts reached");
      // Force a new connection attempt
      setTimeout(() => {
        if (newSocket.disconnected) {
          console.log("Attempting manual reconnection...");
          newSocket.connect();
        }
      }, 2000);
    });

    newSocket.on("connect_error", (error) => {
      console.error("Socket connection error:", error);
      console.error("Attempted URL:", serverUrl);
    });

    // Monitor transport changes
    newSocket.io.on("reconnect_attempt", () => {
      console.log("Reconnecting...");
    });

    newSocket.io.engine.on("upgrade", () => {
      console.log("Transport upgraded to:", newSocket.io.engine.transport.name);
    });

    socket = newSocket;
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
