# Hosting Guide - Making Your App Accessible to Others

## Quick Start

### Development Mode (Recommended for testing)

1. **Start the development server:**

   ```bash
   npm run dev
   ```

2. **Find your IP address:**

   - The server will automatically display your network IP addresses in the console
   - Or run: `npm run get-ip`
   - Or manually: Open PowerShell and run `ipconfig`, look for "IPv4 Address"

3. **Share the URL:**
   - Others can access your app at: `http://<your-ip-address>:3000`
   - Example: `http://192.168.1.100:3000`

### Production Mode (For hosting - works the same way!)

1. **Build the project:**

   ```bash
   npm run build
   ```

2. **Start the production server:**

   ```bash
   npm start
   ```

3. **The production server will:**
   - ✅ Listen on all network interfaces (accessible from other machines)
   - ✅ Display your network IP addresses in the console
   - ✅ Work exactly the same way as development mode for network access
   - ✅ Be optimized and faster than development mode

**Note:** Both development and production modes work for local network hosting. Production mode is optimized but requires building first.

## Windows Firewall Configuration

If others cannot access your app, you may need to allow port 3000 through Windows Firewall:

### Option 1: Using Windows Defender Firewall GUI

1. Open "Windows Defender Firewall" from Start Menu
2. Click "Advanced settings"
3. Click "Inbound Rules" → "New Rule"
4. Select "Port" → Next
5. Select "TCP" and enter port "3000" → Next
6. Select "Allow the connection" → Next
7. Check all profiles (Domain, Private, Public) → Next
8. Name it "Node.js Server" → Finish

### Option 2: Using PowerShell (Run as Administrator)

```powershell
New-NetFirewallRule -DisplayName "Node.js Server" -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow
```

## Network Requirements

- **Same Network:** Others must be on the same local network (WiFi/LAN) as your computer
- **Router Configuration:** Some routers block local network access - check router settings if needed
- **VPN:** If using VPN, others may need to connect to the same VPN

## Production Deployment

For production hosting on the internet, consider:

1. **Cloud Platforms:**

   - Vercel (recommended for Next.js)
   - Railway
   - Render
   - DigitalOcean
   - AWS/Azure/GCP

2. **Environment Variables:**

   - Set `NODE_ENV=production`
   - Set `ALLOWED_ORIGINS` with your domain(s)
   - Set `NEXT_PUBLIC_SOCKET_URL` if using a different WebSocket server

3. **Domain & SSL:**
   - Use a domain name (e.g., yourdomain.com)
   - Enable HTTPS/SSL for secure connections

## Troubleshooting

### Others can't connect:

1. ✅ Check Windows Firewall (see above)
2. ✅ Verify you're on the same network
3. ✅ Check if your IP address is correct (run `ipconfig` again)
4. ✅ Try accessing from your own computer using the IP address instead of localhost
5. ✅ Check if antivirus is blocking the connection
6. ✅ Verify the server is running and shows network IPs in console

### WebSocket connection fails:

- Make sure both HTTP and WebSocket connections use the same origin
- Check browser console for WebSocket errors
- Verify CORS settings in `server.js`
