import { useState, useCallback, useEffect } from "react";
import { MapContainer, TileLayer, Polygon, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "./simple-map.css";
import { Button } from "@/components/ui/button";
import { Eye, RotateCcw, Maximize2, Minimize2 } from "lucide-react";

interface SimpleMapProps {
  onBoundaryComplete: (coordinates: number[][], center: { lat: number; lng: number }) => void;
  className?: string;
  initialBoundary?: number[][];
  propertyBoundary?: number[][];
  initialCenter?: [number, number];
  editMode?: boolean;
  showAddAreaButton?: boolean;
  onAddHuntingArea?: () => void;
  existingAreas?: any[];
  huntingStands?: any[];
  enableFullscreen?: boolean;
  [key: string]: any;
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
    if (map && center) {
      map.setView(center, zoom);
    }
  }, [map, center, zoom]);
  
  return null;
}

export default function SimpleMap({
  onBoundaryComplete,
  className = "",
  initialBoundary = [],
  propertyBoundary = [],
  initialCenter,
  editMode = false,
  showAddAreaButton = false,
  onAddHuntingArea = () => {},
  existingAreas = [],
  huntingStands = [],
  enableFullscreen = true,
  ...props
}: SimpleMapProps) {
  // Fixed number of hooks - always the same
  const [coordinates, setCoordinates] = useState<number[][]>(initialBoundary);
  const [mapCenter, setMapCenter] = useState<[number, number]>([59.3293, 18.0686]);
  const [mapZoom, setMapZoom] = useState(12);
  const [showBoundary, setShowBoundary] = useState(true);
  const [showAreas, setShowAreas] = useState(false);
  const [showStands, setShowStands] = useState(false);

  // Initialize map center
  useEffect(() => {
    if (propertyBoundary && propertyBoundary.length > 0) {
      const latSum = propertyBoundary.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = propertyBoundary.reduce((sum, coord) => sum + coord[1], 0);
      setMapCenter([latSum / propertyBoundary.length, lngSum / propertyBoundary.length]);
      setMapZoom(12);
    } else if (initialCenter) {
      setMapCenter(initialCenter);
      setMapZoom(15);
    }
  }, []);

  const handleMapClick = useCallback((lat: number, lng: number) => {
    const newCoordinates = [...coordinates, [lat, lng]];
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
  }, [coordinates, onBoundaryComplete]);

  const clearCoordinates = useCallback(() => {
    setCoordinates([]);
    onBoundaryComplete([], { lat: 0, lng: 0 });
  }, [onBoundaryComplete]);

  const toggleFullscreen = useCallback(() => {
    const mapContainer = document.getElementById('simple-map-container');
    if (!mapContainer) return;
    
    if (mapContainer.classList.contains('fullscreen-active')) {
      // Exit fullscreen
      mapContainer.classList.remove('fullscreen-active');
      document.body.style.overflow = '';
    } else {
      // Enter fullscreen
      mapContainer.classList.add('fullscreen-active');
      document.body.style.overflow = 'hidden';
    }
    
    // Trigger map resize after transition
    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 300);
  }, []);

  return (
    <div id="simple-map-container" className={`w-full h-full ${className}`}>
      {/* Simple controls */}
      <div className="mb-3 flex gap-2 justify-between">
        <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowBoundary(!showBoundary)}
        >
          <Eye className="h-4 w-4 mr-1" />
          Gränser
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowAreas(!showAreas)}
        >
          <Eye className="h-4 w-4 mr-1" />
          Områden
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowStands(!showStands)}
        >
          <Eye className="h-4 w-4 mr-1" />
          Pass
        </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={clearCoordinates}
          >
            <RotateCcw className="h-4 w-4 mr-1" />
            Rensa
          </Button>
        </div>
        
        {/* Fullscreen toggle */}
        {enableFullscreen && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleFullscreen}
          >
            <>
              <Maximize2 className="h-4 w-4 mr-1" />
              <Minimize2 className="h-4 w-4 mr-1" />
              <span className="fullscreen-toggle-text">Fullskärm</span>
            </>
          </Button>
        )}
      </div>

      {/* Map */}
      <div className="map-wrapper relative w-full h-full border rounded-lg overflow-hidden">
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          style={{ height: "100%", width: "100%" }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          <MapCenterController center={mapCenter} zoom={mapZoom} />
          <MapEvents onMapClick={handleMapClick} />
          
          {/* Property boundary */}
          {showBoundary && propertyBoundary && propertyBoundary.length > 0 && (
            <Polygon
              positions={propertyBoundary as [number, number][]}
              pathOptions={{
                color: "#10b981",
                fillColor: "#10b981",
                fillOpacity: 0.1,
                weight: 2
              }}
            />
          )}
          
          {/* Current drawing */}
          {coordinates.length > 0 && (
            <Polygon
              positions={coordinates as [number, number][]}
              pathOptions={{
                color: "#f97316",
                fillColor: "#f97316",
                fillOpacity: 0.2,
                weight: 3
              }}
            />
          )}
          
          {/* Existing areas */}
          {showAreas && existingAreas.map((area: any) => (
            <Polygon
              key={area.id}
              positions={area.boundaryCoordinates as [number, number][]}
              pathOptions={{
                color: "#8b5cf6",
                fillColor: "#8b5cf6",
                fillOpacity: 0.15,
                weight: 2
              }}
            />
          ))}
        </MapContainer>
      </div>
      

    </div>
  );
}