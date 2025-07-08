import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Polygon, useMapEvents, Marker, Tooltip } from "react-leaflet";
import { useLocation } from "wouter";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { X, Eye, EyeOff, RotateCcw, Plus, Save, MapPin, Navigation, BarChart3, Trash2, Edit2, Target } from "lucide-react";

interface FullscreenMapEditorProps {
  isOpen: boolean;
  onClose: () => void;
  property: {
    id: number;
    name: string;
    boundaryCoordinates: number[][];
    centerLatitude: number;
    centerLongitude: number;
  };
  existingAreas?: any[];
  huntingStands?: any[];
  onSave: (coordinates: number[][], center: { lat: number; lng: number }) => void;
  onStandUpdate?: (stand: any) => void;
  onStandDelete?: (standId: number) => void;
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

// Fix for Leaflet default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;

// Create hunting stand icon exactly matching property-detail.tsx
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

L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function FullscreenMapEditor({
  isOpen,
  onClose,
  property,
  existingAreas = [],
  huntingStands = [],
  onSave,
  onStandUpdate,
  onStandDelete
}: FullscreenMapEditorProps) {
  // Fixed hooks - always called
  const [, setLocation] = useLocation();
  const [coordinates, setCoordinates] = useState<number[][]>([]);
  const [showBoundary, setShowBoundary] = useState(true);
  const [showAreas, setShowAreas] = useState(true);
  const [showStands, setShowStands] = useState(true);
  const [editingStand, setEditingStand] = useState<any>(null);
  const [editStandName, setEditStandName] = useState("");
  const [draggedStand, setDraggedStand] = useState<any>(null);
  const [showStandNames, setShowStandNames] = useState(true);
  const [standSearchQuery, setStandSearchQuery] = useState("");
  const [mapType, setMapType] = useState<'street' | 'satellite'>('street');
  
  // Såt area creation state
  const [drawingMode, setDrawingMode] = useState<'boundary' | 'area' | 'stand' | null>('boundary');
  const [currentArea, setCurrentArea] = useState<number[][]>([]);
  const [areas, setAreas] = useState<any[]>([]);
  
  // Initialize areas from existingAreas prop
  useEffect(() => {
    if (existingAreas && existingAreas.length > 0) {
      setAreas(existingAreas.map(area => ({
        ...area,
        coordinates: area.boundaryCoordinates || area.coordinates
      })));
    }
  }, [existingAreas]);
  const [editingArea, setEditingArea] = useState<any>(null);
  const [editAreaName, setEditAreaName] = useState("");
  
  // Calculate area in hectares using the Shoelace formula
  const calculatePropertyArea = (coordinates: number[][]) => {
    if (!coordinates || coordinates.length < 3) return 0;
    
    let area = 0;
    const n = coordinates.length;
    
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      // Convert lat/lng to meters approximately (using Web Mercator projection approximation)
      const lat1 = coordinates[i][0] * Math.PI / 180;
      const lng1 = coordinates[i][1] * Math.PI / 180;
      const lat2 = coordinates[j][0] * Math.PI / 180;
      const lng2 = coordinates[j][1] * Math.PI / 180;
      
      // Approximate conversion to meters (works reasonably well for small areas in Sweden)
      const R = 6371000; // Earth's radius in meters
      const x1 = lng1 * R * Math.cos((lat1 + lat2) / 2);
      const y1 = lat1 * R;
      const x2 = lng2 * R * Math.cos((lat1 + lat2) / 2);
      const y2 = lat2 * R;
      
      area += x1 * y2 - x2 * y1;
    }
    
    area = Math.abs(area) / 2;
    return area / 10000; // Convert square meters to hectares
  };

