import { useState, useCallback } from "react";
import { MapContainer, TileLayer, Polygon, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Button } from "@/components/ui/button";
import { MapPin, Trash2, RotateCcw } from "lucide-react";

interface PropertyBoundaryDrawerProps {
  onBoundaryComplete: (coordinates: number[][], center: { lat: number; lng: number }) => void;
  className?: string;
  initialBoundary?: number[][];
  editMode?: boolean;
}

function MapEvents({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function PropertyBoundaryDrawer({ 
  onBoundaryComplete, 
  className = "",
  initialBoundary = [],
  editMode = false
}: PropertyBoundaryDrawerProps) {
  const [coordinates, setCoordinates] = useState<number[][]>(initialBoundary);
  const [mapCenter] = useState<[number, number]>([59.3293, 18.0686]); // Stockholm default

  const handleMapClick = useCallback((lat: number, lng: number) => {
    const newCoordinates = [...coordinates, [lat, lng]];
    setCoordinates(newCoordinates);
    
    if (newCoordinates.length >= 3) {
      // Calculate center of polygon
      const latSum = newCoordinates.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = newCoordinates.reduce((sum, coord) => sum + coord[1], 0);
      const center = {
        lat: latSum / newCoordinates.length,
        lng: lngSum / newCoordinates.length
      };
      
      onBoundaryComplete(newCoordinates, center);
    }
  }, [coordinates, onBoundaryComplete]);

  const clearCoordinates = () => {
    setCoordinates([]);
    onBoundaryComplete([], { lat: 0, lng: 0 });
  };

  const removeLastPoint = () => {
    const newCoordinates = coordinates.slice(0, -1);
    setCoordinates(newCoordinates);
    
    if (newCoordinates.length >= 3) {
      const latSum = newCoordinates.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = newCoordinates.reduce((sum, coord) => sum + coord[1], 0);
      const center = {
        lat: latSum / newCoordinates.length,
        lng: lngSum / newCoordinates.length
      };
      onBoundaryComplete(newCoordinates, center);
    } else {
      onBoundaryComplete(newCoordinates, { lat: 0, lng: 0 });
    }
  };

  return (
    <div className={className} style={{ position: 'relative', zIndex: 1 }}>
      <div className="mb-3 flex justify-between items-center">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <MapPin className="h-4 w-4" />
          <span>Punkter: {coordinates.length}</span>
          {coordinates.length >= 3 && (
            <span className="text-green-600 font-medium">✓ Gräns klar</span>
          )}
        </div>
        <div className="flex gap-2">
          {coordinates.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={removeLastPoint}
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              Ångra
            </Button>
          )}
          {coordinates.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearCoordinates}
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Rensa
            </Button>
          )}
        </div>
      </div>
      
      <div className="relative" style={{ zIndex: 1 }}>
        <MapContainer
          center={mapCenter}
          zoom={13}
          style={{ height: '100%', width: '100%', zIndex: 1 }}
          className="rounded-lg"
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          
          <MapEvents onMapClick={handleMapClick} />
          
          {/* Show polygon if we have at least 3 points */}
          {coordinates.length >= 3 && (
            <Polygon
              positions={coordinates as [number, number][]}
              pathOptions={{
                color: '#f97316',
                weight: 3,
                opacity: 0.8,
                fillColor: '#f97316',
                fillOpacity: 0.2
              }}
            />
          )}
          
          {/* Show individual points */}
          {coordinates.map((coord, index) => (
            <div key={index}>
              {/* Render markers manually with divIcon to avoid z-index issues */}
            </div>
          ))}
        </MapContainer>
      </div>
      
      <div className="mt-3 text-xs text-gray-500">
        Klicka på kartan för att lägga till punkter. Minst 3 punkter krävs för att skapa en gräns.
      </div>
    </div>
  );
}