import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { MapContainer, TileLayer, Polygon, Popup, Marker, Tooltip as LeafletTooltip, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import "leaflet.heat";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronLeft, Users, Calendar, Clock, MapPin, Target, NavigationIcon, Map, Trash2, X, UserPlus, Mail, Edit, Plus, Phone, UserMinus, Shield, Crown, QrCode, Copy, BarChart3, Upload } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts";
import Navigation from "@/components/navigation";
import { SPECIES_OPTIONS, SPECIES_CATEGORIES } from "@shared/schema";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import QRCodeComponent from "@/components/qr-code";
import FullscreenMapEditor from "@/components/fullscreen-map-editor";

interface PropertyDetailData {
  id: number;
  name: string;
  description?: string;
  boundaryCoordinates: number[][];
  centerLatitude: number;
  centerLongitude: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  ownerId: string;
  memberCount: number;
}

interface Hunt {
  id: number;
  species: string;
  huntDate: string;
  huntTime: string;
  latitude: number;
  longitude: number;
  hitLocation?: number;
  shootingDistance?: number;
  notes?: string;
  huntImageUrl?: string;
}

// Leaflet icon fixes
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icons
const huntIcon = new L.DivIcon({
  className: 'hunt-marker-icon',
  html: `<div style="
    background-color: #dc2626; 
    width: 12px; 
    height: 12px; 
    border-radius: 50%; 
    border: 2px solid white; 
    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
  "></div>`,
  iconSize: [12, 12],
  iconAnchor: [6, 6]
});