  // Calculate optimal map view to show all content
  const getOptimalMapView = () => {
    const allPoints: [number, number][] = [];
    
    // Add property boundary points
    if (property.boundaryCoordinates && property.boundaryCoordinates.length > 0) {
      property.boundaryCoordinates.forEach(coord => {
        allPoints.push([coord[0], coord[1]]);
      });
    }
    
    // Add hunting stands
    huntingStands.forEach((stand: any) => {
      allPoints.push([stand.latitude, stand.longitude]);
    });
    
    // Add existing areas
    existingAreas.forEach((area: any) => {
      if (area.boundaryCoordinates && area.boundaryCoordinates.length > 0) {
        area.boundaryCoordinates.forEach((coord: number[]) => {
          allPoints.push([coord[0], coord[1]]);
        });
      }
    });
    
    // If no points, use property center
    if (allPoints.length === 0) {
      return {
        center: [property.centerLatitude, property.centerLongitude] as [number, number],
        zoom: 15
      };
    }
    
    // Calculate bounds
    const lats = allPoints.map(p => p[0]);
    const lngs = allPoints.map(p => p[1]);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    
    // Calculate center
    const centerLat = (minLat + maxLat) / 2;
    const centerLng = (minLng + maxLng) / 2;
    
    // Calculate zoom based on area size - much wider view for better overview
    const latDiff = maxLat - minLat;
    const lngDiff = maxLng - minLng;
    const maxDiff = Math.max(latDiff, lngDiff);
    
    // Smart zoom calculation for editor - higher detail needed for precise editing
    let zoom = 16; 
    if (maxDiff > 0.02) zoom = 14;      // Large area - still detailed enough for editing
    else if (maxDiff > 0.01) zoom = 15; // Medium area  
    else if (maxDiff > 0.005) zoom = 16; // Small area - high detail
    else if (maxDiff > 0.002) zoom = 17; // Very small area - maximum detail
    else zoom = 18;                     // Tiny area - ultra detail
    
    return {
      center: [centerLat, centerLng] as [number, number],
      zoom
    };
  };

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      
      // Prevent accidental closing with escape key
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (window.confirm('Är du säker på att du vill stänga kartan? Osparade ändringar kan förloras.')) {
            onClose();
          }
        }
      };
      
      document.addEventListener('keydown', handleKeyDown);
      
      return () => {
        document.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = '';
    }
    
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  const handleMapClick = (lat: number, lng: number) => {
    if (drawingMode === 'boundary') {
      const newCoordinates = [...coordinates, [lat, lng]];
      setCoordinates(newCoordinates);
    } else if (drawingMode === 'area') {
      const newAreaCoordinates = [...currentArea, [lat, lng]];
      setCurrentArea(newAreaCoordinates);
    }
  };

  const clearCoordinates = () => {
    if (drawingMode === 'boundary') {
      setCoordinates([]);
    } else if (drawingMode === 'area') {
      setCurrentArea([]);
    }
  };

  const handleSave = () => {
    if (coordinates.length >= 3) {
      const latSum = coordinates.reduce((sum, coord) => sum + coord[0], 0);
      const lngSum = coordinates.reduce((sum, coord) => sum + coord[1], 0);
      const center = {
        lat: latSum / coordinates.length,
        lng: lngSum / coordinates.length
      };
      onSave(coordinates, center);
    }
    onClose();
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 bg-white">
      <div className="flex flex-col md:flex-row h-full">
        {/* Map Area */}
        <div className="flex-1 relative h-1/2 md:h-full">
          <MapContainer
            center={getOptimalMapView().center}
            zoom={getOptimalMapView().zoom}
            style={{ height: "100%", width: "100%" }}
            zoomControl={true}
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
                if (drawingMode === 'area' && currentArea.length >= 3) {
                  console.log('Creating Såt area with', currentArea.length, 'points');
                  
                  const centerLat = currentArea.reduce((sum, coord) => sum + coord[0], 0) / currentArea.length;
                  const centerLng = currentArea.reduce((sum, coord) => sum + coord[1], 0) / currentArea.length;
                  const newAreaName = `Såt ${areas.length + 1}`;
                  
                  // Save to server
                  try {
                    console.log('Sending POST request to create area:', newAreaName);
                    const response = await fetch(`/api/properties/${property.id}/areas`, {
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
                      console.log('Area saved successfully:', savedArea);
                      
                      const newAreaObj = { 
                        id: savedArea.id, 
                        coordinates: currentArea, 
                        name: newAreaName,
                        boundaryCoordinates: currentArea
                      };
                      setAreas(prev => [...prev, newAreaObj]);
                      setCurrentArea([]);
                      console.log('Area added to local state');
                    } else {
                      console.error('Failed to save area:', response.status, response.statusText);
                      const errorText = await response.text();
                      console.error('Error details:', errorText);
                      alert(`Kunde inte spara området: ${response.status} ${response.statusText}`);
                    }
                  } catch (error) {
                    console.error('Error saving area:', error);
                    alert(`Fel vid sparande av område: ${error.message || error}`);
                  }
                }
              }} 
            />
            
            {/* Property boundary */}
            {showBoundary && property.boundaryCoordinates && property.boundaryCoordinates.length > 0 && (
              <Polygon
                positions={property.boundaryCoordinates as [number, number][]}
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
            
            {/* New areas created in this session */}
            {showAreas && areas.map((area: any) => (
              <Polygon
                key={area.id}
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
                    e.originalEvent.preventDefault();
                    e.originalEvent.stopPropagation();
                    // Handle area name editing with dialog
                    setEditingArea(area);
                    setEditAreaName(area.name);
                  }
                }}
              />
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
            {showStands && huntingStands
              .filter((stand: any) => 
                standSearchQuery === "" || 
                stand.name.toLowerCase().includes(standSearchQuery.toLowerCase())
              )
              .map((stand: any) => (
              <Marker
                key={stand.id}
                position={[stand.latitude, stand.longitude]}
                draggable={true}
                icon={createHuntingStandIcon(stand.name)}
                eventHandlers={{
                  dragend: (e) => {
                    const newPos = e.target.getLatLng();
                    const updatedStand = {
                      ...stand,
                      latitude: newPos.lat,
                      longitude: newPos.lng
                    };
                    if (onStandUpdate) {
                      onStandUpdate(updatedStand);
                    }
                  },
                  click: () => {
                    setEditingStand(stand);
                    setEditStandName(stand.name);
                  }
                }}
              >
                {showStandNames && (
                  <Tooltip permanent direction="top" offset={[0, -10]} className="!text-xs !p-1">
                    <div className="font-medium text-xs">{stand.name}</div>
                  </Tooltip>
                )}
              </Marker>
            ))}
          </MapContainer>
          
          {/* Map Type Toggle */}
          <div className="absolute top-2 right-2 md:top-4 md:right-4 z-[1000]">
            <div className="bg-white rounded-lg shadow-md p-1 md:p-2 flex gap-1">
              <Button
                variant={mapType === 'street' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setMapType('street')}
                className="text-xs px-2 py-1 md:px-3"
              >
                Karta
              </Button>
              <Button
                variant={mapType === 'satellite' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setMapType('satellite')}
                className="text-xs px-2 py-1 md:px-3"
              >
                Satellit
              </Button>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-full md:w-80 bg-gray-50 border-l border-gray-200 flex flex-col">
          {/* Header */}
          <div className="p-2 sm:p-4 border-b border-gray-200 bg-white">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-semibold">Kartredigerare</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <button 
              onClick={() => {
                onClose();
                setLocation('/properties');
              }}
              className="text-xs sm:text-sm text-gray-600 mt-1 hover:text-blue-600 hover:underline cursor-pointer text-left"
            >
              Jaktmark – {property.name}
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-3 sm:space-y-4">
            {/* Layer Controls */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Lager</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Markgränser</span>
                  <Button
                    variant={showBoundary ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowBoundary(!showBoundary)}
                  >
                    {showBoundary ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </Button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Jaktområden</span>
                  <Button
                    variant={showAreas ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowAreas(!showAreas)}
                  >
                    {showAreas ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </Button>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Jaktpass</span>
                  <Button
                    variant={showStands ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowStands(!showStands)}
                  >
                    {showStands ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </Button>
                </div>
                {showStands && (
                  <div className="space-y-2 mt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-600">Visa namn</span>
                      <Button
                        variant={showStandNames ? "default" : "outline"}
                        size="sm"
                        onClick={() => setShowStandNames(!showStandNames)}
                      >
                        {showStandNames ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      </Button>
                    </div>
                    <div>
                      <Input
                        placeholder="Sök pass..."
                        value={standSearchQuery}
                        onChange={(e) => setStandSearchQuery(e.target.value)}
                        className="text-xs h-8"
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Drawing Mode Controls */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Ritläge</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="grid grid-cols-1 gap-1">
                  <Button
                    variant={drawingMode === 'boundary' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setDrawingMode('boundary')}
                    className="text-xs justify-start"
                  >
                    <Target className="h-3 w-3 mr-1" />
                    Gränser
                  </Button>
                  <Button
                    variant={drawingMode === 'area' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setDrawingMode('area')}
                    className="text-xs justify-start"
                  >
                    <MapPin className="h-3 w-3 mr-1" />
                    Såt
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Drawing Controls */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Ritverktyg</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-gray-600">
                  {drawingMode === 'boundary' ? 'Klicka på kartan för att rita nya gränser' : 'Klicka på kartan för att rita Såt-området, dubbelklicka för att slutföra'}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Punkter ritade:</span>
                  <Badge variant="secondary">
                    {drawingMode === 'boundary' ? coordinates.length : currentArea.length}
                  </Badge>
                </div>
                <div className="space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={clearCoordinates}
                    className="w-full"
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Ångra
                  </Button>
                  {property.boundaryCoordinates && property.boundaryCoordinates.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (window.confirm('Är du säker på att du vill radera den sparade markgränsen permanent?')) {
                          // Update property object to reflect the deletion
                          property.boundaryCoordinates = [];
                          // Save the empty coordinates without closing the editor
                          onSave([], { lat: property.centerLatitude, lng: property.centerLongitude });
                        }
                      }}
                      className="w-full text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Radera ritad gräns
                    </Button>
                  )}
                  <Button
                    onClick={handleSave}
                    disabled={coordinates.length < 3}
                    size="sm"
                    className="w-full"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Spara
                  </Button>
                  {coordinates.length > 0 && coordinates.length < 3 && (
                    <p className="text-xs text-orange-600 mt-2">
                      Minst 3 punkter krävs för att spara gränser
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Property Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Markinfo</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-gray-400" />
                  <span className="text-sm">
                    {property.centerLatitude.toFixed(4)}, {property.centerLongitude.toFixed(4)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-gray-400" />
                  <span className="text-sm">
                    {property.boundaryCoordinates && property.boundaryCoordinates.length > 2 
                      ? `${calculatePropertyArea(property.boundaryCoordinates).toFixed(1)} ha`
                      : 'Ej definierad'
                    }
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Navigation className="h-4 w-4 text-gray-400" />
                  <span className="text-sm">{existingAreas.length} områden</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-gray-400" />
                  <span className="text-sm">{huntingStands.length} pass</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-gray-200 bg-white">
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  if (window.confirm('Är du säker på att du vill stänga kartan? Osparade ändringar kan förloras.')) {
                    onClose();
                  }
                }}
                className="flex-1"
              >
                <X className="h-4 w-4 mr-2" />
                Stäng kartan
              </Button>
            </div>
            {coordinates.length === 0 && (
              <p className="text-xs text-gray-500 mt-2">
                <strong>Pass:</strong> Klicka för att byta namn, högerklicka för att ta bort, dra för att flytta. Alla ändringar sparas automatiskt.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Stand Edit Dialog */}
      <Dialog open={!!editingStand} onOpenChange={() => {
        setEditingStand(null);
        setEditStandName("");
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Redigera jaktpass</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="stand-name">Namn</Label>
              <Input
                id="stand-name"
                value={editStandName}
                onChange={(e) => setEditStandName(e.target.value)}
                placeholder="Ange passnamn"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  if (editingStand && onStandUpdate) {
                    onStandUpdate({
                      ...editingStand,
                      name: editStandName
                    });
                  }
                  setEditingStand(null);
                  setEditStandName("");
                }}
                className="flex-1"
              >
                <Save className="h-4 w-4 mr-2" />
                Spara
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  if (editingStand && onStandDelete && window.confirm(`Är du säker på att du vill radera ${editingStand.name}?`)) {
                    onStandDelete(editingStand.id);
                  }
                  setEditingStand(null);
                }}
                className="text-red-600 hover:text-red-700"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Radera
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Area Edit Dialog */}
      <Dialog open={!!editingArea} onOpenChange={() => {
        setEditingArea(null);
        setEditAreaName("");
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Redigera Såt område</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="area-name">Namn</Label>
              <Input
                id="area-name"
                value={editAreaName}
                onChange={(e) => setEditAreaName(e.target.value)}
                placeholder="Ange områdesnamn"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={async () => {
                  try {
                    if (editingArea && editAreaName !== editingArea.name) {
                      console.log('Updating area name:', editingArea.id, 'to:', editAreaName);
                      
                      // Update local state first
                      setAreas(prevAreas => 
                        prevAreas.map(a => 
                          a.id === editingArea.id ? { ...a, name: editAreaName } : a
                        )
                      );
                      
                      // Update on server
                      const response = await fetch(`/api/areas/${editingArea.id}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name: editAreaName })
                      });
                      
                      if (!response.ok) {
                        console.error('Server responded with:', response.status, response.statusText);
                        const errorText = await response.text();
                        console.error('Error details:', errorText);
                      } else {
                        console.log('Area name updated successfully');
                      }
                    }
                  } catch (error) {
                    console.error('Error updating area name:', error);
                  } finally {
                    setEditingArea(null);
                    setEditAreaName("");
                  }
                }}
                className="flex-1 bg-black text-white hover:bg-gray-800"
              >
                Ändra namn
              </Button>
              <Button
                variant="outline"
                onClick={async () => {
                  if (editingArea && window.confirm(`Är du säker på att du vill ta bort området ${editingArea.name}?`)) {
                    // Remove from local state
                    setAreas(prevAreas => prevAreas.filter(a => a.id !== editingArea.id));
                    
                    // Remove from server
                    try {
                      await fetch(`/api/areas/${editingArea.id}`, {
                        method: 'DELETE'
                      });
                    } catch (error) {
                      console.error('Error deleting area:', error);
                    }
                  }
                  setEditingArea(null);
                  setEditAreaName("");
                }}
                className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-300"
              >
                Ta bort området
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}