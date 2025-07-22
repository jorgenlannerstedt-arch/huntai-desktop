const http = require('http');
const fs = require('fs');
const path = require('path');

const port = 3000;

const huntNavHTML = `<!DOCTYPE html>
<html>
<head>
    <title>Emergency Hunt Navigation</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: Arial, sans-serif; 
            background: #1f2937; 
            color: white; 
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .container {
            background: #374151;
            border-radius: 12px;
            padding: 30px;
            max-width: 400px;
            width: 100%;
            text-align: center;
        }
        h1 {
            color: #f97316;
            font-size: 28px;
            margin-bottom: 20px;
        }
        .info {
            margin: 15px 0;
            padding: 15px;
            background: #4b5563;
            border-radius: 8px;
        }
        .coordinates {
            font-family: monospace;
            font-size: 14px;
            color: #10b981;
        }
        button {
            background: #f97316;
            color: white;
            border: none;
            padding: 15px 30px;
            border-radius: 8px;
            font-size: 16px;
            cursor: pointer;
            margin: 10px;
            width: 100%;
        }
        button:hover {
            background: #ea580c;
        }
        .status {
            margin-top: 20px;
            padding: 10px;
            background: #1f2937;
            border-radius: 6px;
            min-height: 50px;
        }
        .working {
            color: #10b981;
        }
        .error {
            color: #ef4444;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🎯 Hunt Navigation</h1>
        
        <div class="info">
            <strong>Target: Stand S1</strong><br>
            <div class="coordinates">
                Lat: 59.285876<br>
                Lng: 18.395489
            </div>
        </div>
        
        <div class="info">
            <strong>Hunter: Magnus</strong><br>
            Navigation to assigned hunting position
        </div>
        
        <button onclick="getLocation()">Get My GPS Position</button>
        <button onclick="calculateRoute()">Calculate Distance to S1</button>
        <button onclick="openMaps()">Open in Maps App</button>
        
        <div class="status" id="status">
            Ready for hunt navigation
        </div>
    </div>

    <script>
        const s1Lat = 59.285876;
        const s1Lng = 18.395489;
        let userLat = null;
        let userLng = null;
        
        function updateStatus(message, type = 'working') {
            const statusEl = document.getElementById('status');
            statusEl.textContent = message;
            statusEl.className = 'status ' + type;
        }
        
        function getLocation() {
            updateStatus('Requesting GPS access...', 'working');
            
            if (!navigator.geolocation) {
                updateStatus('GPS not supported on this device', 'error');
                return;
            }
            
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    userLat = position.coords.latitude;
                    userLng = position.coords.longitude;
                    updateStatus(\`GPS acquired: \${userLat.toFixed(6)}, \${userLng.toFixed(6)}\`, 'working');
                },
                (error) => {
                    updateStatus(\`GPS error: \${error.message}\`, 'error');
                },
                { 
                    enableHighAccuracy: true, 
                    timeout: 15000, 
                    maximumAge: 60000 
                }
            );
        }
        
        function calculateRoute() {
            if (!userLat || !userLng) {
                updateStatus('Get GPS position first', 'error');
                return;
            }
            
            // Haversine distance calculation
            const R = 6371e3; // Earth radius in meters
            const φ1 = userLat * Math.PI/180;
            const φ2 = s1Lat * Math.PI/180;
            const Δφ = (s1Lat - userLat) * Math.PI/180;
            const Δλ = (s1Lng - userLng) * Math.PI/180;
            
            const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                      Math.cos(φ1) * Math.cos(φ2) *
                      Math.sin(Δλ/2) * Math.sin(Δλ/2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
            const distance = R * c;
            
            // Calculate bearing
            const y = Math.sin(Δλ) * Math.cos(φ2);
            const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
            const bearing = Math.atan2(y, x) * 180 / Math.PI;
            const compassBearing = (bearing + 360) % 360;
            
            const distanceText = distance > 1000 ? 
                \`\${(distance/1000).toFixed(2)} km\` : 
                \`\${Math.round(distance)} meters\`;
            
            updateStatus(\`Distance: \${distanceText}, Bearing: \${Math.round(compassBearing)}°\`, 'working');
        }
        
        function openMaps() {
            const mapsUrl = \`https://www.google.com/maps/dir/?api=1&destination=\${s1Lat},\${s1Lng}&travelmode=walking\`;
            window.open(mapsUrl, '_blank');
            updateStatus('Opening Google Maps navigation', 'working');
        }
        
        // Auto-request location on load
        window.addEventListener('load', () => {
            updateStatus('Hunt navigation system ready', 'working');
        });
    </script>
</body>
</html>`;

const server = http.createServer((req, res) => {
    console.log(\`Emergency server request: \${req.url}\`);
    
    res.writeHead(200, {
        'Content-Type': 'text/html',
        'Cache-Control': 'no-cache'
    });
    res.end(huntNavHTML);
});

server.listen(port, '0.0.0.0', () => {
    console.log(\`Emergency hunt navigation server running on port \${port}\`);
});