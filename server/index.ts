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
    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Huntbase Mobile</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1">
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              background: #3b82f6; 
              color: white; 
              position: fixed;
              top: 0;
              left: 0;
              right: 0;
              bottom: 0;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .container { 
              text-align: center; 
              padding: 20px;
              max-width: 400px;
            }
            h1 { 
              font-size: 32px; 
              font-weight: bold; 
              margin-bottom: 16px; 
              color: white;
            }
            p { 
              font-size: 18px; 
              margin-bottom: 16px; 
              color: white;
            }
            button { 
              background: #1e40af; 
              color: white; 
              padding: 12px 24px; 
              border: none; 
              border-radius: 8px; 
              font-size: 16px; 
              font-weight: bold; 
              cursor: pointer; 
              margin: 8px;
              display: block;
              width: 100%;
              max-width: 300px;
            }
            button:hover { background: #1d4ed8; }
            a { color: white; text-decoration: underline; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>🎯 Huntbase Mobile</h1>
            <p>Mobile hunting app is working!</p>
            <p>Server-rendered mobile interface</p>
            <button onclick="alert('Mobile app button works!')">Test Mobile Button</button>
            <button onclick="window.location.href='/'" style="background: #059669;">Go to Desktop App</button>
            <p style="margin-top: 20px; font-size: 14px; opacity: 0.8;">
              Direct server route - bypasses React routing
            </p>
          </div>
        </body>
      </html>
    `);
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
