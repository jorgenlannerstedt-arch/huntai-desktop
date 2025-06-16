import { useState, useCallback, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Polygon, useMapEvents, useMap, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Button } from "@/components/ui/button";
import { MapPin, Trash2, RotateCcw, Navigation } from "lucide-react";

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

function MapCenterController({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  
  useEffect(() => {
    map.setView(center, zoom);
  }, [map, center, zoom]);
  
  return null;
}

// Create custom draggable point icon
const createDraggableIcon = () => {
  return L.divIcon({
    className: 'boundary-point-marker',
    html: `<div style="
      width: 12px;
      height: 12px;
      background: #f97316;
      border: 3px solid white;
      border-radius: 50%;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      cursor: move;
    "></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
};

// Draggable boundary point component
function DraggableBoundaryPoint({ 
  position, 
  index, 
  onDragEnd,
  onDoubleClick 
}: { 
  position: [number, number];
  index: number;
  onDragEnd: (index: number, newPosition: [number, number]) => void;
  onDoubleClick: (index: number) => void;
}) {
  const markerRef = useRef<L.Marker>(null);

  const eventHandlers = {
    dragend() {
      const marker = markerRef.current;
      if (marker != null) {
        const newPos = marker.getLatLng();
        onDragEnd(index, [newPos.lat, newPos.lng]);
      }
    },
    dblclick() {
      onDoubleClick(index);
    }
  };

  return (
    <Marker
      ref={markerRef}
      position={position}
      icon={createDraggableIcon()}
      draggable={true}
      eventHandlers={eventHandlers}
    />
  );
}

export default function PropertyBoundaryDrawer({ 
  onBoundaryComplete, 
  className = "",
  initialBoundary = [],
  editMode = false
}: PropertyBoundaryDrawerProps) {
  const [coordinates, setCoordinates] = useState<number[][]>(initialBoundary);
  const [mapCenter, setMapCenter] = useState<[number, number]>([59.3293, 18.0686]); // Stockholm default
  const [mapZoom, setMapZoom] = useState(13);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);

  // Set map center and zoom based on initial boundary or get user location
  useEffect(() => {
    if (initialBoundary.length > 0) {
      // Update coordinates state when initialBoundary changes
      setCoordinates(initialBoundary);
      
      // Calculate center from existing boundary
      const latSum = initialBoundary.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = initialBoundary.reduce((sum, coord) => sum + coord[1], 0);
      const center: [number, number] = [
        latSum / initialBoundary.length,
        lngSum / initialBoundary.length
      ];
      
      setMapCenter(center);
      
      // Calculate appropriate zoom level based on boundary size
      const lats = initialBoundary.map(coord => coord[0]);
      const lngs = initialBoundary.map(coord => coord[1]);
      const latDiff = Math.max(...lats) - Math.min(...lats);
      const lngDiff = Math.max(...lngs) - Math.min(...lngs);
      const maxDiff = Math.max(latDiff, lngDiff);
      
      let zoom = 13;
      if (maxDiff > 0.1) zoom = 10;
      else if (maxDiff > 0.05) zoom = 11;
      else if (maxDiff > 0.02) zoom = 12;
      else if (maxDiff > 0.01) zoom = 13;
      else zoom = 14;
      
      setMapZoom(zoom);
    } else {
      // Only get user location for new properties
      getCurrentLocation();
    }
  }, [initialBoundary]);

  const getCurrentLocation = () => {
    setIsLoadingLocation(true);
    
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const newCenter: [number, number] = [lat, lng];
          
          setUserLocation(newCenter);
          setMapCenter(newCenter);
          setIsLoadingLocation(false);
        },
        (error) => {
          console.warn("Geolocation error:", error);
          setIsLoadingLocation(false);
          // Keep default Stockholm location
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      );
    } else {
      setIsLoadingLocation(false);
    }
  };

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

  const handlePointDrag = (index: number, newPosition: [number, number]) => {
    const newCoordinates = [...coordinates];
    newCoordinates[index] = newPosition;
    setCoordinates(newCoordinates);
    
    if (newCoordinates.length >= 3) {
      const latSum = newCoordinates.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = newCoordinates.reduce((sum, coord) => sum + coord[1], 0);
      const center = {
        lat: latSum / newCoordinates.length,
        lng: lngSum / newCoordinates.length
      };
      
      onBoundaryComplete(newCoordinates, center);
    }
  };

  const handlePointDoubleClick = (index: number) => {
    if (coordinates.length <= 3) return; // Don't allow deletion if we have minimum points
    
    const newCoordinates = coordinates.filter((_, i) => i !== index);
    setCoordinates(newCoordinates);
    
    if (newCoordinates.length >= 3) {
      const latSum = newCoordinates.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = newCoordinates.reduce((sum, coord) => sum + coord[1], 0);
      const center = {
        lat: latSum / newCoordinates.length,
        lng: lngSum / newCoordinates.length
      };
      
      onBoundaryComplete(newCoordinates, center);
    }
  };

  return (
    <div className={className} style={{ position: 'relative', zIndex: 1, minHeight: '400px' }}>
      <div className="mb-3 flex justify-between items-center">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <MapPin className="h-4 w-4" />
          <span>Punkter: {coordinates.length}</span>
          {coordinates.length >= 3 && (
            <span className="text-green-600 font-medium">✓ Gräns klar</span>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={getCurrentLocation}
            disabled={isLoadingLocation}
          >
            <Navigation className="h-4 w-4 mr-1" />
            {isLoadingLocation ? "Söker..." : "Hitta min plats"}
          </Button>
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
      
      <div className="relative w-full property-boundary-map" style={{ height: '350px', zIndex: 1 }}>
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          style={{ height: '100%', width: '100%', zIndex: 1 }}
          className="rounded-lg border leaflet-container"
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          
          <MapEvents onMapClick={handleMapClick} />
          <MapCenterController center={mapCenter} zoom={mapZoom} />
          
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
          
          {/* Show draggable points for editing existing boundaries */}
          {editMode && coordinates.map((coord, index) => (
            <DraggableBoundaryPoint
              key={`point-${index}`}
              position={coord as [number, number]}
              index={index}
              onDragEnd={handlePointDrag}
              onDoubleClick={handlePointDoubleClick}
            />
          ))}
        </MapContainer>
      </div>
      
      <div className="mt-3 text-xs text-gray-500">
        {editMode ? (
          <>
            Dra orange punkter för att flytta gränser. Dubbelklicka på en punkt för att ta bort den (minst 3 punkter krävs).
            <br />
            Klicka på kartan för att lägga till nya punkter.
          </>
        ) : (
          "Klicka på kartan för att lägga till punkter. Minst 3 punkter krävs för att skapa en gräns."
        )}
      </div>
    </div>
  );
}