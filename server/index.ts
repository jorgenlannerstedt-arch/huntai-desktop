import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json({ limit: '10mb' })); // Increase JSON payload limit for image uploads
app.use(express.urlencoded({ extended: false, limit: '10mb' })); // Increase URL-encoded payload limit

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // Mobile route must be registered before other routes to avoid conflicts
  app.get('/mobile', (req, res) => {
    console.log('Mobile route accessed:', req.url);
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Cache-Control', 'no-cache');
    
    // Force a simple response without any dynamic content
    res.send(`<!DOCTYPE html><html><head><title>Mobile Test</title><meta name="viewport" content="width=device-width, initial-scale=1.0"><style>body{margin:0;padding:0;background:#3b82f6;color:white;font-family:Arial;display:flex;align-items:center;justify-content:center;min-height:100vh;}.container{text-align:center;padding:20px;}h1{font-size:28px;margin-bottom:20px;}button{background:#1e40af;color:white;padding:15px 30px;border:none;border-radius:8px;font-size:16px;cursor:pointer;margin:10px;}</style></head><body><div class="container"><h1>🎯 Mobile App Working!</h1><p>This is the mobile interface</p><button onclick="alert('Button works!')">Test Button</button><button onclick="window.location.href='/'">Back to Main</button></div></body></html>`);
  });
  
  // Huntbase Mobile App - Hunt eligibility and verification system
  app.get('/mobile-app', async (req, res) => {
    console.log('Mobile hunting app accessed:', req.url);
    res.setHeader('Content-Type', 'text/html');
    
    // Check for active hunts (this would connect to your existing hunt system)
    const currentTime = new Date();
    const activeHunts = await getActiveHunts(currentTime);
    
    res.send(`<!DOCTYPE html>
<html lang="sv">
<head>
    <title>Huntbase Mobile</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <meta charset="UTF-8">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            background: linear-gradient(135deg, #2d5a27 0%, #4a7c59 100%);
            color: white;
            overflow-x: hidden;
            position: relative;
            min-height: 100vh;
        }
        .map-background {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="20" cy="20" r="1" fill="rgba(255,255,255,0.1)"/><circle cx="80" cy="30" r="1" fill="rgba(255,255,255,0.1)"/><circle cx="50" cy="60" r="1" fill="rgba(255,255,255,0.1)"/><circle cx="30" cy="80" r="1" fill="rgba(255,255,255,0.1)"/></svg>') repeat;
            opacity: 0.3;
        }
        .overlay {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(139, 69, 19, 0.6);
            backdrop-filter: blur(1px);
        }
        .container {
            position: relative;
            z-index: 10;
            padding: 20px;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
            padding-top: 20px;
        }
        .header h1 {
            font-family: 'Rockwell', serif;
            font-size: 32px;
            font-weight: bold;
            color: white;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
            margin-bottom: 8px;
            padding-top: 4px;
        }
        .header p {
            font-size: 16px;
            opacity: 0.9;
            color: rgba(255,255,255,0.8);
        }
        .hunt-card {
            background: rgba(255,255,255,0.15);
            border-radius: 16px;
            padding: 20px;
            margin-bottom: 20px;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255,255,255,0.2);
        }
        .hunt-card h3 {
            font-family: 'Rockwell', serif;
            font-size: 20px;
            margin-bottom: 12px;
            color: white;
        }
        .hunt-info {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 8px;
            font-size: 14px;
        }
        .hunt-value {
            font-weight: 600;
            color: #ff6b35;
        }
        .verify-button {
            background: #ff6b35;
            border: none;
            color: white;
            padding: 16px 24px;
            border-radius: 12px;
            font-size: 18px;
            font-weight: 600;
            cursor: pointer;
            width: 100%;
            margin-top: 16px;
            transition: all 0.3s ease;
            font-family: 'Rockwell', serif;
            padding-top: 20px;
        }
        .verify-button:hover {
            background: #e55a2b;
            transform: translateY(-2px);
        }
        .no-hunts {
            text-align: center;
            opacity: 0.7;
            font-size: 16px;
            margin: 40px 0;
        }
        .back-button {
            position: absolute;
            top: 20px;
            left: 20px;
            background: rgba(255,255,255,0.2);
            border: none;
            color: white;
            padding: 10px;
            border-radius: 8px;
            font-size: 18px;
            cursor: pointer;
            backdrop-filter: blur(10px);
            z-index: 20;
        }
        .footer {
            margin-top: auto;
            text-align: center;
            padding: 20px;
            opacity: 0.7;
            font-size: 14px;
        }
        @media (max-width: 360px) {
            .header h1 { font-size: 28px; }
            .verify-button { font-size: 16px; padding: 14px 20px; }
        }
    </style>
</head>
<body>
    <div class="map-background"></div>
    <div class="overlay"></div>
    
    <button class="back-button" onclick="window.location.href='/'">
        ← 
    </button>
    
    <div class="container">
        <div class="header">
            <h1>🎯 Huntbase Mobile</h1>
            <p>Aktiva jakter idag</p>
        </div>
        
        ${activeHunts.length > 0 ? activeHunts.map(hunt => `
            <div class="hunt-card">
                <h3>${hunt.title}</h3>
                <div class="hunt-info">
                    <span>Jaktområde:</span>
                    <span class="hunt-value">${hunt.property}</span>
                </div>
                <div class="hunt-info">
                    <span>Starttid:</span>
                    <span class="hunt-value">${hunt.startTime}</span>
                </div>
                <div class="hunt-info">
                    <span>Jaktledare:</span>
                    <span class="hunt-value">${hunt.leader}</span>
                </div>
                <div class="hunt-info">
                    <span>Deltagare:</span>
                    <span class="hunt-value">${hunt.participants} jägare</span>
                </div>
                <button class="verify-button" onclick="verifyHunt(${hunt.id})">
                    Verifiera och anslut till jakt
                </button>
            </div>
        `).join('') : `
            <div class="no-hunts">
                <p>Inga aktiva jakter idag</p>
                <p>Kontakta din jaktledare för mer information</p>
            </div>
        `}
        
        <div class="footer">
            <p>Huntbase Mobile v1.0</p>
            <p>GPS-baserad jaktverifiering</p>
        </div>
    </div>
    
    <script>
        function verifyHunt(huntId) {
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    function(position) {
                        const latitude = position.coords.latitude;
                        const longitude = position.coords.longitude;
                        
                        // Verify hunt eligibility with GPS coordinates
                        window.location.href = '/hunt-verification?huntId=' + huntId + '&lat=' + latitude + '&lng=' + longitude;
                    },
                    function(error) {
                        alert('GPS-åtkomst krävs för jaktverifiering. Vänligen aktivera platsåtkomst.');
                    }
                );
            } else {
                alert('GPS stöds inte i denna webbläsare');
            }
        }
    </script>
</body>
</html>`);
  });

  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = 5000;
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
