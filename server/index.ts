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
  // Mobile hunt navigation route - bypassing React issues
  app.get('/mobile', (req, res) => {
    console.log('Mobile hunt navigation accessed');
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Cache-Control', 'no-cache');
    
    res.send(`<!DOCTYPE html>
<html>
<head>
    <title>Hunt Navigation - Magnus to S1</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <script src="https://api.mapbox.com/mapbox-gl-js/v3.0.1/mapbox-gl.js"></script>
    <link href="https://api.mapbox.com/mapbox-gl-js/v3.0.1/mapbox-gl.css" rel="stylesheet">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: 'Rockwell', serif; 
            background: #1f2937; 
            color: white; 
            overflow: hidden;
        }
        #map { 
            position: absolute; 
            top: 0; 
            left: 0; 
            width: 100vw; 
            height: 100vh; 
        }
        .nav-overlay {
            position: absolute;
            top: 20px;
            left: 20px;
            right: 20px;
            background: rgba(31, 41, 55, 0.95);
            backdrop-filter: blur(10px);
            border-radius: 12px;
            padding: 20px;
            z-index: 1000;
            text-align: center;
        }
        .status {
            font-size: 24px;
            color: #f97316;
            margin-bottom: 10px;
        }
        .distance {
            font-size: 18px;
            color: #10b981;
            margin-bottom: 15px;
        }
        .progress {
            width: 100%;
            height: 8px;
            background: rgba(255,255,255,0.2);
            border-radius: 4px;
            overflow: hidden;
            margin-bottom: 15px;
        }
        .progress-bar {
            height: 100%;
            background: linear-gradient(90deg, #f97316, #10b981);
            transition: width 0.3s ease;
        }
        .button {
            background: #f97316;
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            font-size: 16px;
            font-family: 'Rockwell', serif;
            cursor: pointer;
            margin: 5px;
        }
        .compass {
            position: absolute;
            bottom: 30px;
            left: 50%;
            transform: translateX(-50%);
            width: 200px;
            height: 200px;
            border: 3px solid rgba(255,255,255,0.3);
            border-radius: 50%;
            background: rgba(31, 41, 55, 0.8);
            z-index: 1000;
        }
    </style>
</head>
<body>
    <div id="map"></div>
    
    <div class="nav-overlay">
        <div class="status">🎯 Navigating to Stand S1</div>
        <div class="distance" id="distance">Distance: Calculating...</div>
        <div class="progress">
            <div class="progress-bar" id="progress" style="width: 25%"></div>
        </div>
        <button class="button" onclick="centerOnUser()">My Location</button>
        <button class="button" onclick="toggleMode()">Switch Mode</button>
    </div>
    
    <div class="compass" id="compass">
        <!-- Compass implementation -->
    </div>

    <script>
        // Mapbox token from environment
        mapboxgl.accessToken = '${process.env.VITE_MAPBOX_ACCESS_TOKEN || 'pk.eyJ1Ijoid2hvb29wcCIsImEiOiJjbWRjeG5uOGswMjYyMmpzNmF3NjhmczR5In0.FdmpHhYKJCFz9wHYUHBKSQ'}';
        
        // S1 Stand coordinates
        const s1Coordinates = [18.395489, 59.285876];
        
        // Initialize map
        const map = new mapboxgl.Map({
            container: 'map',
            style: 'mapbox://styles/mapbox/outdoors-v12',
            center: s1Coordinates,
            zoom: 16,
            bearing: 0,
            pitch: 0
        });
        
        let userPosition = null;
        let userMarker = null;
        
        // Add S1 marker
        map.on('load', () => {
            // Add S1 stand marker
            new mapboxgl.Marker({ color: '#f97316' })
                .setLngLat(s1Coordinates)
                .setPopup(new mapboxgl.Popup().setHTML('<strong>Stand S1</strong><br>Magnus assigned hunting position'))
                .addTo(map);
            
            // Get user location
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        userPosition = [position.coords.longitude, position.coords.latitude];
                        
                        // Add user marker
                        userMarker = new mapboxgl.Marker({ color: '#10b981' })
                            .setLngLat(userPosition)
                            .setPopup(new mapboxgl.Popup().setHTML('<strong>Your Position</strong>'))
                            .addTo(map);
                        
                        // Update distance
                        updateDistance();
                        
                        // Fit map to show both points
                        const bounds = new mapboxgl.LngLatBounds()
                            .extend(userPosition)
                            .extend(s1Coordinates);
                        map.fitBounds(bounds, { padding: 100 });
                    },
                    (error) => {
                        console.log('Geolocation error:', error);
                        // Fallback to S1 position
                        userPosition = s1Coordinates;
                        document.getElementById('distance').textContent = 'GPS unavailable - Using S1 position';
                    }
                );
            }
        });
        
        function updateDistance() {
            if (!userPosition) return;
            
            // Calculate distance using Haversine formula
            const R = 6371e3; // Earth radius in meters
            const φ1 = userPosition[1] * Math.PI/180;
            const φ2 = s1Coordinates[1] * Math.PI/180;
            const Δφ = (s1Coordinates[1] - userPosition[1]) * Math.PI/180;
            const Δλ = (s1Coordinates[0] - userPosition[0]) * Math.PI/180;
            
            const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                      Math.cos(φ1) * Math.cos(φ2) *
                      Math.sin(Δλ/2) * Math.sin(Δλ/2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
            const distance = R * c;
            
            document.getElementById('distance').textContent = 
                distance > 1000 ? 
                \`Distance: \${(distance/1000).toFixed(2)} km\` : 
                \`Distance: \${Math.round(distance)} m\`;
            
            // Update progress (closer = higher percentage)
            const maxDistance = 2000; // 2km max for full progress
            const progress = Math.max(0, Math.min(100, 100 - (distance / maxDistance * 100)));
            document.getElementById('progress').style.width = progress + '%';
        }
        
        function centerOnUser() {
            if (userPosition) {
                map.flyTo({ center: userPosition, zoom: 17 });
            }
        }
        
        function toggleMode() {
            // Toggle between navigation and satellite view
            const currentStyle = map.getStyle().name;
            if (currentStyle.includes('outdoors')) {
                map.setStyle('mapbox://styles/mapbox/satellite-streets-v12');
            } else {
                map.setStyle('mapbox://styles/mapbox/outdoors-v12');
            }
        }
        
        // Update user position every 5 seconds
        setInterval(() => {
            if (navigator.geolocation && userMarker) {
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        userPosition = [position.coords.longitude, position.coords.latitude];
                        userMarker.setLngLat(userPosition);
                        updateDistance();
                    },
                    () => {}, // Ignore errors for continuous updates
                    { enableHighAccuracy: true, timeout: 5000, maximumAge: 10000 }
                );
            }
        }, 5000);
    </script>
</body>
</html>`);
  });
  
  // Redirect navigate-to-stand to working mobile interface
  app.get('/navigate-to-stand', (req, res) => {
    console.log('Redirecting navigate-to-stand to mobile interface');
    res.redirect('/mobile');
  });
  
  // Redirect mobile-app to existing mobile authentication system
  app.get('/mobile-app', (req, res) => {
    console.log('Mobile-app redirecting to existing mobile auth system');
    res.redirect('/mobile');
  });

  // Emergency HTML test route
  app.get('/emergency-test', (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
          <title>Emergency Server Test</title>
          <style>
              body { 
                  background: red; 
                  color: white; 
                  font-size: 3rem; 
                  display: flex; 
                  justify-content: center; 
                  align-items: center; 
                  height: 100vh; 
                  margin: 0; 
              }
          </style>
      </head>
      <body>
          <div>SERVER WORKING - REACT ISSUE CONFIRMED</div>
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
