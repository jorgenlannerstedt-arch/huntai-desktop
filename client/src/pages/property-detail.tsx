import { useEffect, useRef, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { MapContainer, TileLayer, Polygon, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Users, Calendar, Clock, MapPin, Maximize2, Minimize2, Target, NavigationIcon, Map, Trash2 } from "lucide-react";
import Navigation from "@/components/navigation";
import { Link } from "wouter";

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

export default function PropertyDetailPage() {
  const [, params] = useRoute("/property/:id");
  const [, setLocation] = useLocation();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHunters, setShowHunters] = useState(true);
  const [showWildlife, setShowWildlife] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [selectedSpecies, setSelectedSpecies] = useState<string>("all");
  const mapRef = useRef<L.Map | null>(null);
  const huntersLayerRef = useRef<L.LayerGroup | null>(null);
  const wildlifeLayerRef = useRef<L.LayerGroup | null>(null);
  const heatmapLayerRef = useRef<any>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: property, isLoading } = useQuery<PropertyDetailData>({
    queryKey: ['/api/properties', params?.id],
    enabled: !!params?.id,
  });

  const { data: hunts } = useQuery({
    queryKey: ['/api/properties', params?.id, 'hunts'],
    queryFn: () => fetch(`/api/properties/${params?.id}/hunts`).then(res => res.json()),
    enabled: !!params?.id,
  });

  const deletePropertyMutation = useMutation({
    mutationFn: async (propertyId: number) => {
      return fetch(`/api/properties/${propertyId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      }).then(res => {
        if (!res.ok) throw new Error('Kunde inte radera jaktmarken');
        return res.json();
      });
    },
    onSuccess: () => {
      toast({
        title: "Jaktmark raderad",
        description: "Jaktmarken har raderats framgångsrikt.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/properties'] });
      setLocation('/properties');
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error?.message || "Kunde inte radera jaktmarken.",
        variant: "destructive",
      });
    },
  });

  const handleDeleteProperty = () => {
    if (!property || !params?.id) return;
    
    if (window.confirm(`Är du säker på att du vill radera jaktmarken "${property.name}"? Detta kan inte ångras.`)) {
      deletePropertyMutation.mutate(parseInt(params.id));
    }
  };

  useEffect(() => {
    if (!property || !property.boundaryCoordinates || property.centerLatitude === undefined || property.centerLongitude === undefined) return;

    // Initialisera kartan
    if (!mapRef.current) {
      const map = L.map('property-detail-map').setView(
        [property.centerLatitude, property.centerLongitude],
        13
      );

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(map);

      mapRef.current = map;
    }

    const map = mapRef.current;

    // Rensa befintliga lager
    map.eachLayer((layer) => {
      if (layer instanceof L.Polygon) {
        map.removeLayer(layer);
      }
    });

    // Lägg till markgränser
    if (property.boundaryCoordinates && property.boundaryCoordinates.length > 0) {
      const polygon = L.polygon(property.boundaryCoordinates as L.LatLngExpression[], {
        color: '#f97316',
        weight: 3,
        fillColor: '#f97316',
        fillOpacity: 0.2
      }).addTo(map);

      polygon.bindPopup(`
        <div class="p-2">
          <h3 class="font-semibold">${property.name}</h3>
          <p class="text-sm text-gray-600">Gränspunkter: ${property.boundaryCoordinates?.length || 0}</p>
          <p class="text-sm text-gray-600">Centrum: ${property.centerLatitude?.toFixed(4) || 'N/A'}, ${property.centerLongitude?.toFixed(4) || 'N/A'}</p>
        </div>
      `);

      // Anpassa vyn till polygonen
      map.fitBounds(polygon.getBounds(), { padding: [20, 20] });
      
      // Skapa lager för jägare och vilt
      huntersLayerRef.current = L.layerGroup().addTo(map);
      wildlifeLayerRef.current = L.layerGroup().addTo(map);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [property]);

  // Uppdatera markörer när jaktdata laddas
  useEffect(() => {
    if (!mapRef.current || !huntersLayerRef.current || !wildlifeLayerRef.current || !hunts || !Array.isArray(hunts)) return;

    // Rensa befintliga markörer
    huntersLayerRef.current.clearLayers();
    wildlifeLayerRef.current.clearLayers();

    hunts.forEach((hunt: any) => {
      if (!hunt.latitude || !hunt.longitude) return;

      // Jägarposition (blå markör)
      if (showHunters) {
        const hunterIcon = L.divIcon({
          html: '<div class="w-3 h-3 bg-blue-500 border-2 border-white rounded-full shadow-lg"></div>',
          className: 'custom-marker',
          iconSize: [12, 12],
          iconAnchor: [6, 6]
        });

        const hunterMarker = L.marker([hunt.latitude, hunt.longitude], { icon: hunterIcon });
        hunterMarker.bindPopup(`
          <div class="p-2 min-w-[200px]">
            <h4 class="font-semibold text-blue-600">Jägarposition</h4>
            <p class="text-sm"><strong>Jägare:</strong> ${hunt.user?.firstName || 'Okänd'} ${hunt.user?.lastName || ''}</p>
            <p class="text-sm"><strong>Datum:</strong> ${new Date(hunt.huntDate).toLocaleDateString('sv-SE')}</p>
            <p class="text-sm"><strong>Tid:</strong> ${hunt.huntTime || 'Ej angivet'}</p>
            <p class="text-sm"><strong>Väder:</strong> ${hunt.weather || 'Ej angivet'}</p>
          </div>
        `);
        huntersLayerRef.current!.addLayer(hunterMarker);
      }

      // Fällt vilt (röd markör om det finns shot)
      if (showWildlife && hunt.shotTaken) {
        const wildlifeIcon = L.divIcon({
          html: '<div class="w-3 h-3 bg-red-500 border-2 border-white rounded-full shadow-lg"></div>',
          className: 'custom-marker',
          iconSize: [12, 12],
          iconAnchor: [6, 6]
        });

        const wildlifeMarker = L.marker([hunt.latitude, hunt.longitude], { icon: wildlifeIcon });
        wildlifeMarker.bindPopup(`
          <div class="p-2 min-w-[200px]">
            <h4 class="font-semibold text-red-600">Fällt vilt</h4>
            <p class="text-sm"><strong>Art:</strong> ${hunt.species}</p>
            <p class="text-sm"><strong>Datum:</strong> ${new Date(hunt.huntDate).toLocaleDateString('sv-SE')}</p>
            <p class="text-sm"><strong>Tid:</strong> ${hunt.huntTime || 'Ej angivet'}</p>
            <p class="text-sm"><strong>Avstånd:</strong> ${hunt.shotDistance || 'Ej angivet'} m</p>
            <p class="text-sm"><strong>Ammunition:</strong> ${hunt.ammunitionType || 'Ej angivet'}</p>
            ${hunt.animalWeight ? `<p class="text-sm"><strong>Vikt:</strong> ${hunt.animalWeight} kg</p>` : ''}
          </div>
        `);
        wildlifeLayerRef.current!.addLayer(wildlifeMarker);
      }
    });
  }, [hunts, showHunters, showWildlife]);

  // Skapa heatmap-lager
  useEffect(() => {
    if (!mapRef.current || !hunts || !Array.isArray(hunts)) return;

    // Rensa befintligt heatmap-lager
    if (heatmapLayerRef.current) {
      mapRef.current.removeLayer(heatmapLayerRef.current);
    }

    if (showHeatmap) {
      heatmapLayerRef.current = L.layerGroup();

      // Filtrera jakter baserat på vald art
      const filteredHunts = hunts.filter((hunt: any) => {
        if (selectedSpecies === "all") return true;
        return hunt.species?.toLowerCase() === selectedSpecies.toLowerCase();
      });

      // Skapa heatmap-punkter
      filteredHunts.forEach((hunt: any) => {
        if (!hunt.latitude || !hunt.longitude) return;

        // Skapa en cirkel för varje jakt med gradient-effekt
        const circle = L.circle([hunt.latitude, hunt.longitude], {
          color: '#ff4444',
          fillColor: '#ff4444',
          fillOpacity: 0.3,
          radius: 100, // 100 meter radie
          weight: 2
        });

        circle.bindPopup(`
          <div class="p-2">
            <h4 class="font-semibold text-red-600">Heatmap-punkt</h4>
            <p class="text-sm"><strong>Art:</strong> ${hunt.species}</p>
            <p class="text-sm"><strong>Datum:</strong> ${new Date(hunt.huntDate).toLocaleDateString('sv-SE')}</p>
            <p class="text-sm"><strong>Jägare:</strong> ${hunt.user?.firstName || 'Okänd'}</p>
          </div>
        `);

        heatmapLayerRef.current!.addLayer(circle);
      });

      mapRef.current.addLayer(heatmapLayerRef.current);
    }
  }, [hunts, showHeatmap, selectedSpecies]);

  // Hantera visning/döljning av lager
  useEffect(() => {
    if (!mapRef.current || !huntersLayerRef.current || !wildlifeLayerRef.current) return;

    if (showHunters) {
      mapRef.current.addLayer(huntersLayerRef.current);
    } else {
      mapRef.current.removeLayer(huntersLayerRef.current);
    }

    if (showWildlife) {
      mapRef.current.addLayer(wildlifeLayerRef.current);
    } else {
      mapRef.current.removeLayer(wildlifeLayerRef.current);
    }
  }, [showHunters, showWildlife]);

  useEffect(() => {
    if (mapRef.current) {
      setTimeout(() => {
        mapRef.current?.invalidateSize();
      }, 100);
    }
  }, [isFullscreen]);

  // Cleanup när komponenten avmonteras
  useEffect(() => {
    return () => {
      if (heatmapLayerRef.current && mapRef.current) {
        mapRef.current.removeLayer(heatmapLayerRef.current);
      }
    };
  }, []);

  if (isLoading) {
    return (
      <>
        <Navigation />
        <div className="container mx-auto p-6">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Laddar markdetaljer...</p>
          </div>
        </div>
      </>
    );
  }

  if (!property) {
    return (
      <>
        <Navigation />
        <div className="container mx-auto p-6">
          <div className="text-center py-12">
            <p className="text-gray-600 dark:text-gray-400">Jaktmark hittades inte</p>
            <Link href="/properties">
              <Button className="mt-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Tillbaka till jaktmark
              </Button>
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <div className={`${isFullscreen ? 'fixed inset-0 z-50 bg-white dark:bg-gray-900' : 'container mx-auto p-6'}`}>
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-4">
            <Link href="/properties">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Tillbaka
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{property.name}</h1>
              <div className="flex items-center mt-2 space-x-4">
                <Badge variant={property.isActive ? "default" : "secondary"}>
                  {property.isActive ? "Aktiv" : "Inaktiv"}
                </Badge>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {property.memberCount} medlem{property.memberCount !== 1 ? "mar" : ""}
                </span>
              </div>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsFullscreen(!isFullscreen)}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4 mr-2" />
            ) : (
              <Maximize2 className="h-4 w-4 mr-2" />
            )}
            {isFullscreen ? "Minimera" : "Fullskärm"}
          </Button>
        </div>

        <div className={`${isFullscreen ? 'h-[calc(100vh-120px)]' : 'h-96'} flex gap-6 transition-all duration-300`}>
          {/* Informationspanel */}
          <Card className="w-80 flex-shrink-0">
            <CardHeader>
              <CardTitle className="text-lg">Markinformation</CardTitle>
              {property.description && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                  {property.description}
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center text-sm">
                  <Users className="h-4 w-4 mr-2 text-gray-500" />
                  <span>{property.memberCount} medlem{property.memberCount !== 1 ? "mar" : ""}</span>
                </div>
                <div className="flex items-center text-sm">
                  <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                  <span>Skapad {new Date(property.createdAt).toLocaleDateString('sv-SE')}</span>
                </div>
                <div className="flex items-center text-sm">
                  <Clock className="h-4 w-4 mr-2 text-gray-500" />
                  <span>Senast ändrad {new Date(property.updatedAt).toLocaleDateString('sv-SE')}</span>
                </div>
                <div className="flex items-center text-sm">
                  <MapPin className="h-4 w-4 mr-2 text-gray-500" />
                  <span>Centrum: {property.centerLatitude?.toFixed(4)}, {property.centerLongitude?.toFixed(4)}</span>
                </div>
              </div>
              
              <div className="border-t pt-4">
                <h4 className="font-medium text-sm mb-3">Kartlager</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <NavigationIcon className="h-4 w-4 text-blue-500" />
                      <span className="text-sm">Jägare</span>
                    </div>
                    <Switch
                      checked={showHunters}
                      onCheckedChange={setShowHunters}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-red-500" />
                      <span className="text-sm">Fällt vilt</span>
                    </div>
                    <Switch
                      checked={showWildlife}
                      onCheckedChange={setShowWildlife}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Map className="h-4 w-4 text-orange-500" />
                      <span className="text-sm">Heatmap</span>
                    </div>
                    <Switch
                      checked={showHeatmap}
                      onCheckedChange={setShowHeatmap}
                    />
                  </div>
                  {showHeatmap && (
                    <div className="ml-6">
                      <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Välj art" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Alla arter</SelectItem>
                          <SelectItem value="rådjur">Rådjur</SelectItem>
                          <SelectItem value="älg">Älg</SelectItem>
                          <SelectItem value="vildsvin">Vildsvin</SelectItem>
                          <SelectItem value="björn">Björn</SelectItem>
                          <SelectItem value="varg">Varg</SelectItem>
                          <SelectItem value="lodjur">Lodjur</SelectItem>
                          <SelectItem value="räv">Räv</SelectItem>
                          <SelectItem value="hare">Hare</SelectItem>
                          <SelectItem value="fasan">Fasan</SelectItem>
                          <SelectItem value="rapphöna">Rapphöna</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-sm mb-2">Åtgärder</h4>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleDeleteProperty}
                  disabled={deletePropertyMutation.isPending}
                  className="w-full"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  {deletePropertyMutation.isPending ? 'Raderar...' : 'Radera jaktmark'}
                </Button>
              </div>

              <div className="border-t pt-4">
                <h4 className="font-medium text-sm mb-2">Markgränser</h4>
                <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                  <div>Gränspunkter: {property.boundaryCoordinates?.length || 0}</div>
                  {property.boundaryCoordinates && property.boundaryCoordinates.length > 0 && (
                    <div>
                      <p className="mb-1">Första 5 koordinaterna:</p>
                      <div className="max-h-32 overflow-y-auto space-y-1 text-xs font-mono">
                        {property.boundaryCoordinates.slice(0, 5).map((coord, index) => (
                          <div key={index} className="flex justify-between">
                            <span>Punkt {index + 1}:</span>
                            <span>{coord[0].toFixed(6)}, {coord[1].toFixed(6)}</span>
                          </div>
                        ))}
                        {property.boundaryCoordinates.length > 5 && (
                          <div className="text-gray-500">
                            ... och {property.boundaryCoordinates.length - 5} till
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
          
          {/* Karta */}
          <div className="flex-1 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
            <div id="property-detail-map" className="w-full h-full" />
          </div>
        </div>
      </div>
    </>
  );
}