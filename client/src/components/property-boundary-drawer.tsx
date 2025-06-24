import { useState, useCallback, useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Polygon, useMapEvents, useMap, Marker, Polyline, Tooltip as LeafletTooltip, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { MapPin, Trash2, RotateCcw, Navigation, Plus, Edit } from "lucide-react";

interface PropertyBoundaryDrawerProps {
  onBoundaryComplete: (coordinates: number[][], center: { lat: number; lng: number }) => void;
  className?: string;
  initialBoundary?: number[][];
  editMode?: boolean;
  onAddHuntingArea?: () => void;
  showAddAreaButton?: boolean;
  propertyBoundary?: number[][];
  initialCenter?: [number, number];
  existingAreas?: Array<{
    id: number;
    name: string;
    boundaryCoordinates: number[][];
    centerLatitude: number;
    centerLongitude: number;
  }>;
  onAreaUpdate?: (areaId: number, newBoundary: number[][]) => void;
  huntingStands?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    standType: string;
    description?: string;
  }>;
  onStandUpdate?: (standId: number, newPosition: { lat: number; lng: number }) => void;
  onStandDelete?: (standId: number) => void;
  onStandAdd?: (position: { lat: number; lng: number }) => void;
  onStandClick?: (stand: any) => void;
  onStandEdit?: (stand: any) => void;
  huntingStandSearch?: string;
  onHuntingStandSearchChange?: (search: string) => void;
  showStandNames?: boolean;
  onShowStandNamesChange?: (show: boolean) => void;
  onAreaAdd?: (areaData: { name: string; coordinates: number[][]; center: { lat: number; lng: number } }) => void;
  onPassAdd?: (passData: { name: string; latitude: number; longitude: number; description?: string }) => void;
}

