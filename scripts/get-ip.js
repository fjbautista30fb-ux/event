// Quick script to get your local IP address
const os = require("os");

const networkInterfaces = os.networkInterfaces();
const addresses = [];

for (const interfaceName in networkInterfaces) {
  const interfaces = networkInterfaces[interfaceName];
  for (const iface of interfaces) {
    // Skip internal (loopback) and non-IPv4 addresses
    if (iface.family === "IPv4" && !iface.internal) {
      addresses.push({
        interface: interfaceName,
        address: iface.address,
      });
    }
  }
}

if (addresses.length > 0) {
  console.log("\n📡 Your local IP addresses:");
  console.log("─".repeat(50));
  addresses.forEach(({ interface: name, address }) => {
    console.log(`  ${name.padEnd(20)} → http://${address}:3000`);
  });
  console.log("─".repeat(50));
  console.log("\n💡 Share one of these URLs with others on your network\n");
} else {
  console.log("\n❌ No network interfaces found");
  console.log("   Run 'ipconfig' (Windows) or 'ifconfig' (Mac/Linux) to find your IP\n");
}

