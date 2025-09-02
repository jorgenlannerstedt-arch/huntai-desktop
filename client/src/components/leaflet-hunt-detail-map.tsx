import { useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet';
import { Button } from "@/components/ui/button";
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
  isEditing?: boolean;
  onLocationChange?: (type: 'hunt' | 'shot', lat: number, lng: number) => void;
  onDistanceChange?: (distance: number) => void;
}

// Create simple colored marker icons
const huntIcon = new L.DivIcon({
  className: 'hunt-marker-icon',
  html: `<div style="position: relative; width: 20px; height: 20px; overflow: visible;">
    <svg width="20" height="20" viewBox="0 0 480 480" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
      <defs>
        <radialGradient id="sight_gradient_detail" cx="240.48" cy="240.88" fx="240.48" fy="240.88" r="233" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#000" stop-opacity="0"/>
          <stop offset=".86" stop-color="#000" stop-opacity=".47"/>
          <stop offset="1" stop-color="#000"/>
        </radialGradient>
      </defs>
      <circle fill="url(#sight_gradient_detail)" cx="240.48" cy="240.88" r="233"/>
      <path fill="#fff" d="M461,146.6c-12.1-28.6-29.4-54.3-51.4-76.3-21.9-22-47.6-39.3-76.2-51.4C303.8,6.4,272.4,0,240,0s-63.8,6.3-93.4,18.9c-28.6,12.1-54.3,29.4-76.3,51.4-22,22-39.3,47.7-51.4,76.3C6.4,176.2,0,207.6,0,240s6.3,63.8,18.9,93.4c12.1,28.6,29.4,54.3,51.4,76.3,22,22,47.7,39.3,76.3,51.4,29.6,12.5,61,18.9,93.4,18.9s63.8-6.3,93.4-18.9c28.6-12.1,54.3-29.4,76.3-51.4s39.3-47.7,51.4-76.3c12.5-29.6,18.9-61,18.9-93.4-.1-32.4-6.5-63.9-19-93.4h0ZM472.3,240c0,128.2-104.2,232.4-232.4,232.4S7.5,368.1,7.5,240,111.8,7.6,239.9,7.6s232.4,104.2,232.4,232.4Z"/>
      <path fill="#fff" d="M239.9,282.1c-11.33,0-21.04-4.04-29.11-12.11-8.07-8.07-12.11-17.77-12.11-29.11s4.04-21.04,12.11-29.11,17.77-12.11,29.11-12.11,21.04,4.04,29.11,12.11,12.11,17.77,12.11,29.11-4.04,21.04-12.11,29.11c-8.07,8.07-17.77,12.11-29.11,12.11h0ZM219.29,158.46V55.42h41.21v103.03h-41.21ZM219.29,426.34v-103.03h41.21v103.03h-41.21ZM322.33,261.49v-41.21h103.03v41.21h-103.03ZM54.44,261.49v-41.21h103.03v41.21H54.44Z"/>
    </svg>
  </div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10]
});

const shotIcon = new L.DivIcon({
  className: 'shot-marker-icon',
  html: `<div style="position: relative; width: 16px; height: 16px; overflow: visible;">
    <svg width="16" height="16" viewBox="0 0 480 480" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
      <defs>
        <radialGradient id="shot_gradient" cx="240.48" cy="240.4" fx="240.48" fy="240.4" r="233" gradientTransform="translate(0 481.28) scale(1 -1)" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#000" stop-opacity="0"/>
          <stop offset=".86" stop-color="#000" stop-opacity=".47"/>
          <stop offset="1" stop-color="#000"/>
        </radialGradient>
      </defs>
      <circle fill="url(#shot_gradient)" cx="240.48" cy="240.88" r="233"/>
      <path fill="#fff" d="M461,146.6c-12.1-28.6-29.4-54.3-51.4-76.3-21.9-22-47.6-39.3-76.2-51.4C303.8,6.4,272.4,0,240,0s-63.8,6.3-93.4,18.9c-28.6,12.1-54.3,29.4-76.3,51.4-22,22-39.3,47.7-51.4,76.3C6.4,176.2,0,207.6,0,240s6.3,63.8,18.9,93.4c12.1,28.6,29.4,54.3,51.4,76.3,22,22,47.7,39.3,76.3,51.4,29.6,12.5,61,18.9,93.4,18.9s63.8-6.3,93.4-18.9c28.6-12.1,54.3-29.4,76.3-51.4s39.3-47.7,51.4-76.3c12.5-29.6,18.9-61,18.9-93.4-.1-32.4-6.5-63.9-19-93.4h0ZM472.3,240c0,128.2-104.2,232.4-232.4,232.4S7.5,368.1,7.5,240,111.8,7.6,239.9,7.6s232.4,104.2,232.4,232.4Z"/>
      <path fill="#fff" d="M239.9,282.1c-11.33,0-21.04-4.04-29.11-12.11-8.07-8.07-12.11-17.77-12.11-29.11s4.04-21.04,12.11-29.11,17.77-12.11,29.11-12.11,21.04,4.04,29.11,12.11,12.11,17.77,12.11,29.11-4.04,21.04-12.11,29.11c-8.07,8.07-17.77,12.11-29.11,12.11h0ZM219.29,158.46V55.42h41.21v103.03h-41.21ZM219.29,426.34v-103.03h41.21v103.03h-41.21ZM322.33,261.49v-41.21h103.03v41.21h-103.03ZM54.44,261.49v-41.21h103.03v41.21H54.44Z"/>
      <circle fill="#ea0a0a" cx="239.9" cy="240.88" r="41.22"/>
    </svg>
  </div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

export default function LeafletHuntDetailMap({ 
  huntLatitude, 
  huntLongitude, 
  shotLatitude, 
  shotLongitude, 
  shootingDistance,
  location,
  shotLocation,
  className,
  isEditing = false,
  onLocationChange,
  onDistanceChange
}: LeafletHuntDetailMapProps) {
  const [mapType, setMapType] = useState<'terrain' | 'satellite'>('terrain');
  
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

  // Use exact coordinates without any modifications
  let estimatedShotLat = shotLatitude;
  let estimatedShotLng = shotLongitude;
  
  // Only add tiny visual offset if both positions are exactly identical
  if (shotLatitude === huntLatitude && shotLongitude === huntLongitude) {
    const offset = 0.0001; // Very small offset in degrees (about 10 meters)
    estimatedShotLat = shotLatitude + offset;
    estimatedShotLng = shotLongitude + offset;
  }

  // Calculate center point between hunt and shot locations
  const centerLat = estimatedShotLat ? (huntLatitude + estimatedShotLat) / 2 : huntLatitude;
  const centerLng = estimatedShotLng ? (huntLongitude + estimatedShotLng) / 2 : huntLongitude;

  const displayDistance = shotLatitude && shotLongitude 
    ? calculateDistance(huntLatitude, huntLongitude, shotLatitude, shotLongitude)
    : shootingDistance;

  return (
    <div className={`w-full h-full ${className || ''}`}>
      <div className="w-full h-full rounded-lg overflow-hidden border relative">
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
            url={mapType === 'satellite' 
              ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              : "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"
            }
            attribution={mapType === 'satellite'
              ? "© Esri, Maxar, Earthstar Geographics"
              : "© Esri"
            }
            maxZoom={18}
          />
          
          {/* Wildlife location marker (deer icon) - Where the animal was */}
          <Marker 
            key={`hunt-${huntLatitude}-${huntLongitude}`}
            position={[huntLatitude, huntLongitude]} 
            icon={huntIcon}
            zIndexOffset={1000}
          />
          
          {/* Shooting position marker and line */}
          {estimatedShotLat && estimatedShotLng && (
            <>
              <Marker 
                key={`shot-${estimatedShotLat}-${estimatedShotLng}`}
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
          )}
        </MapContainer>
        
        {/* Terrain/Satellite controls overlay */}
        <div className="absolute top-3 right-3 z-[1000] flex gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMapType('terrain')}
            className={`text-xs h-7 px-2 border-gray-300 shadow-sm ${
              mapType === 'terrain' 
                ? 'bg-blue-600 text-white hover:bg-blue-700 border-blue-600' 
                : 'bg-white/90 backdrop-blur-sm text-gray-700 hover:bg-white/95'
            }`}
          >
            Terräng
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMapType('satellite')}
            className={`text-xs h-7 px-2 border-gray-300 shadow-sm ${
              mapType === 'satellite' 
                ? 'bg-blue-600 text-white hover:bg-blue-700 border-blue-600' 
                : 'bg-white/90 backdrop-blur-sm text-gray-700 hover:bg-white/95'
            }`}
          >
            Satellit
          </Button>
        </div>
      </div>
    </div>
  );
}