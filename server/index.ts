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
  
  // Huntbase Mobile App - Main hunting interface
  app.get('/mobile-app', (req, res) => {
    console.log('Mobile hunting app accessed:', req.url);
    res.setHeader('Content-Type', 'text/html');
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
        }
        .header p {
            font-size: 16px;
            opacity: 0.9;
            color: rgba(255,255,255,0.8);
        }
        .nav-buttons {
            display: flex;
            flex-direction: column;
            gap: 16px;
            margin-bottom: 30px;
        }
        .nav-button {
            background: rgba(255,255,255,0.1);
            border: 2px solid rgba(255,255,255,0.3);
            color: white;
            padding: 18px 24px;
            border-radius: 12px;
            font-size: 18px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s ease;
            text-align: center;
            text-decoration: none;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 12px;
            backdrop-filter: blur(10px);
        }
        .nav-button:hover {
            background: rgba(255,255,255,0.2);
            border-color: rgba(255,255,255,0.5);
            transform: translateY(-2px);
        }
        .nav-button.primary {
            background: #ff6b35;
            border-color: #ff6b35;
            color: white;
        }
        .nav-button.primary:hover {
            background: #e55a2b;
            border-color: #e55a2b;
        }
        .nav-button .icon {
            font-size: 20px;
        }
        .status-section {
            background: rgba(255,255,255,0.1);
            border-radius: 16px;
            padding: 20px;
            margin-bottom: 20px;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255,255,255,0.2);
        }
        .status-section h3 {
            font-family: 'Rockwell', serif;
            font-size: 20px;
            margin-bottom: 12px;
            color: white;
        }
        .status-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 8px;
            font-size: 14px;
        }
        .status-value {
            font-weight: 600;
            color: #ff6b35;
        }
        .footer {
            margin-top: auto;
            text-align: center;
            padding: 20px;
            opacity: 0.7;
            font-size: 14px;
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
        @media (max-width: 360px) {
            .header h1 { font-size: 28px; }
            .nav-button { font-size: 16px; padding: 16px 20px; }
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
            <p>Jaktdag - Realtidskoordination</p>
        </div>
        
        <div class="nav-buttons">
            <a href="/hunt-verification" class="nav-button primary">
                <span class="icon">🎯</span>
                <span>Jaktverifiering</span>
            </a>
            
            <a href="/hunt-pass" class="nav-button">
                <span class="icon">🗺️</span>
                <span>Jaktpass</span>
            </a>
            
            <a href="/hunter-status" class="nav-button">
                <span class="icon">👥</span>
                <span>Jägarstatus</span>
            </a>
            
            <a href="/hunt-communication" class="nav-button">
                <span class="icon">💬</span>
                <span>Jaktkommunikation</span>
            </a>
        </div>
        
        <div class="status-section">
            <h3>Aktuell Status</h3>
            <div class="status-item">
                <span>GPS Status:</span>
                <span class="status-value">Aktiv</span>
            </div>
            <div class="status-item">
                <span>Jaktområde:</span>
                <span class="status-value">Bergvik Grande</span>
            </div>
            <div class="status-item">
                <span>Aktiva jägare:</span>
                <span class="status-value">8 / 12</span>
            </div>
            <div class="status-item">
                <span>Senaste uppdatering:</span>
                <span class="status-value">12:05</span>
            </div>
        </div>
        
        <div class="footer">
            <p>Huntbase Mobile v1.0</p>
            <p>Säker offline-funktion aktiverad</p>
        </div>
    </div>
    
    <script>
        // Service Worker registration for offline functionality
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', function() {
                navigator.serviceWorker.register('/sw.js')
                    .then(function(registration) {
                        console.log('SW registered: ', registration);
                    })
                    .catch(function(registrationError) {
                        console.log('SW registration failed: ', registrationError);
                    });
            });
        }
        
        // GPS Status simulation
        function updateGPSStatus() {
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    function(position) {
                        console.log('GPS coordinates:', position.coords.latitude, position.coords.longitude);
                    },
                    function(error) {
                        console.log('GPS error:', error);
                    }
                );
            }
        }
        
        // Initialize GPS tracking
        updateGPSStatus();
        setInterval(updateGPSStatus, 30000); // Update every 30 seconds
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
