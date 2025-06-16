import { MapContainer, TileLayer, Polygon } from "react-leaflet";
import "leaflet/dist/leaflet.css";

interface PropertyMinimapProps {
  boundaryCoordinates: number[][];
  center: { lat: number; lng: number };
  className?: string;
}

export default function PropertyMinimap({
  boundaryCoordinates,
  center,
  className = "w-full h-32"
}: PropertyMinimapProps) {
  // Convert boundary coordinates for Leaflet format
  const boundaryPositions = boundaryCoordinates?.map(coord => 
    [coord[0], coord[1]] as [number, number]
  ) || [];

  // Calculate appropriate zoom level based on boundary size
  let zoomLevel = 13;
  if (boundaryPositions.length > 0) {
    const lats = boundaryPositions.map(pos => pos[0]);
    const lngs = boundaryPositions.map(pos => pos[1]);
    const latDiff = Math.max(...lats) - Math.min(...lats);
    const lngDiff = Math.max(...lngs) - Math.min(...lngs);
    const maxDiff = Math.max(latDiff, lngDiff);
    
    if (maxDiff > 0.1) zoomLevel = 10;
    else if (maxDiff > 0.05) zoomLevel = 11;
    else if (maxDiff > 0.02) zoomLevel = 12;
    else if (maxDiff > 0.01) zoomLevel = 13;
    else zoomLevel = 14;
  }

  return (
    <div className={`${className} rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700`}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={zoomLevel}
        className="w-full h-full"
        style={{ minHeight: '128px' }}
        zoomControl={false}
        dragging={false}
        touchZoom={false}
        doubleClickZoom={false}
        scrollWheelZoom={false}
        boxZoom={false}
        keyboard={false}
        attributionControl={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          attribution=""
        />
        
        {/* Property boundary */}
        {boundaryPositions.length >= 3 && (
          <Polygon
            positions={boundaryPositions}
            pathOptions={{
              color: '#FF6B35',
              weight: 2,
              opacity: 0.8,
              fillColor: '#FF6B35',
              fillOpacity: 0.2,
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}