import { useState, useRef } from "react";
import { MapContainer, TileLayer, Polygon, useMapEvents, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RotateCcw, Maximize2, Eye, EyeOff, Plus, Search, MapPin } from "lucide-react";

interface StableMapProps {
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

export default function StableMap(props: StableMapProps) {
  // EXACTLY 8 hooks - NEVER CHANGES regardless of props or conditions
  const hook1 = useState<number[][]>(props.initialBoundary || []);
  const hook2 = useState<[number, number]>(props.initialCenter || [59.3293, 18.0686]);
  const hook3 = useState(12);
  const hook4 = useState(true);
  const hook5 = useState(false);
  const hook6 = useState(false);
  const hook7 = useState("");
  const hook8 = useRef<any>(null);

  const [coordinates, setCoordinates] = hook1;
  const [mapCenter, setMapCenter] = hook2;
  const [mapZoom, setMapZoom] = hook3;
  const [showBoundary, setShowBoundary] = hook4;
  const [showAreas, setShowAreas] = hook5;
  const [showStands, setShowStands] = hook6;
  const [searchQuery, setSearchQuery] = hook7;
  const mapRef = hook8;

  const handleMapClick = (lat: number, lng: number) => {
    if (!props.editMode) return;
    
    const newCoordinates = [...coordinates, [lat, lng]];
    setCoordinates(newCoordinates);
    
    if (newCoordinates.length >= 3) {
      const latSum = newCoordinates.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = newCoordinates.reduce((sum, coord) => sum + coord[1], 0);
      const center = {
        lat: latSum / newCoordinates.length,
        lng: lngSum / newCoordinates.length
      };
      props.onBoundaryComplete(newCoordinates, center);
    }
  };

  const clearCoordinates = () => {
    setCoordinates([]);
    props.onBoundaryComplete([], { lat: 0, lng: 0 });
  };

  // Search functionality
  const searchLocation = async () => {
    if (!searchQuery.trim()) return;
    
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&countrycodes=se&limit=5`);
      const results = await response.json();
      
      if (results && results.length > 0) {
        const result = results[0];
        const lat = parseFloat(result.lat);
        const lng = parseFloat(result.lon);
        
        setMapCenter([lat, lng]);
        setMapZoom(15);
        
        // Center the map on the found location
        if (mapRef.current) {
          mapRef.current.setView([lat, lng], 15);
        }
      } else {
        alert('Ingen plats hittades. Försök med en annan sökterm.');
      }
    } catch (error) {
      console.error('Search error:', error);
      alert('Fel vid sökning. Försök igen.');
    }
  };

  const toggleFullscreen = () => {
    const mapContainer = document.getElementById('stable-map-container');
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
    <div id="stable-map-container" className={`w-full h-full ${props.className || ""}`}>
      <div className="mb-3 space-y-3">
        {/* Search Bar */}
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="Sök plats (t.ex. Stockholm, Göteborg, Malmö)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && searchLocation()}
            className="flex-1"
          />
          <Button
            type="button"
            variant="outline"
            onClick={searchLocation}
            disabled={!searchQuery.trim()}
          >
            <Search className="h-4 w-4 mr-1" />
            Sök
          </Button>
        </div>
        
        <div className="flex gap-2 justify-between">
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
          
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={clearCoordinates}
          >
            <RotateCcw className="h-4 w-4 mr-1" />
            Rensa
          </Button>
          
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={props.onAddHuntingArea || (() => {})}
            style={{ display: props.showAddAreaButton ? 'flex' : 'none' }}
          >
            <Plus className="h-4 w-4 mr-1" />
            Område
          </Button>
        </div>
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={toggleFullscreen}
          style={{ display: props.enableFullscreen === false ? 'none' : 'flex' }}
        >
          <Maximize2 className="h-4 w-4 mr-1" />
          <span className="fullscreen-toggle-text">Fullskärm</span>
        </Button>
        </div>
      </div>

      <div className="map-wrapper relative w-full h-full border rounded-lg overflow-hidden">
        <MapContainer
          ref={mapRef}
          center={mapCenter}
          zoom={mapZoom}
          style={{ height: "100%", width: "100%", minHeight: "300px" }}
          zoomControl={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          <MapClickHandler onMapClick={handleMapClick} />
          
          <Polygon
            positions={(showBoundary && props.propertyBoundary && props.propertyBoundary.length > 0) ? props.propertyBoundary as [number, number][] : []}
            pathOptions={{
              color: "#22c55e",
              fillColor: "#22c55e",
              fillOpacity: 0.1,
              weight: 2
            }}
          />
          
          <Polygon
            positions={coordinates.length > 0 ? coordinates as [number, number][] : []}
            pathOptions={{
              color: "#f97316",
              fillColor: "#f97316",
              fillOpacity: 0.2,
              weight: 3
            }}
          />
          
          {showAreas && (props.existingAreas || []).map((area: any) => (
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
          
          {showStands && (props.huntingStands || []).map((stand: any) => (
            <Marker
              key={stand.id}
              position={[stand.latitude, stand.longitude]}
            />
          ))}
        </MapContainer>
      </div>
      
      <style>{`
        #stable-map-container.fullscreen-active {
          position: fixed !important;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 9999;
          background: white;
          padding: 1rem;
          width: 100vw !important;
          height: 100vh !important;
        }
        
        #stable-map-container.fullscreen-active .map-wrapper {
          height: calc(100vh - 150px) !important;
          width: 100% !important;
        }
        
        #stable-map-container.fullscreen-active .fullscreen-toggle-text::before {
          content: "Stäng ";
        }
      `}</style>
    </div>
  );
}