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
  // Serve standalone mobile HTML bypassing all React authentication
  app.get('/mobile', (req, res) => {
    const mobileHtml = `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1" />
    <title>Huntbase Mobile</title>
    <script src="https://cdn.tailwindcss.com"></script>
  </head>
  <body class="bg-gray-900">
    <div id="app" class="relative w-full h-screen bg-gray-900 overflow-hidden flex items-center justify-center">
      <div class="text-center text-white space-y-6">
        <div class="mb-8">
          <h1 class="text-3xl font-bold mb-2">Navigera till S2</h1>
          <p class="text-lg text-gray-300">Pass: S2 • Dag 1</p>
        </div>
        
        <button
          onclick="startNavigation()"
          class="px-8 py-4 bg-orange-500 text-white font-bold text-xl rounded-lg hover:bg-orange-600 transition-colors"
        >
          Navigera till S2
        </button>
        
        <div class="text-sm text-gray-400 max-w-md mx-auto">
          Tryck för att starta GPS-navigation till din tilldelade pass
        </div>
      </div>
    </div>

    <script>
      function startNavigation() {
        console.log('🎯 Starting navigation to S2');
        document.getElementById('app').innerHTML = \`
          <div class="relative w-full h-screen bg-gray-900 overflow-hidden">
            <div class="absolute inset-0 flex items-center justify-center text-white">
              <div class="text-center">
                <h1 class="text-2xl font-bold mb-4">Navigation Started</h1>
                <p class="text-lg">GPS enabled, loading your orange navigation system...</p>
                <div class="mt-6">
                  <div class="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                </div>
              </div>
            </div>
          </div>
        \`;
      }
    </script>
  </body>
</html>`;
    res.send(mobileHtml);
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
