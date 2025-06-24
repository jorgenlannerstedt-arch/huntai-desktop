import { useState, useCallback, useEffect, useRef } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Polygon, Marker, Polyline, useMap } from "react-leaflet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Eye, EyeOff, Plus, X } from "lucide-react";

// All useState hooks are declared at the top level - no conditional hooks
export default function PropertyBoundaryDrawerStable({ 
  onBoundaryComplete, 
  className = "",
  initialBoundary = [],
  editMode = false,
  onAddHuntingArea = () => {},
  showAddAreaButton = false,
  propertyBoundary = [],
  initialCenter,
  existingAreas = [],
  onAreaUpdate = () => {},
  huntingStands = [],
  onStandUpdate = () => {},
  onStandDelete = () => {},
  onStandAdd = () => {},
  onStandClick = () => {},
  onStandEdit = () => {},
  huntingStandSearch = "",
  onHuntingStandSearchChange = () => {},
  showStandNames = false,
  onShowStandNamesChange = () => {},
  onAreaAdd = () => {},
  onPassAdd = () => {}
}: any) {
  // All hooks declared at the top level
  const [coordinates, setCoordinates] = useState<number[][]>(initialBoundary);
  const [mapCenter, setMapCenter] = useState<[number, number]>([59.3293, 18.0686]);
  const [mapZoom, setMapZoom] = useState(12);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [editingStandId, setEditingStandId] = useState<number | null>(null);
  const [draggingStandId, setDraggingStandId] = useState<number | null>(null);
  const [isAddingStand, setIsAddingStand] = useState(false);
  const [isAddingArea, setIsAddingArea] = useState(false);
  const [isAddingPass, setIsAddingPass] = useState(false);
  const [newAreaCoordinates, setNewAreaCoordinates] = useState<[number, number][]>([]);
  const [newAreaName, setNewAreaName] = useState("");
  const [newPassName, setNewPassName] = useState("");
  const [newPassDescription, setNewPassDescription] = useState("");
  const [showPropertyBoundary, setShowPropertyBoundary] = useState(true);
  const [showAreas, setShowAreas] = useState(false);
  const [showStands, setShowStands] = useState(false);

  // Initialize map center effect
  useEffect(() => {
    if (propertyBoundary && Array.isArray(propertyBoundary) && propertyBoundary.length > 0) {
      const latSum = propertyBoundary.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = propertyBoundary.reduce((sum, coord) => sum + coord[1], 0);
      const center: [number, number] = [latSum / propertyBoundary.length, lngSum / propertyBoundary.length];
      setMapCenter(center);
      setMapZoom(12);
    } else if (initialCenter) {
      setMapCenter(initialCenter);
      setMapZoom(15);
    }
  }, []);

  const handleMapClick = useCallback((e: any) => {
    const { lat, lng } = e.latlng;
    
    if (isAddingStand) {
      onStandAdd({ lat, lng });
      setIsAddingStand(false);
      return;
    }
    
    if (isAddingArea) {
      setNewAreaCoordinates(prev => [...prev, [lat, lng]]);
      return;
    }
    
    if (isAddingPass) {
      if (newPassName.trim()) {
        onPassAdd({
          name: newPassName,
          latitude: lat,
          longitude: lng,
          description: newPassDescription
        });
        setIsAddingPass(false);
        setNewPassName("");
        setNewPassDescription("");
      }
      return;
    }
    
    if (!isAddingStand && !isAddingArea && !isAddingPass) {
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
    }
  }, [coordinates, onBoundaryComplete, isAddingStand, isAddingArea, isAddingPass, newPassName, newPassDescription, onStandAdd, onPassAdd]);

  const clearCoordinates = () => {
    setCoordinates([]);
    onBoundaryComplete([], { lat: 0, lng: 0 });
  };

  // MapEvents component
  function MapEvents() {
    const map = useMap();
    
    useEffect(() => {
      const onClick = (e: any) => {
        handleMapClick(e);
      };
      
      map.on('click', onClick);
      return () => {
        map.off('click', onClick);
      };
    }, [map, handleMapClick]);
    
    return null;
  }

  return (
    <div className={`w-full h-full ${className}`}>
      <div className="h-full w-full border border-gray-300 rounded-lg overflow-hidden">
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
          
          <MapEvents />
          
          {/* Property boundary */}
          {showPropertyBoundary && propertyBoundary && propertyBoundary.length > 0 && (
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
          
          {/* Current drawing boundary */}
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
          {showAreas && existingAreas?.map((area: any) => (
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
          
          {/* Hunting stands */}
          {showStands && huntingStands?.filter((stand: any) => 
            huntingStandSearch === "" || 
            stand.name.toLowerCase().includes(huntingStandSearch.toLowerCase())
          ).map((stand: any) => (
            <Marker
              key={stand.id}
              position={[stand.latitude, stand.longitude]}
              eventHandlers={{
                click: () => onStandClick(stand),
                dragend: (e) => {
                  const newPos = e.target.getLatLng();
                  onStandUpdate(stand.id, { lat: newPos.lat, lng: newPos.lng });
                }
              }}
            />
          ))}
        </MapContainer>
      </div>
      
      <div className="mt-3 flex justify-between items-center">
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowPropertyBoundary(!showPropertyBoundary)}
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
        </div>
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={clearCoordinates}
        >
          <X className="h-4 w-4 mr-1" />
          Rensa
        </Button>
      </div>
    </div>
  );
}