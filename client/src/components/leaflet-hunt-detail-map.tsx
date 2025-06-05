import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface LeafletHuntDetailMapProps {
  huntLatitude: number;
  huntLongitude: number;
  shotLatitude?: number;
  shotLongitude?: number;
  shootingDistance?: number;
  location: string;
  shotLocation?: string;
  className?: string;
}

// Create distinctive marker icons
const huntIcon = new L.DivIcon({
  className: 'hunt-marker-icon',
  html: `<div style="
    background-color: #dc2626; 
    width: 24px; 
    height: 24px; 
    border-radius: 50%; 
    border: 3px solid white; 
    box-shadow: 0 3px 6px rgba(0,0,0,0.4);
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-weight: bold;
    font-size: 12px;
  ">🦌</div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

const shotIcon = new L.DivIcon({
  className: 'shot-marker-icon',
  html: `<div style="
    background-color: #2563eb; 
    width: 20px; 
    height: 20px; 
    border-radius: 50%; 
    border: 2px solid white; 
    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-weight: bold;
    font-size: 10px;
  ">🎯</div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10]
});

export default function LeafletHuntDetailMap({ 
  huntLatitude, 
  huntLongitude, 
  shotLatitude, 
  shotLongitude, 
  shootingDistance,
  location,
  shotLocation,
  className 
}: LeafletHuntDetailMapProps) {
  // Calculate distance between two points
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c * 1000; // Convert to meters
  };

  // Calculate shot location with proper separation from hunt location
  let estimatedShotLat = shotLatitude;
  let estimatedShotLng = shotLongitude;
  
  // If shot coordinates are same as hunt coordinates or not provided, calculate offset
  if ((!shotLatitude && !shotLongitude) || 
      (shotLatitude === huntLatitude && shotLongitude === huntLongitude)) {
    
    // Use shooting distance or default to 50m for visual separation
    const distance = shootingDistance || 50; // meters
    const distanceKm = distance / 1000; // Convert to km
    
    // Use a random bearing based on hunt coordinates for consistent positioning
    const bearing = (huntLatitude + huntLongitude) * 100 % 360; // Deterministic bearing
    
    const lat1 = huntLatitude * Math.PI / 180;
    const lon1 = huntLongitude * Math.PI / 180;
    const angularDistance = distanceKm / 6371; // Earth radius in km
    const bearingRad = bearing * Math.PI / 180;
    
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(angularDistance) + 
                         Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearingRad));
    const lon2 = lon1 + Math.atan2(Math.sin(bearingRad) * Math.sin(angularDistance) * Math.cos(lat1),
                                  Math.cos(angularDistance) - Math.sin(lat1) * Math.sin(lat2));
    
    estimatedShotLat = lat2 * 180 / Math.PI;
    estimatedShotLng = lon2 * 180 / Math.PI;
  }

  // Calculate center point between hunt and shot locations
  const centerLat = estimatedShotLat ? (huntLatitude + estimatedShotLat) / 2 : huntLatitude;
  const centerLng = estimatedShotLng ? (huntLongitude + estimatedShotLng) / 2 : huntLongitude;

  const displayDistance = shotLatitude && shotLongitude 
    ? calculateDistance(huntLatitude, huntLongitude, shotLatitude, shotLongitude)
    : shootingDistance;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-charcoal">Karta med skottplats och viltplats</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="w-full h-80 rounded-lg overflow-hidden border mb-4">
          <MapContainer
            center={[centerLat, centerLng]}
            zoom={16}
            style={{ height: '100%', width: '100%' }}
            zoomControl={true}
            dragging={true}
            touchZoom={true}
            doubleClickZoom={true}
            scrollWheelZoom={true}
            boxZoom={true}
            keyboard={true}
          >
            <TileLayer
              url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
              attribution="© OpenStreetMap contributors, © OpenTopoMap"
              maxZoom={18}
            />
            
            {/* Hunt location marker (red) - Always visible */}
            <Marker 
              position={[huntLatitude, huntLongitude]} 
              icon={huntIcon}
              zIndexOffset={1000}
            />
            
            {/* Shot location marker (blue) if available or estimated */}
            {estimatedShotLat && estimatedShotLng ? (
              <>
                <Marker 
                  position={[estimatedShotLat, estimatedShotLng]} 
                  icon={shotIcon}
                  zIndexOffset={900}
                />
                <Polyline
                  positions={[
                    [huntLatitude, huntLongitude],
                    [estimatedShotLat, estimatedShotLng]
                  ]}
                  color="#fbbf24"
                  weight={3}
                  opacity={shotLatitude && shotLongitude ? 0.8 : 0.5}
                  dashArray={shotLatitude && shotLongitude ? '8, 4' : '12, 8'}
                />
              </>
            ) : (
              /* If no shot location, show only hunt marker */
              null
            )}
          </MapContainer>
        </div>
        
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600 flex items-center">
              <div className="w-3 h-3 rounded-full bg-blue-600 border border-white shadow-sm mr-2"></div>
              Skottplats
            </p>
            <p className="text-sm text-gray-600 flex items-center">
              <div className="w-3 h-3 rounded-full bg-red-600 border border-white shadow-sm mr-2"></div>
              Viltplats
            </p>
          </div>
          
          <p className="text-sm text-gray-500 flex items-center">
            <svg className="inline w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
            </svg>
            {shotLocation && shotLatitude && shotLongitude ? shotLocation : location}
          </p>
          
          {displayDistance && (
            <p className="text-sm text-gray-500 flex items-center">
              <svg className="inline w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
              Skjutavstånd: {Math.round(displayDistance)}m
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}