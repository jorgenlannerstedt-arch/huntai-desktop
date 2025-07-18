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
  
  // Mobile route placeholder - ready for Figma design implementation
  app.get('/mobile-app', (req, res) => {
    console.log('Mobile hunting app accessed:', req.url);
    res.setHeader('Content-Type', 'text/html');
    res.send(`<!DOCTYPE html><html><head><title>Huntbase Mobile</title><meta name="viewport" content="width=device-width, initial-scale=1.0"><style>body{margin:0;padding:0;background:#059669;color:white;font-family:Arial;display:flex;align-items:center;justify-content:center;min-height:100vh;}.container{text-align:center;padding:20px;}h1{font-size:28px;margin-bottom:20px;}p{margin-bottom:16px;}</style></head><body><div class="container"><h1>🎯 Huntbase Mobile</h1><p>Ready for Figma design implementation</p><p>Mobile route is working - waiting for your specific designs</p><button onclick="window.location.href='/'" style="background:#047857;color:white;padding:15px 30px;border:none;border-radius:8px;font-size:16px;cursor:pointer;margin:10px;">Back to Main</button></div></body></html>`);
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
