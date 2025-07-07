import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Users, Calendar, Clock, MapPin, Maximize2, Minimize2, Target, NavigationIcon, Map, Trash2, X, UserPlus, Mail, Edit, Plus, Phone, UserMinus, Shield, Crown, QrCode, Copy, BarChart3, Upload } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts";
import Navigation from "@/components/navigation";
import { Link } from "wouter";
import BackButton from "@/components/back-button";
import { SPECIES_OPTIONS, SPECIES_CATEGORIES } from "@shared/schema";
import { Textarea } from "@/components/ui/textarea";
import QRCodeComponent from "@/components/qr-code";
import { MapContainer, TileLayer, Marker, Popup, Polygon, useMapEvents, Tooltip as LeafletTooltip } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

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
  user?: { username: string; firstName?: string; lastName?: string };
  subspecies?: string;
}

// Component to handle map resize when fullscreen changes
function MapResizer({ isFullscreen }: { isFullscreen: boolean }) {
  const mapRef = useRef<any>(null);
  
  useEffect(() => {
    if (mapRef.current) {
      const map = mapRef.current;
      // Delay the resize to allow DOM update
      setTimeout(() => {
        map.invalidateSize();
      }, 100);
    }
  }, [isFullscreen]);
  
  return null;
}

// Fix for Leaflet default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function PropertyDetailPage() {
  const [, params] = useRoute("/property/:id");
  const [location, setLocation] = useLocation();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedSpecies, setSelectedSpecies] = useState("all");
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [showStands, setShowStands] = useState(true);
  const [showBoundary, setShowBoundary] = useState(true);
  const [showWildlife, setShowWildlife] = useState(true);
  const [showStandNames, setShowStandNames] = useState(false);
  const [mapType, setMapType] = useState<'satellite' | 'terrain' | 'street'>('satellite');
  const [statisticsSpeciesFilter, setStatisticsSpeciesFilter] = useState("all");
  const [huntingStandSearch, setHuntingStandSearch] = useState("");
  const [editingStand, setEditingStand] = useState<any>(null);
  const [standEditName, setStandEditName] = useState("");
  const [showRenameDialog, setShowRenameDialog] = useState(false);
  const [newPropertyName, setNewPropertyName] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: property, isLoading, error } = useQuery<PropertyDetailData>({
    queryKey: ['/api/properties', params?.id],
    queryFn: () => fetch(`/api/properties/${params?.id}`).then(res => {
      if (!res.ok) throw new Error('Failed to fetch property');
      return res.json();
    }),
    enabled: !!params?.id,
  });

  const { data: hunts } = useQuery<Hunt[]>({
    queryKey: ['/api/properties', params?.id, 'hunts'],
    queryFn: () => fetch(`/api/properties/${params?.id}/hunts`).then(res => res.json()),
    enabled: !!params?.id,
  });

  const { data: huntingStands } = useQuery({
    queryKey: ['/api/properties', params?.id, 'stands'],
    queryFn: () => fetch(`/api/properties/${params?.id}/stands`).then(res => res.json()),
    enabled: !!params?.id,
  });

  const { data: areas } = useQuery({
    queryKey: ['/api/properties', params?.id, 'areas'],
    queryFn: () => fetch(`/api/properties/${params?.id}/areas`).then(res => res.json()),
    enabled: !!params?.id,
  });

  const { data: members } = useQuery({
    queryKey: ['/api/properties', params?.id, 'members'],
    queryFn: () => fetch(`/api/properties/${params?.id}/members`).then(res => res.json()),
    enabled: !!params?.id,
  });

  const { data: passStatistics } = useQuery({
    queryKey: ['/api/properties', params?.id, 'pass-statistics'],
    queryFn: () => fetch(`/api/properties/${params?.id}/pass-statistics`).then(res => res.json()),
    enabled: !!params?.id,
  });

  const getSpeciesDisplayName = (species: string) => {
    return species.charAt(0).toUpperCase() + species.slice(1);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Laddar jaktmark...</p>
        </div>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="text-red-500 mb-4">⚠️</div>
          <p className="text-gray-600">Kunde inte ladda jaktmark</p>
          <Button onClick={() => window.location.reload()} className="mt-4">
            Försök igen
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" style={{ 
      backgroundImage: `url(/api/property-background)`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat'
    }}>
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="mb-6">
          <BackButton text="Tillbaka till Jaktminnen" />
          <div className="text-left">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900">
                Jaktmark – {property?.name || 'Laddar...'}
              </h1>
              {(property?.name?.includes("Importerad") || property?.name?.includes("Import")) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setNewPropertyName(property.name);
                    setShowRenameDialog(true);
                  }}
                  className="p-1 h-auto text-gray-600 hover:text-gray-900"
                >
                  <Edit className="h-4 w-4" />
                </Button>
              )}
            </div>
            <div className="flex items-center gap-6 text-sm text-gray-600 mt-2">
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                <span>{property?.memberCount || 0} medlemmar</span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4" />
                <span>Skapad {new Date(property?.createdAt || Date.now()).toLocaleDateString('sv-SE')}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>Ändrad {new Date(property?.updatedAt || Date.now()).toLocaleDateString('sv-SE')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Map Section */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle>Karta</CardTitle>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setLocation(`/property/${params?.id}/edit`)}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Redigera kartan
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsFullscreen(!isFullscreen)}
                  >
                    {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className={`${isFullscreen ? 'fixed inset-0 z-50 bg-white' : 'h-96'}`}>
                  <MapContainer
                    center={[property.centerLatitude || 59.3293, property.centerLongitude || 18.0686]}
                    zoom={13}
                    style={{ height: '100%', width: '100%' }}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
                      url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                    />
                    <MapResizer isFullscreen={isFullscreen} />
                    
                    {/* Property boundary */}
                    {property.boundaryCoordinates && Array.isArray(property.boundaryCoordinates) && property.boundaryCoordinates.length > 0 && (
                      <Polygon
                        positions={property.boundaryCoordinates as [number, number][]}
                        pathOptions={{
                          color: '#ff7800',
                          weight: 3,
                          opacity: 0.8,
                          fillColor: '#ff7800',
                          fillOpacity: 0.2
                        }}
                      >
                        <Popup>
                          <div className="p-2">
                            <h3 className="font-semibold">{property.name}</h3>
                            {property.description && (
                              <p className="text-sm text-gray-600">{property.description}</p>
                            )}
                          </div>
                        </Popup>
                      </Polygon>
                    )}

                    {/* Hunt markers */}
                    {hunts && hunts.length > 0 && hunts
                      .filter((hunt: Hunt) => selectedSpecies === 'all' || hunt.species === selectedSpecies)
                      .map((hunt: Hunt) => (
                        <Marker
                          key={hunt.id}
                          position={[hunt.latitude, hunt.longitude]}
                          icon={L.divIcon({
                            className: 'custom-hunt-marker',
                            html: `<div class="w-4 h-4 rounded-full bg-green-600 border-2 border-white shadow-lg"></div>`,
                            iconSize: [16, 16],
                            iconAnchor: [8, 8]
                          })}
                        >
                          <Popup>
                            <div className="p-2 min-w-[200px]">
                              <h3 className="font-semibold text-sm mb-2">
                                Fällt {hunt.species}
                              </h3>
                              <div className="space-y-1 text-xs">
                                <p><span className="font-medium">Datum:</span> {new Date(hunt.huntDate).toLocaleDateString('sv-SE')}</p>
                                <p><span className="font-medium">Tid:</span> {hunt.huntTime}</p>
                                {hunt.shootingDistance && <p><span className="font-medium">Skottavstånd:</span> {hunt.shootingDistance}m</p>}
                                {hunt.notes && <p><span className="font-medium">Anteckningar:</span> {hunt.notes}</p>}
                              </div>
                            </div>
                          </Popup>
                        </Marker>
                      ))}

                    {/* Hunting stands */}
                    {huntingStands && huntingStands.length > 0 && huntingStands.map((stand: any) => (
                      <Marker
                        key={`stand-${stand.id}`}
                        position={[stand.latitude, stand.longitude]}
                        icon={L.divIcon({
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
                          ">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                              <circle cx="12" cy="12" r="10"/>
                              <circle cx="12" cy="12" r="6"/>
                              <circle cx="12" cy="12" r="2"/>
                            </svg>
                          </div>`,
                          iconSize: [28, 28],
                          iconAnchor: [14, 14]
                        })}
                      >
                        <Popup>
                          <div className="text-sm">
                            <div className="font-semibold mb-2">{stand.name}</div>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingStand(stand);
                                  setStandEditName(stand.name);
                                }}
                                className="text-xs px-2 py-1 h-6"
                              >
                                <Edit className="h-3 w-3 mr-1" />
                                Redigera
                              </Button>
                            </div>
                          </div>
                        </Popup>
                      </Marker>
                    ))}
                  </MapContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Species Filter */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Artfilter</CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
                  <SelectTrigger>
                    <SelectValue placeholder="Välj art" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alla arter</SelectItem>
                    {SPECIES_CATEGORIES.KLÖVVILT.map((species) => (
                      <SelectItem key={species} value={species}>
                        {getSpeciesDisplayName(species)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* Statistics */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  Statistik
                </CardTitle>
              </CardHeader>
              <CardContent>
                {passStatistics && passStatistics.length > 0 ? (
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={passStatistics}>
                        <XAxis dataKey="passName" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <RechartsTooltip />
                        <Bar dataKey="count" fill="#f97316" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Ingen statistik tillgänglig</p>
                )}
              </CardContent>
            </Card>

            {/* Team Management */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Hantera jaktlag för denna mark</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Medlemmar ({members?.length || 0})</span>
                    <Button size="sm" variant="outline">
                      <UserPlus className="h-4 w-4 mr-2" />
                      Bjud in
                    </Button>
                  </div>
                  
                  <div className="space-y-2">
                    {members?.map((member: any) => (
                      <div key={member.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <div>
                          <p className="text-sm font-medium">{member.user?.username || 'Okänd'}</p>
                          <p className="text-xs text-gray-500">{member.role}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Rename Dialog */}
      <Dialog open={showRenameDialog} onOpenChange={setShowRenameDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Byt namn på jaktmark</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="propertyName">Marknamn</Label>
              <Input
                id="propertyName"
                value={newPropertyName}
                onChange={(e) => setNewPropertyName(e.target.value)}
                placeholder="Ange nytt namn"
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  if (!newPropertyName.trim()) return;
                  
                  fetch(`/api/properties/${property.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: newPropertyName.trim() })
                  })
                    .then(() => {
                      queryClient.invalidateQueries({ queryKey: ['/api/properties', params?.id] });
                      toast({
                        title: "Namn uppdaterat",
                        description: `Jaktmarken har döpts om till "${newPropertyName.trim()}".`,
                      });
                      setShowRenameDialog(false);
                    })
                    .catch(() => {
                      toast({
                        title: "Fel",
                        description: "Kunde inte uppdatera namnet.",
                        variant: "destructive",
                      });
                    });
                }}
                disabled={!newPropertyName.trim()}
                className="flex-1"
              >
                Spara
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowRenameDialog(false)}
              >
                Avbryt
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}