const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");
const { Server } = require("socket.io");

const dev = process.env.NODE_ENV !== "production";
const hostname =
  process.env.HOSTNAME ||
  "192.168.0.105" ||
  "192.168.0.109" ||
  "192.168.106.130" ||
  "192.168.0.111";
// const hostname = process.env.HOSTNAME || "192.168.1.14";
// const hostname = process.env.HOSTNAME || "192.168.0.144";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Create HTTP server
const server = createServer(async (req, res) => {
  try {
    const parsedUrl = parse(req.url, true);
    await handle(req, res, parsedUrl);
  } catch (err) {
    console.error("Error occurred handling", req.url, err);
    res.statusCode = 500;
    res.end("internal server error");
  }
});

// Create Socket.io server
// In production, allow all origins if ALLOWED_ORIGINS is not set (for local network hosting)
// For production on the internet, set ALLOWED_ORIGINS environment variable
const corsOrigin = dev
  ? "*"
  : process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(",")
    : "*"; // Allow all for local network hosting

const io = new Server(server, {
  path: "/socket.io/", // Explicit path
  cors: {
    origin: corsOrigin,
    methods: ["GET", "POST"],
    credentials: true,
    allowedHeaders: ["*"],
  },
  allowEIO3: true,
  pingTimeout: 60000, // 60 seconds - how long to wait for pong
  pingInterval: 25000, // 25 seconds - how often to ping
  transports: ["websocket", "polling"],
  allowUpgrades: true,
  // Add connection state recovery for mobile networks
  connectionStateRecovery: {
    maxDisconnectionDuration: 2 * 60 * 1000, // 2 minutes
    skipMiddlewares: true,
  },
  // Better handling for mobile networks
  maxHttpBufferSize: 1e6, // 1MB
  serveClient: false, // Don't serve client files
  // Ensure compatibility in production
  connectTimeout: 45000,
});

// Store io instance globally so API routes can access it
global.io = io;

// Tab switches per team, kept in memory (cleared when the server restarts)
const tabSwitches = new Map();

// Socket.io connection handling
io.on("connection", (socket) => {
  console.log(
    "Client connected:",
    socket.id,
    "Transport:",
    socket.conn.transport.name,
    "Mode:",
    dev ? "development" : "production",
  );

  // Handle connection errors
  socket.on("error", (error) => {
    console.error("Socket error for", socket.id, ":", error);
  });

  // Handle disconnection with more details (only log in dev to reduce noise)
  socket.on("disconnect", (reason) => {
    if (dev) {
      console.log("Client disconnected:", socket.id, "Reason:", reason);
      // Log transport info for debugging
      if (socket.conn) {
        console.log("  Transport was:", socket.conn.transport.name);
      }
    }
  });

  // Handle transport upgrade (polling -> websocket)
  socket.conn.on("upgrade", () => {
    console.log(
      "Transport upgraded to:",
      socket.conn.transport.name,
      "for",
      socket.id,
    );
  });

  // Handle transport errors
  socket.conn.on("error", (error) => {
    console.error("Transport error for", socket.id, ":", error);
  });

  // A team left the quiz page: count it and tell the quizmaster screens
  socket.on("tab-switched", ({ teamId, teamName } = {}) => {
    if (!Number.isInteger(teamId) || typeof teamName !== "string") return;
    const count = (tabSwitches.get(teamId)?.count || 0) + 1;
    tabSwitches.set(teamId, { teamId, teamName, count });
    io.to("quizmaster").emit("tab-switches", [...tabSwitches.values()]);
  });

  socket.on("watch-tab-switches", () => {
    socket.join("quizmaster");
    socket.emit("tab-switches", [...tabSwitches.values()]);
  });

  // Keep connection alive
  socket.on("ping", () => {
    socket.emit("pong");
  });
});

app.prepare().then(() => {
  // Listen on all interfaces (0.0.0.0) to accept connections from other machines
  const listenHost = "0.0.0.0";
  server.listen(port, listenHost, (err) => {
    if (err) throw err;

    // Get local IP addresses for network access
    const os = require("os");
    const networkInterfaces = os.networkInterfaces();
    const addresses = [];

    for (const interfaceName in networkInterfaces) {
      const interfaces = networkInterfaces[interfaceName];
      for (const iface of interfaces) {
        // Skip internal (loopback) and non-IPv4 addresses
        if (iface.family === "IPv4" && !iface.internal) {
          addresses.push(iface.address);
        }
      }
    }

    console.log(`> Ready on http://localhost:${port}`);
    console.log(`> Socket.io server running on port ${port}`);
    if (addresses.length > 0) {
      console.log(`> Accessible from network at:`);
      addresses.forEach((ip) => {
        console.log(`>   http://${ip}:${port}`);
      });
    } else {
      console.log(`> Accessible from network at http://<your-ip>:${port}`);
      console.log(
        `>   (Run 'ipconfig' on Windows or 'ifconfig' on Mac/Linux to find your IP)`,
      );
    }
  });
});
