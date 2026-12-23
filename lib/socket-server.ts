// This file exports the Socket.io instance for use in API routes
// The instance is set in server.js

export function getSocketIO() {
  if (typeof global.io === "undefined") {
    throw new Error(
      "Socket.io instance not available. Make sure server.js is being used."
    );
  }
  return global.io;
}

