import { useState, useCallback, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Polygon, useMapEvents, useMap, Marker, Polyline, Tooltip as LeafletTooltip, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { MapPin, Trash2, RotateCcw, Navigation, Plus, Edit, Target } from "lucide-react";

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

function MapCenterController({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  const [hasInitialized, setHasInitialized] = useState(false);
  
  useEffect(() => {
    if (!hasInitialized) {
      setTimeout(() => {
        map.setView(center, zoom);
        map.invalidateSize();
        setHasInitialized(true);
      }, 100);
    }
  }, [map, center, zoom, hasInitialized]);
  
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

export default function PropertyBoundaryDrawer(props: PropertyBoundaryDrawerProps) {
  const {
    onBoundaryComplete,
    className = "",
    initialBoundary = [],
    editMode = false,
    onAddHuntingArea,
    showAddAreaButton = false,
    propertyBoundary = [],
    initialCenter,
    existingAreas = [],
    onAreaUpdate,
    huntingStands = [],
    onStandUpdate,
    onStandDelete,
    onStandAdd,
    onStandClick,
    onStandEdit,
    huntingStandSearch = "",
    onHuntingStandSearchChange,
    showStandNames = false,
    onShowStandNamesChange
  } = props;

  // All hooks in consistent order
  const [coordinates, setCoordinates] = useState<number[][]>([]);
  const [mapCenter, setMapCenter] = useState<[number, number]>([59.3293, 18.0686]);
  const [mapZoom, setMapZoom] = useState(12);
  const [isAddingStand, setIsAddingStand] = useState(false);
  const [showPropertyBoundary, setShowPropertyBoundary] = useState(true);
  const [showAreas, setShowAreas] = useState(false);
  const [showStands, setShowStands] = useState(false);

  // Initialize coordinates from props
  useEffect(() => {
    setCoordinates(initialBoundary || []);
  }, [initialBoundary]);

  // Set initial map center and zoom
  useEffect(() => {
    if (propertyBoundary && propertyBoundary.length > 0) {
      const latSum = propertyBoundary.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = propertyBoundary.reduce((sum, coord) => sum + coord[1], 0);
      const center: [number, number] = [
        latSum / propertyBoundary.length,
        lngSum / propertyBoundary.length
      ];
      setMapCenter(center);
      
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
      
      setMapZoom(zoom);
    } else if (initialBoundary && initialBoundary.length > 0) {
      const latSum = initialBoundary.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = initialBoundary.reduce((sum, coord) => sum + coord[1], 0);
      const center: [number, number] = [
        latSum / initialBoundary.length,
        lngSum / initialBoundary.length
      ];
      setMapCenter(center);
      setMapZoom(12);
    } else if (initialCenter) {
      setMapCenter(initialCenter);
      setMapZoom(12);
    }
  }, [propertyBoundary, initialBoundary, initialCenter]);

  const handleMapClick = useCallback((lat: number, lng: number) => {
    if (isAddingStand && onStandAdd) {
      onStandAdd({ lat, lng });
      setIsAddingStand(false);
      return;
    }
    
    if (editMode && !isAddingStand) {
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
  }, [coordinates, onBoundaryComplete, isAddingStand, editMode, onStandAdd]);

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
    if (coordinates.length <= 3) return;
    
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

  const getMidpoints = (coords: number[][]) => {
    if (coords.length < 2) return [];
    
    const midpoints: Array<{ position: [number, number]; afterIndex: number }> = [];
    
    for (let i = 0; i < coords.length; i++) {
      const current = coords[i];
      const next = coords[(i + 1) % coords.length];
      
      const midLat = (current[0] + next[0]) / 2;
      const midLng = (current[1] + next[1]) / 2;
      
      midpoints.push({
        position: [midLat, midLng],
        afterIndex: i
      });
    }
    
    return midpoints;
  };

  const filteredStands = huntingStands.filter((stand: any) => 
    huntingStandSearch === "" || 
    stand.name.toLowerCase().includes(huntingStandSearch.toLowerCase()) ||
    (stand.description && stand.description.toLowerCase().includes(huntingStandSearch.toLowerCase()))
  );

  return (
    <div className={className} style={{ position: 'relative', zIndex: 1, minHeight: '400px' }}>
      <div className="mb-3">
        <div className="flex justify-between items-center w-full">
          {/* Left side buttons */}
          <div className="flex gap-2">
            {editMode && (
              <Button
                type="button"
                variant={isAddingStand ? "default" : "outline"}
                size="sm"
                onClick={() => setIsAddingStand(!isAddingStand)}
              >
                <Plus className="h-4 w-4 mr-1" />
                {isAddingStand ? "Klicka för att lägga till pass" : "Lägg till pass"}
              </Button>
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
          </div>

          {/* Right side layer control buttons */}
          {editMode && (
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
          )}
        </div>
        
        {editMode && showStands && (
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
                {filteredStands.length} av {huntingStands.length} pass
              </div>
            )}
          </div>
        )}
      </div>
      
      <div className="relative w-full property-boundary-map" style={{ height: '350px', zIndex: 1 }}>
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          style={{ height: '100%', width: '100%', zIndex: 1, cursor: 'crosshair' }}
          className="rounded-lg border leaflet-container"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          <MapCenterController center={mapCenter} zoom={mapZoom} />
          <MapEvents onMapClick={handleMapClick} />

          {/* Show property boundary */}
          {showPropertyBoundary && propertyBoundary && propertyBoundary.length >= 3 && (
            <Polygon
              positions={propertyBoundary as any}
              color="orange"
              weight={3}
              opacity={0.8}
              fillColor="orange"
              fillOpacity={0.1}
            />
          )}

          {/* Show current drawing boundary */}
          {coordinates.length >= 3 && (
            <Polygon
              positions={coordinates as any}
              color="#f97316"
              weight={2}
              opacity={0.7}
              fillColor="#f97316"
              fillOpacity={0.2}
            />
          )}

          {/* Show boundary points for editing */}
          {editMode && coordinates.map((coord, index) => (
            <DraggableBoundaryPoint
              key={`boundary-point-${index}`}
              position={coord as [number, number]}
              index={index}
              onDragEnd={handlePointDrag}
              onDoubleClick={handlePointDoubleClick}
            />
          ))}

          {/* Show midpoint markers for adding points */}
          {editMode && coordinates.length >= 3 && 
            getMidpoints(coordinates).map((midpoint, midIndex) => (
              <MidpointMarker
                key={`midpoint-${midIndex}`}
                position={midpoint.position}
                onInsert={() => {
                  const newCoordinates = [...coordinates];
                  newCoordinates.splice(midpoint.afterIndex + 1, 0, midpoint.position);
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
                }}
              />
            ))
          }

          {/* Render existing areas */}
          {showAreas && existingAreas.map(area => (
            <div key={`area-${area.id}`}>
              {area.boundaryCoordinates && area.boundaryCoordinates.length >= 3 && (
                <Polygon
                  positions={area.boundaryCoordinates as any}
                  color="#16a34a"
                  weight={2}
                  opacity={0.7}
                  fillColor="#16a34a"
                  fillOpacity={0.1}
                >
                  <LeafletTooltip permanent>
                    <span className="font-medium">{area.name}</span>
                  </LeafletTooltip>
                </Polygon>
              )}
            </div>
          ))}

          {/* Render hunting stands */}
          {showStands && filteredStands.map(stand => (
            <Marker
              key={`stand-${stand.id}`}
              position={[stand.latitude, stand.longitude]}
              icon={L.divIcon({
                className: 'hunting-stand-marker',
                html: `<div style="color: #166534; font-size: 20px;"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="m9 9 5 12 1.774-5.226L21 14 9 9z" fill="currentColor"/></svg></div>`,
                iconSize: [20, 20],
                iconAnchor: [10, 10],
              })}
              eventHandlers={{
                click: () => onStandClick?.(stand),
              }}
            >
              {showStandNames && (
                <LeafletTooltip permanent direction="top" offset={[0, -10]}>
                  <span className="font-medium text-xs">{stand.name}</span>
                </LeafletTooltip>
              )}
              <Popup>
                <div className="space-y-2">
                  <div className="font-medium">{stand.name}</div>
                  <div className="text-sm text-gray-600">{stand.standType}</div>
                  {stand.description && (
                    <div className="text-sm">{stand.description}</div>
                  )}
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => onStandEdit?.(stand)}>
                      <Edit className="h-3 w-3 mr-1" />
                      Redigera
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="destructive">
                          <Trash2 className="h-3 w-3 mr-1" />
                          Ta bort
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Ta bort jaktpass</AlertDialogTitle>
                          <AlertDialogDescription>
                            Är du säker på att du vill ta bort "{stand.name}"? Detta kan inte ångras.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Avbryt</AlertDialogCancel>
                          <AlertDialogAction onClick={() => onStandDelete?.(stand.id)}>
                            Ta bort
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}