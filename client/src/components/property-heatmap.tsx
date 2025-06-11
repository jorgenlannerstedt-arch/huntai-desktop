import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapContainer, TileLayer, Polygon, Marker, Popup, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Calendar, MapPin, Target, Users } from "lucide-react";
import "leaflet/dist/leaflet.css";
import { SPECIES_OPTIONS } from "../../../shared/schema";

interface PropertyHeatmapProps {
  propertyId: number;
  className?: string;
}

interface HuntData {
  id: number;
  species: string;
  huntDate: string;
  latitude: number;
  longitude: number;
  shootingDistance: number | null;
  weapon: string | null;
  user: {
    id: string;
    username: string;
    firstName?: string;
    lastName?: string;
  };
}

interface PropertyData {
  id: number;
  name: string;
  description?: string;
  boundaryCoordinates: number[][];
  centerLatitude: number;
  centerLongitude: number;
  memberCount: number;
}

function LocationFinder({ onLocationFound }: { onLocationFound: (lat: number, lng: number) => void }) {
  const map = useMap();

  const findLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          map.setView([lat, lng], 15);
          onLocationFound(lat, lng);
        },
        (error) => {
          console.error("Error getting location:", error);
          alert("Kunde inte hämta din position. Kontrollera att platsåtkomst är aktiverat.");
        }
      );
    } else {
      alert("Geolocation stöds inte av din webbläsare.");
    }
  };

  useEffect(() => {
    (map as any).findUserLocation = findLocation;
  }, [map]);

  return null;
}