const huntingStandIcon = new L.DivIcon({
  className: 'hunting-stand-icon',
  html: `<div style="
    background-color: #16a34a; 
    width: 16px; 
    height: 16px; 
    border-radius: 50%; 
    border: 2px solid white; 
    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
    display: flex;
    align-items: center;
    justify-content: center;
  ">
    <div style="
      width: 4px; 
      height: 4px; 
      background-color: white; 
      border-radius: 50%;
    "></div>
  </div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

function MapResizer() {
  const map = useMap();
  
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 100);
    return () => clearTimeout(timer);
  }, [map]);
  
  return null;
}

function HeatmapLayer({ hunts, selectedSpecies }: { hunts: Hunt[], selectedSpecies: string }) {
  const map = useMap();
  const heatLayerRef = useRef<any>(null);
  
  useEffect(() => {
    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
    }

    if (!hunts || hunts.length === 0) return;

    const filteredHunts = hunts.filter((hunt: Hunt) => {
      const isHarvested = hunt.hitLocation === undefined || hunt.hitLocation === null || hunt.hitLocation > 0;
      const speciesMatch = !selectedSpecies || selectedSpecies === 'all' || hunt.species === selectedSpecies;
      return isHarvested && speciesMatch;
    });

    if (filteredHunts.length === 0) return;

    const heatPoints: [number, number, number][] = filteredHunts.map((hunt: Hunt) => [
      hunt.latitude,
      hunt.longitude,
      1.5
    ]);

    heatLayerRef.current = (L as any).heatLayer(heatPoints, {
      radius: 25,
      blur: 35,
      maxZoom: 18,
      max: 3,
      minOpacity: 0.2,
      gradient: {
        0.0: 'transparent',
        0.2: 'rgba(0, 100, 255, 0.4)',
        0.4: 'rgba(0, 200, 255, 0.5)',
        0.6: 'rgba(100, 255, 100, 0.6)',
        0.8: 'rgba(255, 200, 0, 0.7)',
        1.0: 'rgba(255, 100, 0, 0.8)'
      }
    }).addTo(map);
  }, [hunts, selectedSpecies, map]);

  return null;
}

function DrawingHandler({ 
  drawingMode, 
  drawingCoordinates, 
  setDrawingCoordinates, 
  onDrawingComplete 
}: { 
  drawingMode: 'area' | 'stand' | null;
  drawingCoordinates: number[][];
  setDrawingCoordinates: (coords: number[][]) => void;
  onDrawingComplete: (type: 'area' | 'stand', data: any) => void;
}) {
  const map = useMapEvents({
    click: (e) => {
      if (!drawingMode) return;
      
      const { lat, lng } = e.latlng;
      
      if (drawingMode === 'stand') {
        onDrawingComplete('stand', { lat, lng });
      } else if (drawingMode === 'area') {
        const newCoords = [...drawingCoordinates, [lat, lng]];
        setDrawingCoordinates(newCoords);
      }
    },
    dblclick: (e) => {
      if (drawingMode === 'area' && drawingCoordinates.length >= 3) {
        const centerLat = drawingCoordinates.reduce((sum, coord) => sum + coord[0], 0) / drawingCoordinates.length;
        const centerLng = drawingCoordinates.reduce((sum, coord) => sum + coord[1], 0) / drawingCoordinates.length;
        
        onDrawingComplete('area', {
          coordinates: drawingCoordinates,
          center: { lat: centerLat, lng: centerLng }
        });
        
        setDrawingCoordinates([]);
      }
    }
  });
  
  return null;
}

export default function PropertyDetailPage() {
  const [, params] = useRoute("/property/:id");
  const [, setLocation] = useLocation();
  const [mapType, setMapType] = useState<'street' | 'satellite'>('street');
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showWeHuntBoundaries, setShowWeHuntBoundaries] = useState(true);
  const [showWeHuntStands, setShowWeHuntStands] = useState(false);
  const [showHuntingStands, setShowHuntingStands] = useState(false);
  const [showHunts, setShowHunts] = useState(true);
  const [selectedSpecies, setSelectedSpecies] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [drawingMode, setDrawingMode] = useState<'area' | 'stand' | null>(null);
  const [drawingCoordinates, setDrawingCoordinates] = useState<number[][]>([]);
  const [showMembersDialog, setShowMembersDialog] = useState(false);
  const [showFullscreenEditor, setShowFullscreenEditor] = useState(false);
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberRole, setNewMemberRole] = useState("member");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: property, isLoading } = useQuery<PropertyDetailData>({
    queryKey: ['/api/properties', params?.id],
    queryFn: () => fetch(`/api/properties/${params?.id}`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch property');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  const { data: areas = [] } = useQuery({
    queryKey: ['/api/properties', params?.id, 'areas'],
    queryFn: () => fetch(`/api/properties/${params?.id}/areas`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch areas');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  const { data: huntingStands = [] } = useQuery({
    queryKey: ['/api/properties', params?.id, 'stands'],
    queryFn: () => fetch(`/api/properties/${params?.id}/stands`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch hunting stands');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  const { data: hunts = [] } = useQuery({
    queryKey: ['/api/properties', params?.id, 'hunts'],
    queryFn: () => fetch(`/api/properties/${params?.id}/hunts`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch hunts');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  const { data: members = [] } = useQuery({
    queryKey: ['/api/properties', params?.id, 'members'],
    queryFn: () => fetch(`/api/properties/${params?.id}/members`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch members');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  const { data: backgroundImage } = useQuery({
    queryKey: ['/api/admin/general-background'],
    queryFn: () => fetch('/api/admin/general-background').then(res => {
      if (!res.ok) throw new Error('Failed to fetch background');
      return res.json();
    }),
  });

  // Handle drawing completion
  const handleDrawingComplete = (type: 'area' | 'stand', data: any) => {
    if (type === 'area') {
      const { coordinates, center } = data;
      fetch(`/api/properties/${property?.id}/areas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Nytt området ${areas.length + 1}`,
          boundaryCoordinates: coordinates,
          centerLatitude: center.lat,
          centerLongitude: center.lng
        })
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/properties', property?.id, 'areas'] });
        toast({
          title: "Såt skapat",
          description: "Nytt såt-område har skapats.",
        });
        setDrawingMode(null);
      });
    } else if (type === 'stand') {
      const { lat, lng } = data;
      fetch(`/api/properties/${property?.id}/hunting-stands`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Pass ${huntingStands.length + 1}`,
          latitude: lat,
          longitude: lng
        })
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ['/api/properties', property?.id, 'stands'] });
        toast({
          title: "Pass skapat",
          description: "Nytt pass har skapats.",
        });
        setDrawingMode(null);
      });
    }
  };

  const getMapCenter = (): [number, number] => {
    if (property?.centerLatitude && property?.centerLongitude) {
      return [property.centerLatitude, property.centerLongitude];
    }
    return [59.3293, 18.0686];
  };

  const getUniqueSpecies = () => {
    if (!hunts || !Array.isArray(hunts)) return [];
    const species = hunts.map((hunt: Hunt) => hunt.species).filter(Boolean);
    return [...new Set(species)];
  };

  const getStatisticsData = () => {
    if (!hunts || !Array.isArray(hunts)) return [];
    
    const standCounts: { [key: string]: number } = {};
    hunts.forEach((hunt: Hunt) => {
      if (hunt.hitLocation && hunt.hitLocation > 0) {
        const standName = `Pass ${hunt.hitLocation}`;
        standCounts[standName] = (standCounts[standName] || 0) + 1;
      }
    });

    return Object.entries(standCounts).map(([name, count]) => ({
      name,
      count
    }));
  };

  const getHuntsByYear = () => {
    if (!hunts || !Array.isArray(hunts)) return [];
    
    const huntsByYear = hunts.reduce((acc: any, hunt: Hunt) => {
      const year = new Date(hunt.huntDate).getFullYear();
      acc[year] = (acc[year] || 0) + 1;
      return acc;
    }, {});
    
    return Object.entries(huntsByYear)
      .map(([year, count]) => ({
        year: year,
        count: count
      }))
      .sort((a, b) => a.year.localeCompare(b.year));
  };

  if (isLoading) {
    return (
      <>
        <Navigation />
        <div className="h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Laddar jaktmarksinformation...</p>
          </div>
        </div>
      </>
    );
  }

  if (!property) {
    return (
      <>
        <Navigation />
        <div className="h-screen flex items-center justify-center">
          <div className="text-center">
            <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-600 mb-2">Jaktmark hittades inte</h2>
            <p className="text-gray-500 mb-6">Den begärda jaktmarken kunde inte hittas.</p>
            <Button onClick={() => setLocation("/properties")}>
              <ChevronLeft className="h-4 w-4 mr-2" />
              Tillbaka till jaktmarker
            </Button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <div 
        className="h-screen flex pt-16 bg-gray-50"
        style={{
          backgroundImage: backgroundImage?.imageUrl ? `url(${backgroundImage.imageUrl})` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        {/* Left Column - Large Map and Statistics */}
        <div className="flex-1 flex flex-col">
          <div className="bg-white border-b border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setLocation('/properties')}
                  className="text-gray-600 hover:text-gray-900"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Tillbaka
                </Button>
                <h1 className="text-xl font-bold text-gray-900">
                  {property.name}
                </h1>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setMapType(mapType === 'street' ? 'satellite' : 'street')}
                >
                  {mapType === 'street' ? 'Satellit' : 'Karta'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowHeatmap(!showHeatmap)}
                >
                  {showHeatmap ? 'Markörer' : 'Heatmap'}
                </Button>
              </div>
            </div>
          </div>
          
          <div className="flex-1 relative">
            <MapContainer
              center={getMapCenter()}
              zoom={15}
              className="w-full h-full"
              style={{ height: '100%' }}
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
              <MapResizer />
              
              <DrawingHandler 
                drawingMode={drawingMode}
                drawingCoordinates={drawingCoordinates}
                setDrawingCoordinates={setDrawingCoordinates}
                onDrawingComplete={handleDrawingComplete}
              />
              
              {drawingMode === 'area' && drawingCoordinates.length > 0 && (
                <Polygon
                  positions={drawingCoordinates}
                  color="red"
                  fillColor="red"
                  fillOpacity={0.2}
                  weight={2}
                  dashArray="5, 5"
                />
              )}
              
              {showWeHuntBoundaries && property.boundaryCoordinates && property.boundaryCoordinates.length > 0 && (
                <Polygon
                  positions={property.boundaryCoordinates}
                  color="orange"
                  fillColor="orange"
                  fillOpacity={0.1}
                  weight={2}
                />
              )}
              
              {showWeHuntStands && areas && areas.map((area: any) => {
                const coordinates = area.boundaryCoordinates || area.coordinates;
                if (!coordinates || !Array.isArray(coordinates) || coordinates.length < 3) {
                  return null;
                }
                return (
                  <Polygon
                    key={area.id}
                    positions={coordinates}
                    color="green"
                    fillColor="green"
                    fillOpacity={0.2}
                    weight={2}
                  />
                );
              })}
              
              {showHuntingStands && huntingStands && huntingStands
                .filter((stand: any) => 
                  searchTerm === "" || 
                  stand.name.toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map((stand: any) => {
                  if (!stand.latitude || !stand.longitude) {
                    return null;
                  }
                  return (
                    <Marker
                      key={stand.id}
                      position={[stand.latitude, stand.longitude]}
                      icon={huntingStandIcon}
                    >
                      <Popup>
                        <span className="font-medium">{stand.name}</span>
                        {stand.description && <div className="text-sm text-gray-600">{stand.description}</div>}
                      </Popup>
                    </Marker>
                  );
                })}
              
              {showHeatmap && hunts && Array.isArray(hunts) && hunts.length > 0 && (
                <HeatmapLayer hunts={hunts} selectedSpecies={selectedSpecies} />
              )}
              
              {!showHeatmap && showHunts && hunts && Array.isArray(hunts) && hunts
                .filter((hunt: Hunt) => {
                  if (selectedSpecies === 'all') return true;
                  return hunt.species === selectedSpecies;
                })
                .filter((hunt: Hunt) => hunt.latitude && hunt.longitude)
                .map((hunt: Hunt) => (
                  <Marker
                    key={hunt.id}
                    position={[hunt.latitude, hunt.longitude]}
                    icon={huntIcon}
                  >
                    <Popup>
                      <div className="text-sm">
                        <div className="font-medium">{hunt.species}</div>
                        <div>{hunt.huntDate}</div>
                      </div>
                    </Popup>
                  </Marker>
                ))}
            </MapContainer>
          </div>
          
          {/* Statistics Section - Below Map */}
          <div className="bg-white border-t border-gray-200 p-4">
            <div className="space-y-4">
              {/* Basic Statistics */}
              <div className="space-y-3">
                <h3 className="font-medium text-sm">Statistik</h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Totalt antal jakter:</span>
                    <span className="font-medium">{hunts.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Vilt:</span>
                    <span className="font-medium">{hunts.filter(hunt => !SPECIES_CATEGORIES.Fågel?.includes(hunt.species)).length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Pass:</span>
                    <span className="font-medium">{huntingStands.length}</span>
                  </div>
                </div>
              </div>

              {/* Charts Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Pass Statistics Chart */}
                <div className="space-y-3">
                  <h3 className="font-medium text-sm">Mest framgångsrika Pass</h3>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={getStatisticsData()} layout="horizontal">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" fontSize={10} />
                        <YAxis type="category" dataKey="name" fontSize={10} width={60} />
                        <RechartsTooltip />
                        <Bar dataKey="count" fill="#16a34a" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Hunt Per Year Chart */}
                <div className="space-y-3">
                  <h3 className="font-medium text-sm">Jakter per år i Område</h3>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={getHuntsByYear()}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="year" fontSize={10} />
                        <YAxis fontSize={10} />
                        <RechartsTooltip />
                        <Bar dataKey="count" fill="#3b82f6" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Scrollable Content */}
        <div className="w-80 bg-white border-l border-gray-200 overflow-y-auto">
          <div className="p-4 space-y-6">
            
            {/* Map Controls */}
            <div className="space-y-3">
              <h3 className="font-medium text-sm">Visa på karta</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Område</span>
                  <Switch
                    checked={showWeHuntBoundaries}
                    onCheckedChange={setShowWeHuntBoundaries}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Såt</span>
                  <Switch
                    checked={showWeHuntStands}
                    onCheckedChange={setShowWeHuntStands}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Pass</span>
                  <Switch
                    checked={showHuntingStands}
                    onCheckedChange={setShowHuntingStands}
                  />
                </div>
                
                {/* Pass Search - Only show when Pass toggle is active */}
                {showHuntingStands && (
                  <div className="pl-4 space-y-2">
                    <Input
                      placeholder="Sök Pass..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="text-sm w-full"
                    />
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-sm">Vilt</span>
                  <Switch
                    checked={showHunts}
                    onCheckedChange={setShowHunts}
                  />
                </div>
              </div>
            </div>

            {/* Species Filter - Right under Vilt */}
            <div className="space-y-3">
              <h3 className="font-medium text-sm">Artfilter</h3>
              <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Välj art" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alla arter</SelectItem>
                  {Object.entries(SPECIES_CATEGORIES).map(([category, species]) => (
                    <div key={category}>
                      <div className="px-2 py-1.5 text-sm font-bold text-gray-900 bg-gray-50">
                        {category.charAt(0).toUpperCase() + category.slice(1).toLowerCase()}
                      </div>
                      {species.map((speciesName) => (
                        <SelectItem key={speciesName} value={speciesName}>
                          {speciesName.charAt(0).toUpperCase() + speciesName.slice(1)}
                        </SelectItem>
                      ))}
                    </div>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Drawing Controls */}
            <div className="space-y-3">
              <h3 className="font-medium text-sm">Redigera kartan</h3>
              <div className="space-y-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFullscreenEditor(true)}
                  className="w-full text-xs justify-start"
                >
                  <Edit className="h-3 w-3 mr-1" />
                  Område
                </Button>
                <Button
                  variant={drawingMode === 'area' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setDrawingMode(drawingMode === 'area' ? null : 'area')}
                  className="w-full text-xs justify-start"
                >
                  <MapPin className="h-3 w-3 mr-1" />
                  {drawingMode === 'area' ? 'Avsluta Såt' : 'Såt'}
                </Button>
                <Button
                  variant={drawingMode === 'stand' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setDrawingMode(drawingMode === 'stand' ? null : 'stand')}
                  className="w-full text-xs justify-start"
                >
                  <Target className="h-3 w-3 mr-1" />
                  {drawingMode === 'stand' ? 'Avsluta Pass' : 'Pass'}
                </Button>
              </div>
              {drawingMode && (
                <div className="text-xs text-gray-600 p-2 bg-gray-50 rounded">
                  {drawingMode === 'area' ? 'Klicka på kartan för att rita Såt-område, dubbelklicka för att slutföra' : 'Klicka på kartan för att placera Pass'}
                </div>
              )}
            </div>



            {/* Member Management */}
            <div className="space-y-3">
              <h3 className="font-medium text-sm">Jaktlag</h3>
              <div className="text-sm space-y-2">
                <div className="flex justify-between">
                  <span>Markägare:</span>
                  <span className="font-medium">1</span>
                </div>
                <div className="flex justify-between">
                  <span>Medlemmar:</span>
                  <span className="font-medium">{Math.max(0, members.length - 1)}</span>
                </div>
              </div>
              <div className="space-y-2">
                <Button
                  onClick={() => setShowMembersDialog(true)}
                  variant="outline"
                  className="w-full text-sm"
                  size="sm"
                >
                  <Users className="h-3 w-3 mr-1" />
                  Hantera medlemmar
                </Button>
              </div>
            </div>

          </div>
        </div>

        {/* Members Management Dialog */}
        <Dialog open={showMembersDialog} onOpenChange={setShowMembersDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Hantera jaktlag för {property.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-6">
              {/* Add New Member Section */}
              <div className="space-y-3">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-green-600" />
                  Bjud in ny medlem
                </h4>
                <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="memberEmail">E-postadress</Label>
                        <Input
                          id="memberEmail"
                          type="email"
                          placeholder="exempel@email.com"
                          value={newMemberEmail}
                          onChange={(e) => setNewMemberEmail(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="memberRole">Roll</Label>
                        <Select value={newMemberRole} onValueChange={setNewMemberRole}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="member">Medlem</SelectItem>
                            <SelectItem value="admin">Administratör</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <Button 
                      className="w-full"
                      onClick={() => {
                        if (newMemberEmail.trim()) {
                          // Add member logic here
                          toast({
                            title: "Inbjudan skickad",
                            description: `Inbjudan har skickats till ${newMemberEmail}`,
                          });
                          setNewMemberEmail("");
                          setNewMemberRole("member");
                        }
                      }}
                    >
                      <UserPlus className="h-4 w-4 mr-2" />
                      Skicka inbjudan
                    </Button>
                  </div>
                </div>
              </div>

              {/* Current Members */}
              <div className="space-y-3">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <Crown className="h-4 w-4 text-yellow-600" />
                  Markägare
                </h4>
                <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-yellow-200 rounded-full flex items-center justify-center">
                      <Crown className="h-4 w-4 text-yellow-600" />
                    </div>
                    <div>
                      <div className="font-medium text-sm">Du (Markägare)</div>
                      <div className="text-xs text-gray-500">Fullständig behörighet</div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-medium text-sm flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-600" />
                  Medlemmar ({Math.max(0, members.length - 1)})
                </h4>
                {members.filter((member: any) => member.role !== 'owner').length === 0 ? (
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-center">
                    <div className="text-sm text-gray-500">Inga medlemmar ännu</div>
                  </div>
                ) : (
                  members.filter((member: any) => member.role !== 'owner').map((member: any) => (
                    <div key={member.id} className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-200 rounded-full flex items-center justify-center">
                            {member.role === 'admin' ? (
                              <Shield className="h-4 w-4 text-blue-600" />
                            ) : (
                              <Users className="h-4 w-4 text-blue-600" />
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-sm">{member.username || member.email}</div>
                            <div className="text-xs text-gray-500">
                              {member.role === 'admin' ? 'Administratör' : 'Medlem'}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-700"
                          onClick={() => {
                            // Remove member logic here
                            toast({
                              title: "Medlem borttagen",
                              description: `${member.username || member.email} har tagits bort från jaktlaget`,
                            });
                          }}
                        >
                          <UserMinus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
        
        {/* Fullscreen Map Editor */}
        <FullscreenMapEditor
          isOpen={showFullscreenEditor}
          onClose={() => setShowFullscreenEditor(false)}
          property={property}
          existingAreas={areas}
          huntingStands={huntingStands}
          onSave={(coordinates, center) => {
            fetch(`/api/properties/${property.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                boundaryCoordinates: coordinates,
                centerLatitude: center.lat,
                centerLongitude: center.lng
              })
            }).then(() => {
              queryClient.invalidateQueries({ queryKey: ['/api/properties', property.id] });
              toast({
                title: "Område uppdaterat",
                description: "Jaktmarkens gränser har uppdaterats.",
              });
              setShowFullscreenEditor(false);
            });
          }}
          onStandUpdate={(stand) => {
            fetch(`/api/hunting-stands/${stand.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: stand.name,
                latitude: stand.latitude,
                longitude: stand.longitude
              })
            }).then(() => {
              queryClient.invalidateQueries({ queryKey: ['/api/properties', property.id, 'stands'] });
              toast({
                title: "Pass uppdaterat",
                description: "Pass har uppdaterats.",
              });
            });
          }}
          onStandDelete={(standId) => {
            fetch(`/api/hunting-stands/${standId}`, {
              method: 'DELETE'
            }).then(() => {
              queryClient.invalidateQueries({ queryKey: ['/api/properties', property.id, 'stands'] });
              toast({
                title: "Pass borttaget",
                description: "Pass har tagits bort.",
              });
            });
          }}
        />
      </div>
    </>
  );
}