import { useState } from "react";
import { MapContainer, TileLayer, Polygon, useMapEvents, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Button } from "@/components/ui/button";
import { RotateCcw, Maximize2, Eye, EyeOff, Plus } from "lucide-react";

interface MinimalMapProps {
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
}

function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// Fix for Leaflet default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function MinimalMap({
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
}: MinimalMapProps) {
  // Always exactly 6 hooks - never changes
  const [coordinates, setCoordinates] = useState<number[][]>(initialBoundary);
  const [mapCenter] = useState<[number, number]>(initialCenter || [59.3293, 18.0686]);
  const [mapZoom] = useState(12);
  const [showBoundary, setShowBoundary] = useState(true);
  const [showAreas, setShowAreas] = useState(false);
  const [showStands, setShowStands] = useState(false);

  const handleMapClick = (lat: number, lng: number) => {
    if (!editMode) return;
    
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
  };

  const clearCoordinates = () => {
    setCoordinates([]);
    onBoundaryComplete([], { lat: 0, lng: 0 });
  };

  const toggleFullscreen = () => {
    const mapContainer = document.getElementById('minimal-map-container');
    if (!mapContainer) return;
    
    if (mapContainer.classList.contains('fullscreen-active')) {
      mapContainer.classList.remove('fullscreen-active');
      document.body.style.overflow = '';
    } else {
      mapContainer.classList.add('fullscreen-active');
      document.body.style.overflow = 'hidden';
    }
    
    setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 300);
  };

  return (
    <div id="minimal-map-container" className={`w-full h-full ${className}`}>
      <div className="mb-3 flex gap-2 justify-between">
        <div className="flex gap-2 flex-wrap">
          <Button
            type="button"
            variant={showBoundary ? "default" : "outline"}
            size="sm"
            onClick={() => setShowBoundary(!showBoundary)}
          >
            {showBoundary ? <Eye className="h-4 w-4 mr-1" /> : <EyeOff className="h-4 w-4 mr-1" />}
            Gränser
          </Button>
          
          <Button
            type="button"
            variant={showAreas ? "default" : "outline"}
            size="sm"
            onClick={() => setShowAreas(!showAreas)}
          >
            {showAreas ? <Eye className="h-4 w-4 mr-1" /> : <EyeOff className="h-4 w-4 mr-1" />}
            Områden
          </Button>
          
          <Button
            type="button"
            variant={showStands ? "default" : "outline"}
            size="sm"
            onClick={() => setShowStands(!showStands)}
          >
            {showStands ? <Eye className="h-4 w-4 mr-1" /> : <EyeOff className="h-4 w-4 mr-1" />}
            Pass
          </Button>
          
          {showAddAreaButton && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onAddHuntingArea}
            >
              <Plus className="h-4 w-4 mr-1" />
              Område
            </Button>
          )}
          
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
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={toggleFullscreen}
        >
          <Maximize2 className="h-4 w-4 mr-1" />
          <span className="fullscreen-toggle-text">Fullskärm</span>
        </Button>
      </div>

      <div className="map-wrapper relative w-full h-full border rounded-lg overflow-hidden">
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          style={{ height: "100%", width: "100%" }}
          zoomControl={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          <MapClickHandler onMapClick={handleMapClick} />
          
          {/* Property boundary */}
          {showBoundary && propertyBoundary && propertyBoundary.length > 0 && (
            <Polygon
              positions={propertyBoundary as [number, number][]}
              pathOptions={{
                color: "#22c55e",
                fillColor: "#22c55e",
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
                color: "#3b82f6",
                fillColor: "#3b82f6",
                fillOpacity: 0.1,
                weight: 2
              }}
            />
          ))}
          
          {/* Hunting stands */}
          {showStands && huntingStands.map((stand: any) => (
            <Marker
              key={stand.id}
              position={[stand.latitude, stand.longitude]}
            />
          ))}
        </MapContainer>
      </div>
      
      <style>{`
        #minimal-map-container.fullscreen-active {
          position: fixed !important;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 9999;
          background: white;
          padding: 1rem;
        }
        
        #minimal-map-container.fullscreen-active .map-wrapper {
          height: calc(100vh - 120px) !important;
        }
        
        #minimal-map-container.fullscreen-active .fullscreen-toggle-text::before {
          content: "Stäng ";
        }
      `}</style>
    </div>
  );
}