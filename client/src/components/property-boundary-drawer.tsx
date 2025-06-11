import { useEffect, useState } from "react";
import { MapContainer, TileLayer, useMapEvents, Polygon, Marker, useMap } from "react-leaflet";
import L from "leaflet";
import { Button } from "@/components/ui/button";
import { Trash2, RotateCcw, MapPin } from "lucide-react";
import "leaflet/dist/leaflet.css";

interface PropertyBoundaryDrawerProps {
  onBoundaryComplete: (coordinates: number[][], center: { lat: number; lng: number }) => void;
  className?: string;
  initialBoundary?: number[][];
}

function MapEvents({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function LocationFinder({ onLocationFound }: { onLocationFound: (lat: number, lng: number) => void }) {
  const map = useMap();

  const findLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          map.setView([lat, lng], 15);
          onLocationFound(lat, lng);
        },
        (error) => {
          console.error("Error getting location:", error);
          alert("Kunde inte hämta din position. Kontrollera att platsåtkomst är aktiverat.");
        }
      );
    } else {
      alert("Geolocation stöds inte av din webbläsare.");
    }
  };

  useEffect(() => {
    // Store the find location function on the map instance so it can be called from outside
    (map as any).findUserLocation = findLocation;
  }, [map]);

  return null;
}

export default function PropertyBoundaryDrawer({ 
  onBoundaryComplete, 
  className = "",
  initialBoundary = []
}: PropertyBoundaryDrawerProps) {
  const [coordinates, setCoordinates] = useState<number[][]>(initialBoundary);
  const [mapCenter, setMapCenter] = useState<[number, number]>([59.3293, 18.0686]); // Stockholm default
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [mapRef, setMapRef] = useState<any>(null);
  
  useEffect(() => {
    if (initialBoundary.length > 0) {
      setCoordinates(initialBoundary);
      // Set map center to polygon center
      const center = calculatePolygonCenter(initialBoundary);
      setMapCenter([center.lat, center.lng]);
    }
  }, [initialBoundary]);

  const handleMapClick = (lat: number, lng: number) => {
    const newCoordinates = [...coordinates, [lat, lng]];
    setCoordinates(newCoordinates);

    // Notify parent component
    if (newCoordinates.length >= 3) {
      const center = calculatePolygonCenter(newCoordinates);
      onBoundaryComplete(newCoordinates, center);
    }
  };

  const calculatePolygonCenter = (coords: number[][]): { lat: number; lng: number } => {
    let latSum = 0;
    let lngSum = 0;
    
    coords.forEach(coord => {
      latSum += coord[0];
      lngSum += coord[1];
    });

    return {
      lat: latSum / coords.length,
      lng: lngSum / coords.length,
    };
  };

  const clearPolygon = () => {
    setCoordinates([]);
  };

  const resetToInitial = () => {
    if (initialBoundary.length > 0) {
      setCoordinates(initialBoundary);
      const center = calculatePolygonCenter(initialBoundary);
      setMapCenter([center.lat, center.lng]);
      onBoundaryComplete(initialBoundary, center);
    } else {
      clearPolygon();
    }
  };

  const undoLastPoint = () => {
    if (coordinates.length > 0) {
      const newCoordinates = coordinates.slice(0, -1);
      setCoordinates(newCoordinates);
      
      if (newCoordinates.length >= 3) {
        const center = calculatePolygonCenter(newCoordinates);
        onBoundaryComplete(newCoordinates, center);
      }
    }
  };

  const handleLocationFound = (lat: number, lng: number) => {
    setUserLocation([lat, lng]);
    setMapCenter([lat, lng]);
  };

  const findMyLocation = () => {
    if (mapRef?.findUserLocation) {
      mapRef.findUserLocation();
    }
  };

  // Convert coordinates to Leaflet format [lat, lng]
  const polygonPositions = coordinates.map(coord => [coord[0], coord[1]] as [number, number]);

  return (
    <div className={`relative ${className}`}>
      <MapContainer
        center={mapCenter}
        zoom={13}
        className="w-full h-full rounded-lg"
        style={{ height: '100%', minHeight: '400px' }}
        ref={setMapRef}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        
        <MapEvents onMapClick={handleMapClick} />
        <LocationFinder onLocationFound={handleLocationFound} />
        
        {/* Show individual markers for each point */}
        {coordinates.map((coord, index) => (
          <Marker
            key={index}
            position={[coord[0], coord[1]]}
            icon={L.divIcon({
              className: 'custom-marker',
              html: `<div style="background: #FF6B35; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
              iconSize: [12, 12],
              iconAnchor: [6, 6],
            })}
          />
        ))}
        
        {/* Show user location marker */}
        {userLocation && (
          <Marker
            position={userLocation}
            icon={L.divIcon({
              className: 'user-location-marker',
              html: `<div style="background: #2563eb; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 8px rgba(37,99,235,0.5); animation: pulse 2s infinite;"></div>`,
              iconSize: [16, 16],
              iconAnchor: [8, 8],
            })}
          />
        )}
        
        {/* Show polygon when we have at least 3 points */}
        {coordinates.length >= 3 && (
          <Polygon
            positions={polygonPositions}
            pathOptions={{
              color: '#FF6B35',
              weight: 3,
              opacity: 0.8,
              fillColor: '#FF6B35',
              fillOpacity: 0.2,
            }}
          />
        )}
      </MapContainer>
      
      {/* Control buttons */}
      <div className="absolute top-4 right-4 flex flex-col gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={findMyLocation}
          className="bg-white hover:bg-gray-100 shadow-md"
          title="Hitta min plats"
        >
          <MapPin className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={undoLastPoint}
          disabled={coordinates.length === 0}
          className="bg-white hover:bg-gray-100 shadow-md"
          title="Ångra senaste punkt"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={clearPolygon}
          disabled={coordinates.length === 0}
          className="bg-white hover:bg-gray-100 shadow-md"
          title="Rensa alla punkter"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {/* Instructions panel */}
      <div className="absolute bottom-4 left-4 bg-white dark:bg-gray-800 p-3 rounded-lg shadow-md">
        <div className="text-sm">
          <div className="font-medium text-gray-900 dark:text-white">
            Ritinstruktioner
          </div>
          <div className="text-gray-600 dark:text-gray-300 mt-1">
            • Klicka på kartan för att lägga till punkter
            • Minst 3 punkter krävs
            • Orange markeringar visar gränspunkter
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Punkter: {coordinates.length}
          </div>
        </div>
      </div>
    </div>
  );
}