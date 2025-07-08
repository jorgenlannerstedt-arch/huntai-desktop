import { useState, useRef, useEffect } from "react";
import { MapContainer, TileLayer, Polygon, useMapEvents, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  RotateCcw, 
  Maximize2, 
  Eye, 
  EyeOff, 
  Plus, 
  Search, 
  MapPin, 
  Save,
  Trash2,
  Map,
  Satellite,
  Target,
  Navigation,
  Undo,
  Redo
} from "lucide-react";

interface IntegratedMapEditorProps {
  initialBoundary?: number[][];
  initialCenter?: [number, number];
  onBoundaryComplete: (coordinates: number[][], center: { lat: number; lng: number }) => void;
  enableFullFeatures?: boolean;
  showControls?: boolean;
  className?: string;
  drawingMode?: 'boundary' | 'area' | 'stand' | null;
  onUndo?: () => void;
  onRedo?: () => void;
  onClear?: () => void;
  propertyId?: number;
}

function MapClickHandler({ onMapClick, onDoubleClick }: { 
  onMapClick: (lat: number, lng: number) => void;
  onDoubleClick?: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click: (e) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
    dblclick: (e) => {
      if (onDoubleClick) {
        onDoubleClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

function MapCenterUpdater({ center }: { center: [number, number] }) {
  const map = useMapEvents({});
  
  useEffect(() => {
    if (map && center) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  
  return null;
}

// Fix for Leaflet default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Create hunting stand icon exactly matching fullscreen-map-editor and property-detail
const createHuntingStandIcon = (standName: string) => L.divIcon({
  className: 'custom-stand-marker',
  html: `<div style="
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    background: #15803d;
    border: 2px solid white;
    border-radius: 50%;
    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
  " title="${standName}">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <circle cx="12" cy="12" r="6"/>
      <circle cx="12" cy="12" r="2"/>
    </svg>
  </div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14]
});

// Create smaller boundary marker icon
const createBoundaryMarkerIcon = () => L.divIcon({
  className: 'boundary-marker-icon',
  html: `<div style="
    width: 12px;
    height: 12px;
    background-color: #ff7800;
    border: 2px solid #fff;
    border-radius: 50%;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  "></div>`,
  iconSize: [12, 12],
  iconAnchor: [6, 6],
});

// Create area marker icon (green version for Såt)
const createAreaMarkerIcon = () => L.divIcon({
  className: 'area-marker-icon',
  html: `<div style="
    width: 10px;
    height: 10px;
    background-color: #22c55e;
    border: 2px solid #fff;
    border-radius: 50%;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  "></div>`,
  iconSize: [10, 10],
  iconAnchor: [5, 5],
});

// Point-in-polygon validation function
const isPointInPolygon = (point: [number, number], polygon: number[][]): boolean => {
  const [x, y] = point;
  let inside = false;
  
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  
  return inside;
};

export default function IntegratedMapEditor({
  initialBoundary = [],
  initialCenter = [59.3293, 18.0686],
  onBoundaryComplete,
  enableFullFeatures = false,
  showControls = true,
  drawingMode = null,
  className = "",
  onUndo,
  onRedo,
  onClear,
  propertyId
}: IntegratedMapEditorProps) {
  // Core state
  const [coordinates, setCoordinates] = useState<number[][]>(initialBoundary);
  const [center, setCenter] = useState<[number, number]>(initialCenter);
  const [zoom, setZoom] = useState(12);
  const [mapType, setMapType] = useState<'street' | 'satellite'>('street');
  const [searchQuery, setSearchQuery] = useState("");
  const [searchSuggestions, setSearchSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  
  // Drawing states
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentArea, setCurrentArea] = useState<number[][]>([]);
  const [huntingStands, setHuntingStands] = useState<any[]>([]);
  const [areas, setAreas] = useState<any[]>([]);
  
  // UI states
  const [showBoundary, setShowBoundary] = useState(true);
  const [showAreas, setShowAreas] = useState(true);
  const [showStands, setShowStands] = useState(true);
  const [showControls_, setShowControls_] = useState(showControls);
  const [isHoveringBoundary, setIsHoveringBoundary] = useState(false);
  
  // Unified history system for all drawing modes
  const [globalHistory, setGlobalHistory] = useState<Array<{
    coordinates: number[][];
    areas: Array<{id: number, coordinates: number[][], name: string}>;
    huntingStands: Array<{id: number, latitude: number, longitude: number, name: string, description: string}>;
    currentArea: number[][];
  }>>([{
    coordinates: initialBoundary || [],
    areas: [],
    huntingStands: [],
    currentArea: []
  }]);
  const [globalHistoryIndex, setGlobalHistoryIndex] = useState(0);
  
  // Legacy history for backward compatibility
  const [coordinatesHistory, setCoordinatesHistory] = useState<number[][][]>([initialBoundary]);
  const [historyIndex, setHistoryIndex] = useState(0);
  
  const mapRef = useRef<any>(null);
  const [insertionPoint, setInsertionPoint] = useState<{ lat: number; lng: number; index: number } | null>(null);

  const handleMapClick = (lat: number, lng: number, originalEvent?: any) => {
    // Only handle clicks when we have an active drawing mode
    if (!drawingMode) {
      return;
    }
    
    if (drawingMode === 'boundary') {
      // Check if this click is on an existing polygon boundary first
      if (coordinates.length >= 3) {
        const insertIndex = findInsertionIndex(lat, lng, coordinates);
        if (insertIndex !== -1) {
          // This is a boundary insertion, let the polygon handler deal with it
          return;
        }
      }
      
      // This is a new boundary point
      const newCoordinates = [...coordinates, [lat, lng]];
      setCoordinates(newCoordinates);
      
      // Update history
      const newHistory = coordinatesHistory.slice(0, historyIndex + 1);
      newHistory.push(newCoordinates);
      setCoordinatesHistory(newHistory);
      setHistoryIndex(newHistory.length - 1);
      
      // Calculate center
      if (newCoordinates.length >= 3) {
        const latSum = newCoordinates.reduce((sum, coord) => sum + coord[0], 0);
        const lngSum = newCoordinates.reduce((sum, coord) => sum + coord[1], 0);
        const newCenter = { lat: latSum / newCoordinates.length, lng: lngSum / newCoordinates.length };
        
        onBoundaryComplete(newCoordinates, newCenter);
      }
    } else if (drawingMode === 'stand') {
      // Validate that the point is within the boundary
      if (coordinates.length >= 3 && !isPointInPolygon([lat, lng], coordinates)) {
        // Point is outside boundary, show warning
        if (mapRef.current) {
          L.popup()
            .setLatLng([lat, lng])
            .setContent('<div style="text-align: center; padding: 4px;"><strong>Pass måste vara inom Gränser</strong><br/>Klicka inom markgränserna</div>')
            .openOn(mapRef.current);
        }
        return;
      }

      const newStand = {
        id: Date.now(),
        name: `Pass ${huntingStands.length + 1}`,
        latitude: lat,
        longitude: lng,
        description: 'Nytt pass'
      };
      setHuntingStands([...huntingStands, newStand]);
    } else if (drawingMode === 'area') {
      // Only validate if we have a boundary set
      if (coordinates.length >= 3) {
        const isInside = isPointInPolygon([lat, lng], coordinates);
        if (!isInside) {
          // Point is outside boundary, show warning
          if (mapRef.current) {
            L.popup()
              .setLatLng([lat, lng])
              .setContent('<div style="text-align: center; padding: 4px;"><strong>Såt måste vara inom Gränser</strong><br/>Klicka inom markgränserna</div>')
              .openOn(mapRef.current);
          }
          return;
        }
      }

      // Handle area drawing mode
      const newArea = [...currentArea, [lat, lng]];
      setCurrentArea(newArea);
      
      // Show completion instructions after 3 points
      if (newArea.length === 3) {
        if (mapRef.current) {
          L.popup()
            .setLatLng([lat, lng])
            .setContent(`<div style="text-align: center; padding: 6px;">
              <strong>Såt område påbörjat!</strong><br/>
              <small>Fortsätt klicka för fler punkter<br/>
              eller dubbelklicka för att avsluta</small>
            </div>`)
            .openOn(mapRef.current);
        }
      }
    }
  };

  // Save current state to global history
  const saveToGlobalHistory = () => {
    const newState = {
      coordinates: [...coordinates],
      areas: [...areas],
      huntingStands: [...huntingStands],
      currentArea: [...currentArea]
    };
    
    const newHistory = globalHistory.slice(0, globalHistoryIndex + 1);
    newHistory.push(newState);
    setGlobalHistory(newHistory);
    setGlobalHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (globalHistoryIndex > 0) {
      const newIndex = globalHistoryIndex - 1;
      setGlobalHistoryIndex(newIndex);
      const previousState = globalHistory[newIndex];
      
      // Restore all states
      setCoordinates(previousState.coordinates);
      setAreas(previousState.areas);
      setHuntingStands(previousState.huntingStands);
      setCurrentArea(previousState.currentArea);
      
      // Update boundary callback
      if (previousState.coordinates.length > 0) {
        const avgLat = previousState.coordinates.reduce((sum, coord) => sum + coord[0], 0) / previousState.coordinates.length;
        const avgLng = previousState.coordinates.reduce((sum, coord) => sum + coord[1], 0) / previousState.coordinates.length;
        const newCenter = { lat: avgLat, lng: avgLng };
        onBoundaryComplete(previousState.coordinates, newCenter);
      } else {
        onBoundaryComplete([], { lat: center[0], lng: center[1] });
      }
    }
  };

  const handleRedo = () => {
    if (globalHistoryIndex < globalHistory.length - 1) {
      const newIndex = globalHistoryIndex + 1;
      setGlobalHistoryIndex(newIndex);
      const nextState = globalHistory[newIndex];
      
      // Restore all states
      setCoordinates(nextState.coordinates);
      setAreas(nextState.areas);
      setHuntingStands(nextState.huntingStands);
      setCurrentArea(nextState.currentArea);
      
      // Update boundary callback
      if (nextState.coordinates.length > 0) {
        const avgLat = nextState.coordinates.reduce((sum, coord) => sum + coord[0], 0) / nextState.coordinates.length;
        const avgLng = nextState.coordinates.reduce((sum, coord) => sum + coord[1], 0) / nextState.coordinates.length;
        const newCenter = { lat: avgLat, lng: avgLng };
        onBoundaryComplete(nextState.coordinates, newCenter);
      } else {
        onBoundaryComplete([], { lat: center[0], lng: center[1] });
      }
    }
  };

  const handleClearBoundary = () => {
    setCoordinates([]);
    setAreas([]);
    setHuntingStands([]);
    setCurrentArea([]);
    
    // Save to global history
    saveToGlobalHistory();
    
    onBoundaryComplete([], { lat: center[0], lng: center[1] });
  };

  // Add global functions for area management and unified undo/redo
  useEffect(() => {
    (window as any).updateAreaName = (areaId: number, newName: string) => {
      setAreas(prevAreas => 
        prevAreas.map(area => 
          area.id === areaId ? { ...area, name: newName } : area
        )
      );
      setTimeout(() => saveToGlobalHistory(), 100);
    };
    
    (window as any).renameArea = async (areaId: number) => {
      const area = areas.find(a => a.id === areaId);
      if (area) {
        const newName = prompt(`Ändra namn för ${area.name}:`, area.name);
        if (newName && newName !== area.name) {
          try {
            // If this is a new area (negative ID), just update locally
            if (areaId < 0) {
              setAreas(prevAreas => 
                prevAreas.map(a => 
                  a.id === areaId ? { ...a, name: newName } : a
                )
              );
              setTimeout(() => saveToGlobalHistory(), 100);
            } else {
              // If this is an existing area, save to server
              const response = await fetch(`/api/areas/${areaId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newName })
              });
              
              if (response.ok) {
                setAreas(prevAreas => 
                  prevAreas.map(a => 
                    a.id === areaId ? { ...a, name: newName } : a
                  )
                );
                setTimeout(() => saveToGlobalHistory(), 100);
              } else {
                alert('Kunde inte spara namnändring. Försök igen.');
              }
            }
          } catch (error) {
            console.error('Error renaming area:', error);
            alert('Kunde inte spara namnändring. Försök igen.');
          }
        }
      }
      // Close popup after action
      if (mapRef.current) {
        mapRef.current.closePopup();
      }
    };
    
    (window as any).deleteArea = async (areaId: number) => {
      const area = areas.find(a => a.id === areaId);
      if (area && confirm(`Är du säker på att du vill ta bort ${area.name}?`)) {
        try {
          // If this is a new area (negative ID), just remove locally
          if (areaId < 0) {
            setAreas(prevAreas => prevAreas.filter(a => a.id !== areaId));
            setTimeout(() => saveToGlobalHistory(), 100);
          } else {
            // If this is an existing area, delete from server
            const response = await fetch(`/api/areas/${areaId}`, {
              method: 'DELETE'
            });
            
            if (response.ok) {
              setAreas(prevAreas => prevAreas.filter(a => a.id !== areaId));
              setTimeout(() => saveToGlobalHistory(), 100);
            } else {
              alert('Kunde inte ta bort området. Försök igen.');
            }
          }
        } catch (error) {
          console.error('Error deleting area:', error);
          alert('Kunde inte ta bort området. Försök igen.');
        }
      }
      // Close popup after action
      if (mapRef.current) {
        mapRef.current.closePopup();
      }
    };
    
    // Global functions for hunting stand management
    (window as any).renameStand = async (standId: number) => {
      console.log('renameStand called with id:', standId);
      console.log('Current huntingStands:', huntingStands);
      
      const stand = huntingStands.find(s => s.id === standId);
      if (stand) {
        const newName = prompt(`Ändra namn för ${stand.name}:`, stand.name);
        if (newName && newName !== stand.name) {
          setHuntingStands(prevStands => 
            prevStands.map(s => 
              s.id === standId ? { ...s, name: newName } : s
            )
          );
          
          // Save to global history for undo/redo
          setTimeout(() => saveToGlobalHistory(), 100);
        }
      }
      // Close popup after action
      if (mapRef.current) {
        mapRef.current.closePopup();
      }
    };
    
    (window as any).deleteStand = async (standId: number) => {
      console.log('deleteStand called with id:', standId);
      console.log('Current huntingStands:', huntingStands);
      
      const stand = huntingStands.find(s => s.id === standId);
      if (stand && confirm(`Är du säker på att du vill ta bort ${stand.name}?`)) {
        setHuntingStands(prevStands => 
          prevStands.filter(s => s.id !== standId)
        );
        
        // Save to global history for undo/redo
        setTimeout(() => saveToGlobalHistory(), 100);
      }
      // Close popup after action
      if (mapRef.current) {
        mapRef.current.closePopup();
      }
    };
    
    // Global undo/redo functions for external controls
    (window as any).mapEditorUndo = handleUndo;
    (window as any).mapEditorRedo = handleRedo;
    (window as any).mapEditorClear = handleClearBoundary;
    
    return () => {
      delete (window as any).updateAreaName;
      delete (window as any).deleteArea;
      delete (window as any).renameStand;
      delete (window as any).deleteStand;
      delete (window as any).mapEditorUndo;
      delete (window as any).mapEditorRedo;
      delete (window as any).mapEditorClear;
    };
  }, [handleUndo, handleRedo, handleClearBoundary, saveToGlobalHistory, huntingStands, areas]);

  // Function to find the best insertion point for a new boundary point
  const findInsertionIndex = (clickLat: number, clickLng: number, coords: number[][]): number => {
    let minDistance = Infinity;
    let bestSegmentIndex = -1;
    
    // Check distance to each edge of the polygon
    for (let i = 0; i < coords.length; i++) {
      const nextIndex = (i + 1) % coords.length;
      const [lat1, lng1] = coords[i];
      const [lat2, lng2] = coords[nextIndex];
      
      // Calculate distance from click point to line segment
      const distance = distanceToLineSegment(clickLat, clickLng, lat1, lng1, lat2, lng2);
      
      if (distance < minDistance) {
        minDistance = distance;
        bestSegmentIndex = i; // Store the index of the first point of the segment
      }
    }
    
    // Only insert if click is reasonably close to an edge (within ~100 meters for Swedish coordinates)
    // 0.001 degrees ≈ 100 meters at Swedish latitudes
    // Return the insertion index: after the first point of the closest segment
    return minDistance < 0.001 ? bestSegmentIndex : -1;
  };

  // Calculate distance from point to line segment
  const distanceToLineSegment = (px: number, py: number, x1: number, y1: number, x2: number, y2: number): number => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.sqrt(dx * dx + dy * dy);
    
    if (length === 0) return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);
    
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (length * length)));
    const projectionX = x1 + t * dx;
    const projectionY = y1 + t * dy;
    
    return Math.sqrt((px - projectionX) ** 2 + (py - projectionY) ** 2);
  };

  // Expose functions to parent component through window global
  useEffect(() => {
    (window as any).mapEditorUndo = handleUndo;
    (window as any).mapEditorRedo = handleRedo;
    (window as any).mapEditorClear = handleClearBoundary;
    
    return () => {
      delete (window as any).mapEditorUndo;
      delete (window as any).mapEditorRedo;
      delete (window as any).mapEditorClear;
    };
  }, [historyIndex, coordinatesHistory]);

  // Debounced search for autocomplete
  const searchLocations = async (query: string) => {
    if (!query.trim() || query.length < 2) {
      setSearchSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=se&limit=5`);
      const data = await response.json();
      
      setSearchSuggestions(data);
      setShowSuggestions(data.length > 0);
    } catch (error) {
      setSearchSuggestions([]);
      setShowSuggestions(false);
    } finally {
      setIsSearching(false);
    }
  };

  // Debounce the search function
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      searchLocations(searchQuery);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const handleSuggestionSelect = (suggestion: any) => {
    const { lat, lon, display_name } = suggestion;
    const newCenter: [number, number] = [parseFloat(lat), parseFloat(lon)];
    setCenter(newCenter);
    setZoom(15);
    setSearchQuery(display_name);
    setShowSuggestions(false);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&countrycodes=se&limit=1`
      );
      const data = await response.json();
      
      if (data && data.length > 0) {
        const result = data[0];
        const newCenter: [number, number] = [parseFloat(result.lat), parseFloat(result.lon)];
        setCenter(newCenter);
        setZoom(14);
      }
    } catch (error) {
      // Handle search error silently
    }
  };

  return (
    <div className={`relative h-full w-full ${className}`}>
      {/* Controls Sidebar */}
      {showControls_ && (
        <div className="absolute top-4 left-4 z-[1000] bg-white rounded-lg shadow-lg p-4 max-w-xs">
          <div className="space-y-4">
            {/* Search */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Sök plats</Label>
              <div className="relative">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      placeholder="Sök efter plats..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                      onFocus={() => searchSuggestions.length > 0 && setShowSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                      className="text-sm"
                    />
                    {isSearching && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <div className="animate-spin rounded-full h-3 w-3 border-2 border-gray-300 border-t-gray-600"></div>
                      </div>
                    )}
                    
                    {/* Autocomplete Dropdown */}
                    {showSuggestions && searchSuggestions.length > 0 && (
                      <div className="absolute top-full left-0 right-0 z-[1100] mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                        {searchSuggestions.map((suggestion, index) => (
                          <div
                            key={index}
                            className="px-3 py-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                            onClick={() => handleSuggestionSelect(suggestion)}
                          >
                            <div className="font-medium text-xs text-gray-900">
                              {suggestion.display_name.split(',')[0]}
                            </div>
                            <div className="text-xs text-gray-500 truncate">
                              {suggestion.display_name}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <Button size="sm" onClick={handleSearch}>
                    <Search className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Drawing Mode */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Addera</Label>
              <div className="grid grid-cols-1 gap-1">
                <Button
                  variant={drawingMode === 'boundary' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setDrawingMode('boundary')}
                  className="text-xs"
                >
                  <Target className="h-3 w-3 mr-1" />
                  Gränser
                </Button>
                {enableFullFeatures && (
                  <>
                    <Button
                      variant={drawingMode === 'area' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setDrawingMode('area')}
                      className="text-xs"
                    >
                      <MapPin className="h-3 w-3 mr-1" />
                      Såt
                    </Button>
                    <Button
                      variant={drawingMode === 'stand' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setDrawingMode('stand')}
                      className="text-xs"
                    >
                      <Navigation className="h-3 w-3 mr-1" />
                      Pass
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Undo/Redo */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleUndo}
                disabled={globalHistoryIndex <= 0}
                className="flex-1"
              >
                <Undo className="h-3 w-3 mr-1" />
                Ångra
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRedo}
                disabled={globalHistoryIndex >= globalHistory.length - 1}
                className="flex-1"
              >
                <Redo className="h-3 w-3 mr-1" />
                Gör om
              </Button>
            </div>

            {/* Clear */}
            <Button
              variant="destructive"
              size="sm"
              onClick={handleClearBoundary}
              className="w-full"
            >
              <Trash2 className="h-3 w-3 mr-1" />
              Rensa gränser
            </Button>

            {/* Visibility toggles */}
            {enableFullFeatures && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Visa gränser</Label>
                  <Switch checked={showBoundary} onCheckedChange={setShowBoundary} />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Visa såt</Label>
                  <Switch checked={showAreas} onCheckedChange={setShowAreas} />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Visa pass</Label>
                  <Switch checked={showStands} onCheckedChange={setShowStands} />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Map Type Toggle and Zoom Controls */}
      <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
        {/* Map Type Toggle */}
        <div className="flex gap-1 bg-white rounded-md p-1 shadow-lg">
          <Button
            variant={mapType === 'street' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setMapType('street')}
            className="text-xs px-2 py-1 h-auto"
          >
            <Map className="h-3 w-3 mr-1" />
            Karta
          </Button>
          <Button
            variant={mapType === 'satellite' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setMapType('satellite')}
            className="text-xs px-2 py-1 h-auto"
          >
            <Satellite className="h-3 w-3 mr-1" />
            Satellit
          </Button>
        </div>
        

      </div>

      {/* Status info */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
        <div className="text-sm font-medium text-gray-900">
          {drawingMode === 'boundary' && `Gränspunkter: ${coordinates.length}`}
          {drawingMode === 'stand' && `Pass: ${huntingStands.length}`}
          {drawingMode === 'area' && `Såt: ${areas.length}`}
        </div>
        {drawingMode === 'boundary' && coordinates.length >= 3 && (
          <div className="text-xs text-green-600 mt-1">
            ✓ Gränser definierade
          </div>
        )}
      </div>

      {/* Map */}
      <MapContainer
        ref={mapRef}
        center={center}
        zoom={zoom}
        className={`h-full w-full ${drawingMode === 'area' || drawingMode === 'boundary' || drawingMode === 'pass' ? 'drawing-mode' : ''}`}
        style={{ 
          height: '100%',
          cursor: drawingMode === 'area' || drawingMode === 'boundary' || drawingMode === 'pass' ? 'crosshair' : 'default'
        }}
      >
        {mapType === 'street' ? (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
        ) : (
          <TileLayer
            attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />
        )}

        <MapClickHandler 
          onMapClick={handleMapClick} 
          onDoubleClick={async (lat, lng) => {
            // Handle double-click to complete area
            if (drawingMode === 'area' && currentArea.length >= 3) {
              const centerLat = currentArea.reduce((sum, coord) => sum + coord[0], 0) / currentArea.length;
              const centerLng = currentArea.reduce((sum, coord) => sum + coord[1], 0) / currentArea.length;
              const newAreaName = `Såt ${areas.length + 1}`;
              
              // Try to save to server if we have a property ID
              if (propertyId) {
                try {
                  const response = await fetch(`/api/properties/${propertyId}/areas`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      name: newAreaName,
                      description: `Såt område skapat ${new Date().toLocaleDateString()}`,
                      boundaryCoordinates: currentArea,
                      centerLatitude: centerLat,
                      centerLongitude: centerLng
                    })
                  });
                  
                  if (response.ok) {
                    const savedArea = await response.json();
                    const newAreaObj = { 
                      id: savedArea.id, 
                      coordinates: currentArea, 
                      name: newAreaName 
                    };
                    setAreas([...areas, newAreaObj]);
                    setCurrentArea([]);
                    
                    // Show success message
                    if (mapRef.current) {
                      L.popup()
                        .setLatLng([centerLat, centerLng])
                        .setContent(`<div style="text-align: center; padding: 4px;"><strong>${newAreaName} sparat!</strong><br/>Klicka på området för att ändra namn</div>`)
                        .openOn(mapRef.current);
                    }
                  } else {
                    throw new Error('Failed to save area');
                  }
                } catch (error) {
                  console.error('Error saving area:', error);
                  // Fallback to local storage with negative ID
                  const newAreaObj = { 
                    id: -Date.now(), 
                    coordinates: currentArea, 
                    name: newAreaName 
                  };
                  setAreas([...areas, newAreaObj]);
                  setCurrentArea([]);
                  
                  if (mapRef.current) {
                    L.popup()
                      .setLatLng([centerLat, centerLng])
                      .setContent(`<div style="text-align: center; padding: 4px;"><strong>${newAreaName} skapat lokalt!</strong><br/>Kunde inte spara till server</div>`)
                      .openOn(mapRef.current);
                  }
                }
              } else {
                // No property ID, save locally
                const newAreaObj = { 
                  id: -Date.now(), 
                  coordinates: currentArea, 
                  name: newAreaName 
                };
                setAreas([...areas, newAreaObj]);
                setCurrentArea([]);
                
                if (mapRef.current) {
                  L.popup()
                    .setLatLng([centerLat, centerLng])
                    .setContent(`<div style="text-align: center; padding: 4px;"><strong>${newAreaName} skapat!</strong><br/>Klicka på området för att ändra namn</div>`)
                    .openOn(mapRef.current);
                }
              }
            }
          }}
        />
        <MapCenterUpdater center={center} />

        {/* Boundary polygon */}
        {showBoundary && coordinates.length >= 3 && (
          <Polygon
            positions={coordinates as [number, number][]}
            pathOptions={{
              color: '#ff7800',
              weight: 3,
              opacity: 0.8,
              fillColor: '#ff7800',
              fillOpacity: 0.2
            }}
            eventHandlers={{
              click: (e) => {
                if (drawingMode === 'boundary' && coordinates.length >= 3) {
                  // Stop all event propagation
                  e.originalEvent.preventDefault();
                  e.originalEvent.stopPropagation();
                  e.originalEvent.stopImmediatePropagation();
                  
                  const clickedLatLng = e.latlng;
                  const insertResult = findInsertionIndex(clickedLatLng.lat, clickedLatLng.lng, coordinates);
                  

                  
                  if (insertResult !== -1) {
                    const newCoordinates = [...coordinates];
                    newCoordinates.splice(insertResult, 0, [clickedLatLng.lat, clickedLatLng.lng]);
                    setCoordinates(newCoordinates);
                    
                    const newHistory = coordinatesHistory.slice(0, historyIndex + 1);
                    newHistory.push(newCoordinates);
                    setCoordinatesHistory(newHistory);
                    setHistoryIndex(newHistory.length - 1);
                    
                    const latSum = newCoordinates.reduce((sum, coord) => sum + coord[0], 0);
                    const lngSum = newCoordinates.reduce((sum, coord) => sum + coord[1], 0);
                    const newCenter = { lat: latSum / newCoordinates.length, lng: lngSum / newCoordinates.length };
                    onBoundaryComplete(newCoordinates, newCenter);
                  }
                }
              },
              mouseover: () => {
                if (drawingMode === 'boundary') {
                  setIsHoveringBoundary(true);
                  if (mapRef.current) {
                    const container = mapRef.current.getContainer();
                    container.style.cursor = 'copy';
                  }
                }
              },
              mouseout: () => {
                setIsHoveringBoundary(false);
                if (mapRef.current) {
                  mapRef.current.getContainer().style.cursor = '';
                }
              }
            }}
          />
        )}

        {/* Boundary points - draggable for editing */}
        {showBoundary && coordinates.map((coord, index) => (
          <Marker 
            key={index} 
            position={[coord[0], coord[1]]}
            draggable={drawingMode === 'boundary'}
            icon={createBoundaryMarkerIcon()}
            eventHandlers={{
              dragend: (e) => {
                if (drawingMode === 'boundary') {
                  const marker = e.target;
                  const newPosition = marker.getLatLng();
                  const newCoordinates = [...coordinates];
                  newCoordinates[index] = [newPosition.lat, newPosition.lng];
                  setCoordinates(newCoordinates);
                  
                  // Update history
                  const newHistory = coordinatesHistory.slice(0, historyIndex + 1);
                  newHistory.push(newCoordinates);
                  setCoordinatesHistory(newHistory);
                  setHistoryIndex(newHistory.length - 1);
                  
                  // Update center and notify parent
                  if (newCoordinates.length >= 3) {
                    const latSum = newCoordinates.reduce((sum, coord) => sum + coord[0], 0);
                    const lngSum = newCoordinates.reduce((sum, coord) => sum + coord[1], 0);
                    const newCenter = { lat: latSum / newCoordinates.length, lng: lngSum / newCoordinates.length };
                    onBoundaryComplete(newCoordinates, newCenter);
                  }
                }
              },
              click: (e) => {
                // Stop propagation to prevent polygon click when clicking markers
                e.originalEvent.stopPropagation();
              }
            }}
          >
            {drawingMode === 'boundary' && (
              <Popup>
                <div className="p-2">
                  <h3 className="font-semibold">Gränspunkt {index + 1}</h3>
                  <p className="text-sm text-gray-600">
                    Lat: {coord[0].toFixed(6)}<br />
                    Lng: {coord[1].toFixed(6)}
                  </p>
                  <p className="text-xs text-blue-600 mt-1">
                    💡 Dra för att flytta punkten
                  </p>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent triggering polygon click
                      const newCoordinates = coordinates.filter((_, i) => i !== index);
                      setCoordinates(newCoordinates);
                      
                      // Update history
                      const newHistory = coordinatesHistory.slice(0, historyIndex + 1);
                      newHistory.push(newCoordinates);
                      setCoordinatesHistory(newHistory);
                      setHistoryIndex(newHistory.length - 1);
                      
                      // Update center and notify parent
                      if (newCoordinates.length >= 3) {
                        const latSum = newCoordinates.reduce((sum, coord) => sum + coord[0], 0);
                        const lngSum = newCoordinates.reduce((sum, coord) => sum + coord[1], 0);
                        const newCenter = { lat: latSum / newCoordinates.length, lng: lngSum / newCoordinates.length };
                        onBoundaryComplete(newCoordinates, newCenter);
                      } else {
                        onBoundaryComplete(newCoordinates, { lat: center[0], lng: center[1] });
                      }
                    }}
                    className="mt-2 w-full text-xs"
                  >
                    Ta bort punkt
                  </Button>
                </div>
              </Popup>
            )}
          </Marker>
        ))}

        {/* Såt areas */}
        {enableFullFeatures && showAreas && areas.map((area) => (
          <div key={area.id}>
            <Polygon
              positions={area.coordinates as [number, number][]}
              pathOptions={{
                color: '#22c55e',
                weight: 2,
                opacity: 0.8,
                fillColor: '#22c55e',
                fillOpacity: 0.3
              }}
              eventHandlers={{
                click: (e) => {
                  // Don't allow Såt area interaction when Pass mode is active
                  if (drawingMode === 'stand') {
                    return;
                  }
                  
                  if (drawingMode === 'area') {
                    // Check if this click is on an existing polygon boundary for insertion
                    const insertIndex = findInsertionIndex(e.latlng.lat, e.latlng.lng, area.coordinates);
                    if (insertIndex !== -1) {
                      e.originalEvent.preventDefault();
                      e.originalEvent.stopPropagation();
                      e.originalEvent.stopImmediatePropagation();
                      
                      // Insert new point in area using same logic as boundary
                      const newCoordinates = [...area.coordinates];
                      newCoordinates.splice(insertIndex + 1, 0, [e.latlng.lat, e.latlng.lng]);
                      setAreas(prevAreas => 
                        prevAreas.map(a => 
                          a.id === area.id ? { ...a, coordinates: newCoordinates } : a
                        )
                      );
                      
                      // Save to global history for undo/redo
                      setTimeout(() => saveToGlobalHistory(), 100);
                    }
                  } else {
                    // Simplified click to rename - show prompt dialog
                    const newName = prompt(`Ändra namn för ${area.name}:`, area.name);
                    if (newName && newName !== area.name) {
                      setAreas(prevAreas => 
                        prevAreas.map(a => 
                          a.id === area.id ? { ...a, name: newName } : a
                        )
                      );
                      setTimeout(() => saveToGlobalHistory(), 100);
                    }
                  }
                },
                mouseover: (e) => {
                  if (drawingMode === 'area') {
                    if (mapRef.current) {
                      const container = mapRef.current.getContainer();
                      // Show insertion point cursor when hovering over polygon edge
                      const insertIndex = findInsertionIndex(e.latlng.lat, e.latlng.lng, area.coordinates);
                      if (insertIndex !== -1) {
                        container.style.cursor = 'copy';
                      } else {
                        container.style.cursor = 'crosshair';
                      }
                    }
                  }
                },
                mouseout: () => {
                  if (mapRef.current) {
                    mapRef.current.getContainer().style.cursor = '';
                  }
                }
              }}
            />
            
            {/* Såt area points - draggable for editing */}
            {drawingMode === 'area' && area.coordinates.map((coord, index) => (
              <Marker 
                key={`${area.id}-${index}`}
                position={[coord[0], coord[1]]}
                draggable={true}
                icon={createAreaMarkerIcon()}
                eventHandlers={{
                  dragend: (e) => {
                    const marker = e.target;
                    const newPosition = marker.getLatLng();
                    
                    // Update the area coordinates
                    const newCoordinates = [...area.coordinates];
                    newCoordinates[index] = [newPosition.lat, newPosition.lng];
                    
                    setAreas(prevAreas => 
                      prevAreas.map(a => 
                        a.id === area.id ? { ...a, coordinates: newCoordinates } : a
                      )
                    );
                  },
                  click: (e) => {
                    e.originalEvent.stopPropagation();
                  }
                }}
              >
                <Popup>
                  <div className="p-2">
                    <h3 className="font-semibold">{area.name} - Punkt {index + 1}</h3>
                    <p className="text-sm text-gray-600">
                      Lat: {coord[0].toFixed(6)}<br />
                      Lng: {coord[1].toFixed(6)}
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      💡 Dra för att flytta punkten
                    </p>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (area.coordinates.length > 3) {
                          const newCoordinates = area.coordinates.filter((_, i) => i !== index);
                          setAreas(prevAreas => 
                            prevAreas.map(a => 
                              a.id === area.id ? { ...a, coordinates: newCoordinates } : a
                            )
                          );
                        }
                      }}
                      className="mt-2 w-full text-xs"
                    >
                      Ta bort punkt
                    </Button>
                  </div>
                </Popup>
              </Marker>
            ))}
            
            {/* Såt area name label with right-click menu */}
            <Marker
              position={[
                area.coordinates.reduce((sum: number, coord: number[]) => sum + coord[0], 0) / area.coordinates.length,
                area.coordinates.reduce((sum: number, coord: number[]) => sum + coord[1], 0) / area.coordinates.length
              ]}
              icon={L.divIcon({
                className: 'area-name-label',
                html: `<div style="
                  background: rgba(34, 197, 94, 0.9);
                  color: white;
                  padding: 2px 6px;
                  border-radius: 4px;
                  font-size: 11px;
                  font-weight: 500;
                  text-shadow: 1px 1px 1px rgba(0,0,0,0.5);
                  border: 1px solid rgba(255,255,255,0.3);
                  white-space: nowrap;
                  cursor: pointer;
                ">${area.name}</div>`,
                iconSize: [area.name.length * 7 + 12, 20],
                iconAnchor: [(area.name.length * 7 + 12) / 2, 10],
              })}
              eventHandlers={{
                click: () => {
                  // Don't allow Såt interaction when Pass mode is active
                  if (drawingMode === 'stand') {
                    return;
                  }
                  
                  // Show area menu popup with proper buttons
                  if (mapRef.current) {
                    const centerLat = area.coordinates.reduce((sum: number, coord: number[]) => sum + coord[0], 0) / area.coordinates.length;
                    const centerLng = area.coordinates.reduce((sum: number, coord: number[]) => sum + coord[1], 0) / area.coordinates.length;
                    
                    L.popup()
                      .setLatLng([centerLat, centerLng])
                      .setContent(`
                        <div style="text-align: center; padding: 8px; min-width: 180px;">
                          <h3 style="margin: 0 0 12px 0; font-weight: bold; color: #1f2937;">Vad vill du göra med ${area.name}?</h3>
                          <button 
                            onclick="window.renameArea(${area.id})" 
                            style="
                              background: #000000; 
                              color: white; 
                              border: none; 
                              padding: 8px 16px; 
                              border-radius: 6px; 
                              cursor: pointer; 
                              margin: 4px;
                              width: 140px;
                              font-size: 14px;
                            "
                          >
                            Ändra namn
                          </button>
                          <br/>
                          <button 
                            onclick="window.deleteArea(${area.id})" 
                            style="
                              background: #dc2626; 
                              color: white; 
                              border: none; 
                              padding: 8px 16px; 
                              border-radius: 6px; 
                              cursor: pointer; 
                              margin: 4px;
                              width: 140px;
                              font-size: 14px;
                            "
                          >
                            Ta bort området
                          </button>
                        </div>
                      `)
                      .openOn(mapRef.current);
                  }
                }
              }}
            />
          </div>
        ))}

        {/* Current area being drawn */}
        {drawingMode === 'area' && currentArea.length >= 2 && (
          <Polygon
            positions={currentArea as [number, number][]}
            pathOptions={{
              color: '#22c55e',
              weight: 2,
              opacity: 0.6,
              fillColor: '#22c55e',
              fillOpacity: 0.2,
              dashArray: '5, 5'
            }}
          />
        )}

        {/* Hunting stands */}
        {enableFullFeatures && showStands && huntingStands.map((stand) => (
          <Marker
            key={stand.id}
            position={[stand.latitude, stand.longitude]}
            icon={createHuntingStandIcon(stand.name)}
            draggable={drawingMode !== 'stand'}
            eventHandlers={{
              dragend: (e) => {
                if (drawingMode === 'stand') return;
                
                const marker = e.target;
                const newPosition = marker.getLatLng();
                
                // Update the stand position
                setHuntingStands(prevStands => 
                  prevStands.map(s => 
                    s.id === stand.id ? { ...s, latitude: newPosition.lat, longitude: newPosition.lng } : s
                  )
                );
                
                // Save to global history for undo/redo
                setTimeout(() => saveToGlobalHistory(), 100);
              },
              click: (e) => {
                e.originalEvent.stopPropagation();
                
                // Only show popup if not in Pass drawing mode
                if (drawingMode === 'stand') {
                  return; // Don't show popup when in Pass drawing mode
                }
                
                console.log('Stand clicked:', stand.id, stand.name);
                
                // Show popup with buttons similar to Såt areas
                const centerLat = stand.latitude;
                const centerLng = stand.longitude;
                
                L.popup()
                  .setLatLng([centerLat, centerLng])
                  .setContent(`
                    <div style="text-align: center; padding: 8px; min-width: 180px;">
                      <h3 style="margin: 0 0 12px 0; font-weight: bold; color: #1f2937;">Vad vill du göra med ${stand.name}?</h3>
                      <button 
                        onclick="window.renameStand(${stand.id})" 
                        style="
                          background: #000000; 
                          color: white; 
                          border: none; 
                          padding: 8px 16px; 
                          border-radius: 6px; 
                          cursor: pointer; 
                          margin: 4px;
                          width: 140px;
                          font-size: 14px;
                        "
                      >
                        Ändra namn
                      </button>
                      <br/>
                      <button 
                        onclick="window.deleteStand(${stand.id})" 
                        style="
                          background: #dc2626; 
                          color: white; 
                          border: none; 
                          padding: 8px 16px; 
                          border-radius: 6px; 
                          cursor: pointer; 
                          margin: 4px;
                          width: 140px;
                          font-size: 14px;
                        "
                      >
                        Ta bort
                      </button>
                    </div>
                  `)
                  .openOn(mapRef.current);
              }
            }}
          />
        ))}
        
        {/* Hunting stand name labels */}
        {enableFullFeatures && showStands && huntingStands.map((stand) => (
          <Marker
            key={`${stand.id}-label`}
            position={[stand.latitude, stand.longitude]}
            icon={L.divIcon({
              className: 'stand-name-label',
              html: `<div style="
                background: rgba(21, 128, 61, 0.9);
                color: white;
                padding: 2px 6px;
                border-radius: 4px;
                font-size: 11px;
                font-weight: 500;
                text-shadow: 1px 1px 1px rgba(0,0,0,0.5);
                border: 1px solid rgba(255,255,255,0.3);
                white-space: nowrap;
                pointer-events: none;
                margin-top: 35px;
              ">${stand.name}</div>`,
              iconSize: [stand.name.length * 7 + 12, 20],
              iconAnchor: [(stand.name.length * 7 + 12) / 2, -10],
            })}
            eventHandlers={{
              // Prevent any interaction with the label
              click: (e) => {
                e.originalEvent.stopPropagation();
              }
            }}
          />
        ))}
      </MapContainer>
    </div>
  );
}