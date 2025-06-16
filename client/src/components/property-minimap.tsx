import { useRef, useEffect } from "react";
import { MapContainer, TileLayer, Polygon } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface PropertyMinimapProps {
  boundaryCoordinates: number[][];
  center: { lat: number; lng: number };
  className?: string;
}

// Component to fit bounds when map loads
function FitBounds({ bounds }: { bounds: L.LatLngBounds }) {
  const map = L.useMap();
  
  useEffect(() => {
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [10, 10] });
    }
  }, [map, bounds]);
  
  return null;
}

export default function PropertyMinimap({
  boundaryCoordinates,
  center,
  className = "w-full h-32"
}: PropertyMinimapProps) {
  const mapRef = useRef<L.Map | null>(null);

  // Convert boundary coordinates for Leaflet format
  const boundaryPositions = boundaryCoordinates?.map(coord => 
    [coord[0], coord[1]] as [number, number]
  ) || [];

  // Calculate bounds for the property
  const bounds = boundaryPositions.length > 0 
    ? L.latLngBounds(boundaryPositions)
    : L.latLngBounds([[center.lat - 0.01, center.lng - 0.01], [center.lat + 0.01, center.lng + 0.01]]);

  return (
    <div className={`${className} rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700`}>
      <MapContainer
        ref={mapRef}
        center={[center.lat, center.lng]}
        zoom={13}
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
        
        <FitBounds bounds={bounds} />
      </MapContainer>
    </div>
  );
}