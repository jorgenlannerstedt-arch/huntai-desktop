import { MapContainer, TileLayer, Polygon } from "react-leaflet";
import { useQuery } from "@tanstack/react-query";
import "leaflet/dist/leaflet.css";

interface PropertyMinimapProps {
  boundaryCoordinates: number[][];
  center: { lat: number; lng: number };
  className?: string;
  propertyId?: number;
}

export default function PropertyMinimap({
  boundaryCoordinates,
  center,
  className = "w-full h-32",
  propertyId
}: PropertyMinimapProps) {
  // Fetch hunting areas if propertyId is provided
  const { data: areas = [] } = useQuery({
    queryKey: ['/api/properties', propertyId, 'areas'],
    queryFn: () => fetch(`/api/properties/${propertyId}/areas`).then(res => {
      if (!res.ok) return [];
      return res.json();
    }),
    enabled: !!propertyId,
  });

  // Convert boundary coordinates for Leaflet format
  const boundaryPositions = boundaryCoordinates?.map(coord => 
    [coord[0], coord[1]] as [number, number]
  ) || [];

  // Calculate optimal center and zoom based on all boundary data
  let optimalCenter = [center.lat, center.lng] as [number, number];
  let zoomLevel = 13;
  
  if (boundaryPositions.length > 0) {
    try {
      // Validate positions before calculating bounds
      const validPositions = boundaryPositions.filter(pos => 
        Array.isArray(pos) && 
        pos.length === 2 && 
        typeof pos[0] === 'number' && 
        typeof pos[1] === 'number' &&
        !isNaN(pos[0]) && !isNaN(pos[1])
      );
      
      if (validPositions.length === 0) {
        console.warn('No valid boundary positions found for minimap');
        return;
      }
      
      const lats = validPositions.map(pos => pos[0]);
      const lngs = validPositions.map(pos => pos[1]);
      
      // Calculate actual center of the boundary
      const minLat = Math.min(...lats);
      const maxLat = Math.max(...lats);
      const minLng = Math.min(...lngs);
      const maxLng = Math.max(...lngs);
      
      // Validate calculated bounds
      if (isNaN(minLat) || isNaN(maxLat) || isNaN(minLng) || isNaN(maxLng)) {
        console.warn('Invalid bounds calculated for minimap');
        return;
      }
      
      optimalCenter = [(minLat + maxLat) / 2, (minLng + maxLng) / 2];
      
      // Calculate zoom based on area size - zoomed in one level more
      const latDiff = maxLat - minLat;
      const lngDiff = maxLng - minLng;
      const maxDiff = Math.max(latDiff, lngDiff);
      
      if (maxDiff > 0.02) zoomLevel = 11;      // Large area
      else if (maxDiff > 0.01) zoomLevel = 12; // Medium area  
      else if (maxDiff > 0.005) zoomLevel = 13; // Small area
      else zoomLevel = 14;                     // Very small area
    } catch (error) {
      console.error('Error calculating minimap bounds:', error);
    }
  }

  return (
    <div className={`${className} rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700`}>
      <MapContainer
        center={optimalCenter}
        zoom={zoomLevel}
        className="w-full h-full pointer-events-none"
        style={{ minHeight: 'clamp(120px, 20vh, 200px)' }}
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

        {/* Hunting areas */}
        {areas && areas.map((area: any) => {
          const areaPositions = area.boundaryCoordinates?.map((coord: number[]) => 
            [coord[0], coord[1]] as [number, number]
          ) || [];
          
          return areaPositions.length >= 3 ? (
            <Polygon
              key={`area-${area.id}`}
              positions={areaPositions}
              pathOptions={{
                color: '#FF6B35',
                weight: 1.5,
                opacity: 0.8,
                fillColor: '#FF6B35',
                fillOpacity: 0.15,
              }}
            />
          ) : null;
        })}
      </MapContainer>
    </div>
  );
}