function MapEvents({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      e.originalEvent.preventDefault();
      e.originalEvent.stopPropagation();
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function MapCenterController({ center, zoom, shouldUpdate }: { center: [number, number]; zoom: number; shouldUpdate?: boolean }) {
  const map = useMap();
  const [hasInitialized, setHasInitialized] = useState(false);
  
  useEffect(() => {
    if (shouldUpdate !== false && !hasInitialized && map) {
      // Only update on initial load, not on every change
      const timeoutId = setTimeout(() => {
        try {
          map.setView(center, zoom);
          map.invalidateSize();
          setHasInitialized(true);
        } catch (error) {
          console.warn('Error setting map view:', error);
        }
      }, 100);
      
      return () => clearTimeout(timeoutId);
    }
  }, [map, center, zoom, shouldUpdate, hasInitialized]);
  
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

// Create midpoint icon for adding points between existing ones
const createMidpointIcon = () => {
  return L.divIcon({
    className: 'midpoint-marker',
    html: `<div style="
      width: 8px;
      height: 8px;
      background: rgba(249, 115, 22, 0.6);
      border: 2px solid white;
      border-radius: 50%;
      box-shadow: 0 1px 4px rgba(0,0,0,0.2);
      cursor: pointer;
    "></div>`,
    iconSize: [12, 12],
    iconAnchor: [6, 6],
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

// Midpoint marker for adding points between existing ones
function MidpointMarker({ 
  position, 
  onInsert 
}: { 
  position: [number, number];
  onInsert: () => void;
}) {
  const eventHandlers = {
    click() {
      onInsert();
    }
  };

  return (
    <Marker
      position={position}
      icon={createMidpointIcon()}
      eventHandlers={eventHandlers}
    />
  );
}

export default function PropertyBoundaryDrawer({ 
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
}: PropertyBoundaryDrawerProps) {
  // All state hooks declared at the same time to ensure consistent order
  const stateHooks = useMemo(() => {
    return {
      coordinates: useState<number[][]>(initialBoundary),
      mapCenter: useState<[number, number]>([59.3293, 18.0686]),
      mapZoom: useState(12),
      userLocation: useState<[number, number] | null>(null),
      isLoadingLocation: useState(false),
      editingStandId: useState<number | null>(null),
      draggingStandId: useState<number | null>(null),
      isAddingStand: useState(false),
      isAddingArea: useState(false),
      isAddingPass: useState(false),
      newAreaCoordinates: useState<[number, number][]>([]),
      newAreaName: useState(""),
      newPassName: useState(""),
      newPassDescription: useState(""),
      showPropertyBoundary: useState(true),
      showAreas: useState(false),
      showStands: useState(false)
    };
  }, []);

  const [coordinates, setCoordinates] = stateHooks.coordinates;
  const [mapCenter, setMapCenter] = stateHooks.mapCenter;
  const [mapZoom, setMapZoom] = stateHooks.mapZoom;
  const [userLocation, setUserLocation] = stateHooks.userLocation;
  const [isLoadingLocation, setIsLoadingLocation] = stateHooks.isLoadingLocation;
  const [editingStandId, setEditingStandId] = stateHooks.editingStandId;
  const [draggingStandId, setDraggingStandId] = stateHooks.draggingStandId;
  const [isAddingStand, setIsAddingStand] = stateHooks.isAddingStand;
  const [isAddingArea, setIsAddingArea] = stateHooks.isAddingArea;
  const [isAddingPass, setIsAddingPass] = stateHooks.isAddingPass;
  const [newAreaCoordinates, setNewAreaCoordinates] = stateHooks.newAreaCoordinates;
  const [newAreaName, setNewAreaName] = stateHooks.newAreaName;
  const [newPassName, setNewPassName] = stateHooks.newPassName;
  const [newPassDescription, setNewPassDescription] = stateHooks.newPassDescription;
  const [showPropertyBoundary, setShowPropertyBoundary] = stateHooks.showPropertyBoundary;
  const [showAreas, setShowAreas] = stateHooks.showAreas;
  const [showStands, setShowStands] = stateHooks.showStands;

  // Set initial map center and zoom - run only once on mount
  useEffect(() => {
    let hasSetLocation = false;
    
    // Priority 1: Use property boundary if available
    if (propertyBoundary && Array.isArray(propertyBoundary) && propertyBoundary.length > 0) {
      const latSum = propertyBoundary.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = propertyBoundary.reduce((sum, coord) => sum + coord[1], 0);
      const center: [number, number] = [
        latSum / propertyBoundary.length,
        lngSum / propertyBoundary.length
      ];
      
      console.log('Using property boundary center:', center);
      setMapCenter(center);
      
      // Calculate appropriate zoom level based on boundary size
      const lats = propertyBoundary.map(coord => coord[0]);
      const lngs = propertyBoundary.map(coord => coord[1]);
      const latDiff = Math.max(...lats) - Math.min(...lats);
      const lngDiff = Math.max(...lngs) - Math.min(...lngs);
      const maxDiff = Math.max(latDiff, lngDiff);
      
      let zoom = 12;
      if (maxDiff > 0.1) zoom = 8;
      else if (maxDiff > 0.05) zoom = 9;
      else if (maxDiff > 0.02) zoom = 10;
      else if (maxDiff > 0.01) zoom = 11;
      else zoom = 12;
      
      console.log('Setting zoom level based on property boundary:', zoom);
      setMapZoom(zoom);
      hasSetLocation = true;
    }
    // Priority 2: Use initial boundary coordinates if editing
    else if (initialBoundary && Array.isArray(initialBoundary) && initialBoundary.length > 0) {
      setCoordinates(initialBoundary);
      
      const latSum = initialBoundary.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = initialBoundary.reduce((sum, coord) => sum + coord[1], 0);
      const center: [number, number] = [
        latSum / initialBoundary.length,
        lngSum / initialBoundary.length
      ];
      
      console.log('Using initial boundary center:', center);
      setMapCenter(center);
      setMapZoom(12);
      hasSetLocation = true;
    }
    // Priority 3: Use provided initial center
    else if (initialCenter && initialCenter[0] !== 59.3293 && initialCenter[1] !== 18.0686) {
      console.log('Using provided initial center:', initialCenter);
      setMapCenter(initialCenter);
      setMapZoom(12);
      hasSetLocation = true;
    }
    
    // Priority 4: Get user location for new properties (only if no other location was set)
    if (!hasSetLocation && !editMode) {
      console.log('No boundary or center found, getting user location for new property');
      getCurrentLocation();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const getCurrentLocation = useCallback(() => {
    setIsLoadingLocation(true);
    
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const newCenter: [number, number] = [lat, lng];
          
          setUserLocation(newCenter);
          setMapCenter(newCenter);
          setMapZoom(15); // Zoom in closer for new properties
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
      console.warn("Geolocation not supported");
      setIsLoadingLocation(false);
    }
  }, []);



  const handleMapClick = useCallback((lat: number, lng: number) => {
    console.log('Map clicked at:', lat, lng, 'isAddingStand:', isAddingStand, 'isAddingArea:', isAddingArea, 'isAddingPass:', isAddingPass);
    
    if (isAddingStand) {
      console.log('Adding hunting stand at:', lat, lng);
      onStandAdd({ lat, lng });
      setIsAddingStand(false);
      return;
    }
    
    if (isAddingArea) {
      console.log('Adding point to area at:', lat, lng);
      setNewAreaCoordinates(prev => [...prev, [lat, lng]]);
      return;
    }
    
    if (isAddingPass) {
      console.log('Adding pass at:', lat, lng);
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
    
    // Allow boundary drawing in both edit mode and new property creation mode
    if (!isAddingStand && !isAddingArea && !isAddingPass) {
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
    }
  }, [coordinates, onBoundaryComplete, isAddingStand, isAddingArea, isAddingPass, newPassName, newPassDescription, editMode, onStandAdd, onPassAdd]);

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

  const handleInsertPoint = (afterIndex: number, newPoint: [number, number]) => {
    const newCoordinates = [...coordinates];
    newCoordinates.splice(afterIndex + 1, 0, newPoint);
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

  // Calculate midpoints between consecutive boundary points
  const getMidpoints = () => {
    if (coordinates.length < 2) return [];
    
    const midpoints: Array<{ position: [number, number]; afterIndex: number }> = [];
    
    for (let i = 0; i < coordinates.length; i++) {
      const current = coordinates[i];
      const next = coordinates[(i + 1) % coordinates.length]; // Loop back to first point
      
      const midLat = (current[0] + next[0]) / 2;
      const midLng = (current[1] + next[1]) / 2;
      
      midpoints.push({
        position: [midLat, midLng],
        afterIndex: i
      });
    }
    
    return midpoints;
  };

  return (
    <div className={className} style={{ position: 'relative', zIndex: 1, minHeight: '400px' }}>
      <div className="mb-3 flex justify-between items-center">
        <div className="flex items-center gap-2 text-sm text-gray-600">
        </div>
        <div className="flex gap-2">
          {!editMode && (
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
          )}

          {editMode && (
            <>
              <Button
                type="button"
                variant={isAddingArea ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  if (isAddingArea) {
                    // Save the area if we have enough points
                    if (newAreaCoordinates.length >= 3 && newAreaName.trim() && onAreaAdd) {
                      const latSum = newAreaCoordinates.reduce((sum, coord) => sum + coord[0], 0);
                      const lngSum = newAreaCoordinates.reduce((sum, coord) => sum + coord[1], 0);
                      const center = {
                        lat: latSum / newAreaCoordinates.length,
                        lng: lngSum / newAreaCoordinates.length
                      };
                      onAreaAdd({
                        name: newAreaName,
                        coordinates: newAreaCoordinates,
                        center
                      });
                      setNewAreaCoordinates([]);
                      setNewAreaName("");
                    }
                    setIsAddingArea(false);
                  } else {
                    setIsAddingArea(true);
                    setIsAddingStand(false);
                    setIsAddingPass(false);
                  }
                }}
                disabled={isAddingArea && (newAreaCoordinates.length < 3 || !newAreaName.trim())}
              >
                <Plus className="h-4 w-4 mr-1" />
                {isAddingArea ? 
                  (newAreaCoordinates.length >= 3 && newAreaName.trim() ? "Spara såt" : "Rita såt") : 
                  "Lägg till såt"}
              </Button>
              <Button
                type="button"
                variant={isAddingPass ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setIsAddingPass(!isAddingPass);
                  setIsAddingArea(false);
                  setIsAddingStand(false);
                }}
                disabled={isAddingPass && !newPassName.trim()}
              >
                <Plus className="h-4 w-4 mr-1" />
                {isAddingPass ? "Klicka för att placera pass" : "Lägg till pass"}
              </Button>
              <Button
                type="button"
                variant={isAddingStand ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setIsAddingStand(!isAddingStand);
                  setIsAddingArea(false);
                  setIsAddingPass(false);
                }}
              >
                <Plus className="h-4 w-4 mr-1" />
                {isAddingStand ? "Klicka för att lägga till pass" : "Lägg till jaktpass"}
              </Button>
            </>
          )}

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

          {editMode && (
            <>
              
              {/* Divider */}
              <div className="border-l border-gray-300 h-6 mx-3"></div>
              
              <div className="flex gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPropertyBoundary(!showPropertyBoundary)}
                  className={showPropertyBoundary ? "bg-orange-600 text-white hover:bg-orange-700 border-orange-600" : "border-orange-600 text-orange-600 hover:bg-orange-50"}
                >
                  Gränser
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAreas(!showAreas)}
                  className={showAreas ? "bg-orange-600 text-white hover:bg-orange-700 border-orange-600" : "border-orange-600 text-orange-600 hover:bg-orange-50"}
                >
                  Såtar
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowStands(!showStands)}
                  className={showStands ? "bg-orange-600 text-white hover:bg-orange-700 border-orange-600" : "border-orange-600 text-orange-600 hover:bg-orange-50"}
                >
                  Pass
                </Button>
              </div>
              {showStands && (
                <div className="ml-6 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs">Visa namn</span>
                    <Switch
                      checked={showStandNames}
                      onCheckedChange={onShowStandNamesChange}
                    />
                  </div>
                  <Input
                    placeholder={huntingStands && huntingStands.length > 0 ? "Sök jaktpass..." : "Inga jaktpass att söka"}
                    value={huntingStandSearch}
                    onChange={(e) => onHuntingStandSearchChange?.(e.target.value)}
                    className="h-8 text-xs"
                    disabled={!huntingStands || huntingStands.length === 0}
                  />
                  {huntingStands && huntingStands.length > 0 && huntingStandSearch && (
                    <div className="text-xs text-gray-500 mt-1">
                      {huntingStands.filter((stand: any) => 
                        stand.name.toLowerCase().includes(huntingStandSearch.toLowerCase()) ||
                        (stand.description && stand.description.toLowerCase().includes(huntingStandSearch.toLowerCase()))
                      ).length} av {huntingStands.length} pass
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      
      {/* Input fields for adding new areas and passes */}
      {(isAddingArea || isAddingPass) && (
        <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border">
          {isAddingArea && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Namn på såt:</label>
              <Input
                type="text"
                placeholder="Ange namn på såten..."
                value={newAreaName}
                onChange={(e) => setNewAreaName(e.target.value)}
                className="h-8"
              />
              <p className="text-xs text-gray-600">
                Klicka på kartan för att rita gränser. Minst 3 punkter krävs. ({newAreaCoordinates.length} punkter)
              </p>
            </div>
          )}
          {isAddingPass && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Namn på pass:</label>
              <Input
                type="text"
                placeholder="Ange namn på passet..."
                value={newPassName}
                onChange={(e) => setNewPassName(e.target.value)}
                className="h-8"
              />
              <label className="text-sm font-medium">Beskrivning (valfritt):</label>
              <Input
                type="text"
                placeholder="Beskrivning av passet..."
                value={newPassDescription}
                onChange={(e) => setNewPassDescription(e.target.value)}
                className="h-8"
              />
              <p className="text-xs text-gray-600">
                Klicka på kartan för att placera passet.
              </p>
            </div>
          )}
        </div>
      )}
      
      <div className="relative w-full property-boundary-map" style={{ height: '350px', zIndex: 1 }}>
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          style={{ height: '100%', width: '100%', zIndex: 1, cursor: 'crosshair' }}
          className="rounded-lg border leaflet-container"
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          
          <MapEvents onMapClick={handleMapClick} />
          <MapCenterController center={mapCenter} zoom={mapZoom} shouldUpdate={true} />
          
          {/* Show property boundary as reference if provided */}
          {showPropertyBoundary && propertyBoundary && propertyBoundary.length >= 3 && (
            <Polygon
              positions={propertyBoundary as [number, number][]}
              pathOptions={{
                color: '#f97316',
                weight: 2,
                opacity: 0.7,
                fillColor: '#f97316',
                fillOpacity: 0.1
              }}
            />
          )}
          
          {/* Show existing hunting areas */}
          {showAreas && existingAreas.map((area, index) => (
            <div key={`area-${area.id}`}>
              <Polygon
                positions={area.boundaryCoordinates as [number, number][]}
                pathOptions={{
                  color: '#f97316',
                  weight: 2,
                  opacity: 0.6,
                  fillColor: '#f97316',
                  fillOpacity: 0.15
                }}
              />
              {/* Show draggable points for existing areas in edit mode */}
              {editMode && showAreas && area.boundaryCoordinates.map((coord, pointIndex) => (
                <DraggableBoundaryPoint
                  key={`area-${area.id}-point-${pointIndex}`}
                  position={coord as [number, number]}
                  index={pointIndex}
                  onDragEnd={(pointIdx, newPosition) => {
                    // Update area boundary coordinates
                    const newBoundary = [...area.boundaryCoordinates];
                    newBoundary[pointIdx] = newPosition;
                    if (onAreaUpdate) {
                      onAreaUpdate(area.id, newBoundary);
                    }
                  }}
                  onDoubleClick={(pointIdx) => {
                    // Remove point from area boundary (minimum 3 points required)
                    if (area.boundaryCoordinates.length > 3) {
                      const newBoundary = area.boundaryCoordinates.filter((_, i) => i !== pointIdx);
                      if (onAreaUpdate) {
                        onAreaUpdate(area.id, newBoundary);
                      }
                    }
                  }}
                />
              ))}
              
              {/* Show midpoint markers for existing areas in edit mode */}
              {editMode && showAreas && area.boundaryCoordinates.length >= 3 && 
                getMidpoints(area.boundaryCoordinates).map((midpoint, midIndex) => (
                  <MidpointMarker
                    key={`area-${area.id}-midpoint-${midIndex}`}
                    position={midpoint.position}
                    onInsert={() => {
                      const newBoundary = [...area.boundaryCoordinates];
                      newBoundary.splice(midpoint.afterIndex + 1, 0, midpoint.position);
                      if (onAreaUpdate) {
                        onAreaUpdate(area.id, newBoundary);
                      }
                    }}
                  />
                ))
              }
            </div>
          ))}

          {/* Show new area being created */}
          {isAddingArea && newAreaCoordinates.length >= 3 && (
            <Polygon
              positions={newAreaCoordinates}
              pathOptions={{
                color: '#f97316',
                weight: 2,
                opacity: 0.8,
                fillColor: '#f97316',
                fillOpacity: 0.2,
                dashArray: '5, 5'
              }}
            />
          )}
          
          {/* Show points for new area being created */}
          {isAddingArea && newAreaCoordinates.map((coord, index) => (
            <Marker
              key={`new-area-point-${index}`}
              position={coord}
              icon={createDraggableIcon()}
            />
          ))}

          {/* Render hunting stands */}
          {showStands && huntingStands && huntingStands
            .filter((stand: any) => 
              huntingStandSearch === "" || 
              stand.name.toLowerCase().includes(huntingStandSearch.toLowerCase()) ||
              (stand.description && stand.description.toLowerCase().includes(huntingStandSearch.toLowerCase()))
            )
            .map(stand => {
            console.log(`Rendering stand ${stand.id} at position:`, stand.latitude, stand.longitude);
            return (
              <Marker
                key={`stand-${stand.id}`}
                position={[stand.latitude, stand.longitude]}
                icon={L.divIcon({
                  className: 'hunting-stand-marker',
                  html: `<div style="
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 28px;
                    height: 28px;
                    background: #15803d;
                    border: 2px solid white;
                    border-radius: 50%;
                    cursor: ${editMode ? 'move' : 'pointer'};
                    user-select: none;
                    -webkit-user-drag: ${editMode ? 'auto' : 'none'};
                    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                  " title="${stand.name}">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="12" r="10"/>
                      <circle cx="12" cy="12" r="6"/>
                      <circle cx="12" cy="12" r="2"/>
                    </svg>
                  </div>`,
                  iconSize: [28, 28],
                  iconAnchor: [14, 14],
                })}
                draggable={true}
                eventHandlers={{
                  click: (e) => {
                    // Prevent click from bubbling to map
                    e.originalEvent?.stopPropagation();
                    L.DomEvent.stopPropagation(e);
                  },
                  mousedown: (e) => {
                    // Prevent mousedown from bubbling to map
                    e.originalEvent?.stopPropagation();
                    L.DomEvent.stopPropagation(e);
                  },
                  dragstart: editMode ? (e) => {
                    console.log('Started dragging stand:', stand.id);
                    setDraggingStandId(stand.id);
                    const marker = e.target;
                    marker.setZIndexOffset(1000);
                    e.originalEvent?.stopPropagation();
                    L.DomEvent.stopPropagation(e);
                  } : undefined,
                  drag: editMode ? (e) => {
                    console.log('Dragging stand:', stand.id);
                    e.originalEvent?.stopPropagation();
                    L.DomEvent.stopPropagation(e);
                  } : undefined,
                  dragend: editMode ? (e) => {
                    console.log('Finished dragging stand:', stand.id);
                    setDraggingStandId(null);
                    const marker = e.target;
                    const position = marker.getLatLng();
                    console.log('New position:', position.lat, position.lng);
                    
                    marker.setZIndexOffset(0);
                    e.originalEvent?.stopPropagation();
                    L.DomEvent.stopPropagation(e);
                    
                    if (onStandUpdate) {
                      console.log('Calling onStandUpdate with:', stand.id, { lat: position.lat, lng: position.lng });
                      onStandUpdate(stand.id, { lat: position.lat, lng: position.lng });
                    } else {
                      console.error('onStandUpdate is not defined');
                    }
                  } : undefined,
                  dblclick: editMode ? (e) => {
                    console.log('Double clicked stand:', stand.id, 'editMode:', editMode);
                    e.originalEvent?.stopPropagation();
                    L.DomEvent.stopPropagation(e);
                    
                    if (editMode && onStandDelete) {
                      console.log('Calling onStandDelete with:', stand.id);
                      onStandDelete(stand.id);
                    } else {
                      console.error('onStandDelete is not defined or not in edit mode');
                    }
                  } : undefined
                }}
              >
                <Popup>
                  <div className="text-sm">
                    <div className="space-y-2">
                      <div className="font-semibold">{stand.name}</div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (onStandEdit) {
                              onStandEdit(stand);
                            } else if (onStandClick) {
                              onStandClick(stand);
                            }
                          }}
                          className="text-xs px-2 py-1 h-6"
                        >
                          <Edit className="h-3 w-3 mr-1" />
                          Redigera
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            if (window.confirm(`Är du säker på att du vill radera passet "${stand.name}"?`)) {
                              if (onStandDelete) {
                                onStandDelete(stand.id);
                              }
                            }
                          }}
                          className="text-xs px-2 py-1 h-6"
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          Radera
                        </Button>
                      </div>
                    </div>
                  </div>
                </Popup>
                {showStandNames && (
                  <LeafletTooltip permanent direction="top" offset={[0, -15]} className="stand-name-tooltip">
                    <div className="text-xs font-medium bg-white px-1 py-0.5 rounded shadow-lg border">
                      {stand.name}
                    </div>
                  </LeafletTooltip>
                )}
              </Marker>
            );
          })}
          
          {/* Show polygon if we have at least 3 points */}
          {showPropertyBoundary && coordinates.length >= 3 && (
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
          {editMode && showPropertyBoundary && coordinates.map((coord, index) => (
            <DraggableBoundaryPoint
              key={`point-${index}`}
              position={coord as [number, number]}
              index={index}
              onDragEnd={handlePointDrag}
              onDoubleClick={handlePointDoubleClick}
            />
          ))}
          
          {/* Show midpoint markers for adding points between existing ones */}
          {editMode && showPropertyBoundary && coordinates.length >= 3 && getMidpoints().map((midpoint, index) => (
            <MidpointMarker
              key={`midpoint-${index}`}
              position={midpoint.position}
              onInsert={() => handleInsertPoint(midpoint.afterIndex, midpoint.position)}
            />
          ))}
        </MapContainer>
      </div>
      
      <div className="mt-3 flex justify-between items-end">
        <div className="text-xs text-gray-500">
          {editMode && (
            <>
              <div className="mb-1">
                <strong>Orange punkter:</strong> Dra för att flytta gränser. Dubbelklicka för att ta bort (minst 3 punkter krävs).
              </div>
              <div className="mb-1">
                <strong>Genomskinliga punkter:</strong> Klicka för att lägga till ny punkt mellan befintliga punkter.
              </div>
              <div>
                <strong>Tom kartyta:</strong> Klicka för att lägga till nya punkter.
              </div>
            </>
          )}
        </div>
        {showAddAreaButton && editMode && onAddHuntingArea && (
          <Button
            type="button"
            size="sm"
            onClick={onAddHuntingArea}
            className="bg-orange-600 text-white hover:bg-orange-700"
          >
            <Plus className="h-4 w-4 mr-1" />
            Lägg till Jaktområde
          </Button>
        )}
        {isAddingStand && (
          <div className="absolute top-2 left-2 bg-blue-500 text-white px-3 py-1 rounded text-sm z-10">
            Klicka på kartan för att lägga till ett pass
          </div>
        )}

      </div>
      
      <div className="mt-3 text-xs text-gray-500">
        {editMode ? (
          <>
            <div className="mb-1">
              <strong>Orange punkter:</strong> Dra för att flytta gränser. Dubbelklicka för att ta bort (minst 3 punkter krävs).
            </div>
            <div className="mb-1">
              <strong>Genomskinliga punkter:</strong> Klicka för att lägga till ny punkt mellan befintliga punkter.
            </div>
            <div className="mb-1">
              <strong>Tom kartyta:</strong> Klicka för att lägga till nya punkter.
            </div>
            <div className="mb-1">
              <strong>Pass:</strong> Dra för att flytta. Dubbelklicka för att ta bort.
            </div>
            <div>
              <strong>Såtar:</strong> Dra orange punkter för att ändra gränser. Dubbelklicka för att ta bort punkter.
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}