function HuntMarkers({ hunts, getSpeciesIcon }: { hunts: HuntData[], getSpeciesIcon: (species: string) => L.DivIcon }) {
  return (
    <>
      {hunts.map((hunt: HuntData) => (
        <Marker
          key={`hunt-${hunt.id}-${hunt.species}`}
          position={[hunt.latitude, hunt.longitude]}
          icon={getSpeciesIcon(hunt.species)}
        >
          <Popup>
            <div className="p-2 min-w-48">
              <h3 className="font-bold text-gray-900 mb-2">
                {hunt.species}
              </h3>
              <div className="text-sm text-gray-600 space-y-1">
                <div>
                  <strong>Jägare:</strong> {hunt.user.firstName && hunt.user.lastName 
                    ? `${hunt.user.firstName} ${hunt.user.lastName}`
                    : hunt.user.username || 'Okänd jägare'}
                </div>
                <div>
                  <strong>Datum:</strong> {new Date(hunt.huntDate).toLocaleDateString('sv-SE')}
                </div>
                {hunt.shootingDistance && (
                  <div>
                    <strong>Skottavstånd:</strong> {hunt.shootingDistance}m
                  </div>
                )}
                {hunt.weapon && (
                  <div>
                    <strong>Vapen:</strong> {hunt.weapon}
                  </div>
                )}
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </>
  );
}

function HeatmapLayer({ hunts }: { hunts: HuntData[] }) {
  const map = useMap();

  useEffect(() => {
    console.log('Creating canvas heatmap with', hunts.length, 'hunts');
    
    // Remove existing canvas overlay
    const existingCanvas = document.querySelector('.heatmap-canvas');
    if (existingCanvas) {
      existingCanvas.remove();
    }

    if (hunts.length === 0) return;

    // Create canvas element
    const canvas = document.createElement('canvas');
    canvas.className = 'heatmap-canvas';
    canvas.style.position = 'absolute';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '500';
    
    const mapContainer = map.getContainer();
    const mapSize = map.getSize();
    canvas.width = mapSize.x;
    canvas.height = mapSize.y;
    
    mapContainer.appendChild(canvas);
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Create gradient for heatmap
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 50);
    gradient.addColorStop(0, 'rgba(255, 0, 0, 0.8)');
    gradient.addColorStop(0.3, 'rgba(255, 100, 0, 0.6)');
    gradient.addColorStop(0.6, 'rgba(255, 200, 0, 0.4)');
    gradient.addColorStop(1, 'rgba(255, 255, 0, 0.1)');

    // Draw heat points
    hunts.forEach(hunt => {
      const point = map.latLngToContainerPoint([hunt.latitude, hunt.longitude]);
      
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = gradient;
      ctx.save();
      ctx.translate(point.x, point.y);
      ctx.fillRect(-50, -50, 100, 100);
      ctx.restore();
    });

    console.log('Canvas heatmap created successfully');

    // Update canvas on map events
    const updateCanvas = () => {
      const newSize = map.getSize();
      canvas.width = newSize.x;
      canvas.height = newSize.y;
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      hunts.forEach(hunt => {
        const point = map.latLngToContainerPoint([hunt.latitude, hunt.longitude]);
        
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = gradient;
        ctx.save();
        ctx.translate(point.x, point.y);
        ctx.fillRect(-50, -50, 100, 100);
        ctx.restore();
      });
    };

    map.on('zoom', updateCanvas);
    map.on('move', updateCanvas);

    return () => {
      map.off('zoom', updateCanvas);
      map.off('move', updateCanvas);
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    };
  }, [hunts, map]);

  return null;
}

export default function PropertyHeatmap({ propertyId, className = "" }: PropertyHeatmapProps) {
  const [selectedUserId, setSelectedUserId] = useState<string>("all");
  const [selectedSpecies, setSelectedSpecies] = useState<string>("all");
  const [isHeatmapMode, setIsHeatmapMode] = useState<boolean>(false);
  const [mapCenter, setMapCenter] = useState<[number, number]>([59.3293, 18.0686]);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [mapRef, setMapRef] = useState<any>(null);

  const { data: property } = useQuery<PropertyData>({
    queryKey: [`/api/properties/${propertyId}`],
  });

  const { data: hunts = [] } = useQuery<HuntData[]>({
    queryKey: [`/api/properties/${propertyId}/hunts`, selectedUserId],
    queryFn: () => {
      const url = selectedUserId === "all" 
        ? `/api/properties/${propertyId}/hunts`
        : `/api/properties/${propertyId}/hunts?userId=${selectedUserId}`;
      return fetch(url).then(res => res.json());
    },
  });

  const { data: members = [] } = useQuery<any[]>({
    queryKey: [`/api/properties/${propertyId}/members`],
  });

  // Use complete species list from schema instead of just hunts data
  const uniqueSpecies = SPECIES_OPTIONS;
  
  // In heatmap mode, always show all species for proper heat visualization
  const filteredHunts = hunts.filter((hunt: HuntData) => {
    const userFilter = selectedUserId === "all" || hunt.user.id === selectedUserId;
    const speciesFilter = isHeatmapMode || selectedSpecies === "all" || hunt.species === selectedSpecies;
    return userFilter && speciesFilter;
  });


  const huntStats = calculateHuntStats(filteredHunts);

  useEffect(() => {
    if (property) {
      setMapCenter([property.centerLatitude, property.centerLongitude]);
    }
  }, [property]);

  const handleLocationFound = (lat: number, lng: number) => {
    setUserLocation([lat, lng]);
    setMapCenter([lat, lng]);
  };

  const findMyLocation = () => {
    if (mapRef?.findUserLocation) {
      mapRef.findUserLocation();
    }
  };

  function calculateHuntStats(hunts: HuntData[]) {
    const totalHunts = hunts.length;
    const uniqueHunters = new Set(hunts.map(h => h.user.id)).size;
    const speciesCount = new Set(hunts.map(h => h.species)).size;
    const avgDistance = hunts
      .filter(h => h.shootingDistance)
      .reduce((sum, h) => sum + (h.shootingDistance || 0), 0) / 
      hunts.filter(h => h.shootingDistance).length || 0;

    return {
      totalHunts,
      uniqueHunters,
      speciesCount,
      avgDistance: Math.round(avgDistance),
    };
  }

  const getSpeciesIcon = (species: string): L.DivIcon => {
    const iconMap: { [key: string]: string } = {
      "älg": "🦌",
      "rådjur": "🦌", 
      "vildsvin": "🐗",
      "björn": "🐻",
      "varg": "🐺",
      "lo": "🦫",
      "bäver": "🦫",
    };

    const emoji = iconMap[species.toLowerCase()] || "🎯";
    
    return L.divIcon({
      className: 'custom-hunt-marker',
      html: `<div style="font-size: 20px; text-align: center;">${emoji}</div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
  };

  if (!property) {
    return (
      <div className={`${className} animate-pulse`}>
        <div className="h-96 bg-gray-200 rounded-lg"></div>
      </div>
    );
  }

  // Convert boundary coordinates for Leaflet format
  const boundaryPositions = property.boundaryCoordinates?.map(coord => 
    [coord[0], coord[1]] as [number, number]
  ) || [];

  return (
    <div className={className}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          {property.name}
        </h2>
        {property.description && (
          <p className="text-gray-600 dark:text-gray-300">
            {property.description}
          </p>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Target className="h-8 w-8 text-orange-600 mr-3" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {huntStats.totalHunts}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Jakter
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {huntStats.uniqueHunters}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Jägare
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <MapPin className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {huntStats.speciesCount}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Arter
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Calendar className="h-8 w-8 text-purple-600 mr-3" />
              <div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {huntStats.avgDistance || 0}m
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Snitt avstånd
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Heatmap Toggle */}
      <div className="mb-6">
        <div className="flex items-center space-x-3">
          <Switch 
            checked={isHeatmapMode} 
            onCheckedChange={(checked) => {
              setIsHeatmapMode(checked);
              // Always set to "all" when enabling heatmap
              setSelectedSpecies("all");
            }}
          />
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Visa som heatmap
          </label>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Rött visar områden med hög koncentration av nedlagt vilt
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="flex-1 min-w-48">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Filtrera jägare
          </label>
          <Select value={selectedUserId} onValueChange={setSelectedUserId}>
            <SelectTrigger>
              <SelectValue placeholder="Välj jägare" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alla jägare</SelectItem>
              {Array.isArray(members) && members.map((member: any) => (
                <SelectItem key={member.userId} value={member.userId}>
                  {member.user?.firstName && member.user?.lastName 
                    ? `${member.user.firstName} ${member.user.lastName}`
                    : member.user?.username || 'Okänd jägare'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1 min-w-48">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Filtrera art
          </label>
          <Select 
            value={selectedSpecies} 
            onValueChange={setSelectedSpecies}
            disabled={isHeatmapMode}
          >
            <SelectTrigger>
              <SelectValue placeholder="Välj art" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alla arter</SelectItem>
              {uniqueSpecies.map((species) => (
                <SelectItem key={species} value={species}>
                  {species}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {isHeatmapMode && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Artfilter är inaktiverat i heatmap-läge
            </p>
          )}
        </div>
      </div>

      {/* Map */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Jaktkarta</span>
            <Badge variant="secondary">
              {filteredHunts.length} jakter visas
            </Badge>
          </CardTitle>
          <CardDescription>
            Orange område visar markgränser. Ikoner markerar jaktpositioner.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            {/* Find my location button */}
            <div className="absolute top-4 right-4 z-10">
              <Button
                size="sm"
                variant="secondary"
                onClick={findMyLocation}
                className="bg-white hover:bg-gray-100 shadow-md"
                title="Hitta min plats"
              >
                <MapPin className="h-4 w-4" />
              </Button>
            </div>
            
            <MapContainer
              center={mapCenter}
              zoom={14}
              className="w-full h-96 rounded-lg"
              style={{ height: '400px' }}
              ref={setMapRef}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              
              <LocationFinder onLocationFound={handleLocationFound} />

              {/* Property boundary */}
              {boundaryPositions.length >= 3 && (
                <Polygon
                  positions={boundaryPositions}
                  pathOptions={{
                    color: '#FF6B35',
                    weight: 3,
                    opacity: 0.8,
                    fillColor: '#FF6B35',
                    fillOpacity: isHeatmapMode ? 0 : 0.1, // No fill in heatmap mode
                  }}
                />
              )}

              {/* User location marker */}
              {userLocation && (
                <Marker
                  position={userLocation}
                  icon={L.divIcon({
                    className: 'user-location-marker',
                    html: `<div style="background: #2563eb; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 8px rgba(37,99,235,0.5); animation: pulse 2s infinite;"></div>`,
                    iconSize: [16, 16],
                    iconAnchor: [8, 8],
                  })}
                />
              )}

              {/* Hunt markers or heatmap */}
              {isHeatmapMode ? (
                <HeatmapLayer hunts={hunts} />
              ) : (
                <HuntMarkers hunts={filteredHunts} getSpeciesIcon={getSpeciesIcon} />
              )}
            </MapContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}