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
  html: `<div style="
    background-color: #16a34a; 
    width: 16px; 
    height: 16px; 
    border-radius: 50%; 
    border: 2px solid white; 
    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
  "></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

const shotIcon = new L.DivIcon({
  className: 'shot-marker-icon',
  html: `<div style="
    background-color: #dc2626; 
    width: 16px; 
    height: 16px; 
    border-radius: 50%; 
    border: 2px solid white; 
    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
  "></div>`,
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