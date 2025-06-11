import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapContainer, TileLayer, Polygon, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, MapPin, Target, Users } from "lucide-react";
import "leaflet/dist/leaflet.css";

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

export default function PropertyHeatmap({ propertyId, className = "" }: PropertyHeatmapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string>("all");
  const [selectedSpecies, setSelectedSpecies] = useState<string>("all");
  const [propertyPolygon, setPropertyPolygon] = useState<google.maps.Polygon | null>(null);
  const [huntMarkers, setHuntMarkers] = useState<google.maps.Marker[]>([]);

  const { data: property } = useQuery({
    queryKey: [`/api/properties/${propertyId}`],
  });

  const { data: hunts = [] } = useQuery({
    queryKey: [`/api/properties/${propertyId}/hunts`, selectedUserId],
    queryFn: () => {
      const url = selectedUserId === "all" 
        ? `/api/properties/${propertyId}/hunts`
        : `/api/properties/${propertyId}/hunts?userId=${selectedUserId}`;
      return fetch(url).then(res => res.json());
    },
  });

  const { data: members = [] } = useQuery({
    queryKey: [`/api/properties/${propertyId}/members`],
  });

  const filteredHunts = hunts.filter((hunt: HuntData) => 
    selectedSpecies === "all" || hunt.species === selectedSpecies
  );

  const uniqueSpecies = [...new Set(hunts.map((hunt: HuntData) => hunt.species))];
  const huntStats = calculateHuntStats(filteredHunts);

  useEffect(() => {
    const initMap = async () => {
      if (!mapRef.current || !property) return;

      const loader = new Loader({
        apiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
        version: "weekly",
        libraries: ["visualization"],
      });

      try {
        const google = await loader.load();
        
        const mapInstance = new google.maps.Map(mapRef.current, {
          center: { lat: property.centerLatitude, lng: property.centerLongitude },
          zoom: 14,
          mapTypeId: google.maps.MapTypeId.SATELLITE,
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: true,
          scaleControl: true,
          streetViewControl: false,
          rotateControl: false,
          fullscreenControl: true,
        });

        setMap(mapInstance);
        setIsMapLoaded(true);

        // Draw property boundary
        drawPropertyBoundary(mapInstance, property);

      } catch (error) {
        console.error("Error loading Google Maps:", error);
      }
    };

    initMap();
  }, [property]);

  useEffect(() => {
    if (map && isMapLoaded) {
      updateHuntMarkers();
    }
  }, [map, isMapLoaded, filteredHunts]);

  const drawPropertyBoundary = (mapInstance: google.maps.Map, propertyData: PropertyData) => {
    if (propertyPolygon) {
      propertyPolygon.setMap(null);
    }

    const paths = propertyData.boundaryCoordinates.map(coord => 
      ({ lat: coord[0], lng: coord[1] })
    );
    
    const polygon = new google.maps.Polygon({
      paths: paths,
      strokeColor: "#FF6B35",
      strokeOpacity: 0.8,
      strokeWeight: 3,
      fillColor: "#FF6B35",
      fillOpacity: 0.1,
      editable: false,
      draggable: false,
    });

    polygon.setMap(mapInstance);
    setPropertyPolygon(polygon);

    // Fit map to property bounds
    const bounds = new google.maps.LatLngBounds();
    paths.forEach(path => bounds.extend(path));
    mapInstance.fitBounds(bounds);
  };

  const updateHuntMarkers = () => {
    if (!map) return;

    // Clear existing markers
    huntMarkers.forEach(marker => marker.setMap(null));
    setHuntMarkers([]);

    const newMarkers: google.maps.Marker[] = [];

    filteredHunts.forEach((hunt: HuntData) => {
      const marker = new google.maps.Marker({
        position: { lat: hunt.latitude, lng: hunt.longitude },
        map: map,
        title: `${hunt.species} - ${hunt.user.username || hunt.user.firstName || 'Okänd jägare'}`,
        icon: {
          url: getSpeciesIcon(hunt.species),
          scaledSize: new google.maps.Size(32, 32),
        },
      });

      const infoWindow = new google.maps.InfoWindow({
        content: createInfoWindowContent(hunt),
      });

      marker.addListener("click", () => {
        infoWindow.open(map, marker);
      });

      newMarkers.push(marker);
    });

    setHuntMarkers(newMarkers);
  };

  const getSpeciesIcon = (species: string): string => {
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
    
    // Create a data URL for the emoji icon
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.font = '24px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(emoji, 16, 16);
    }
    
    return canvas.toDataURL();
  };

  const createInfoWindowContent = (hunt: HuntData): string => {
    const userName = hunt.user.firstName && hunt.user.lastName 
      ? `${hunt.user.firstName} ${hunt.user.lastName}`
      : hunt.user.username || 'Okänd jägare';

    return `
      <div style="padding: 8px; min-width: 200px;">
        <h3 style="margin: 0 0 8px 0; color: #1f2937; font-size: 16px; font-weight: bold;">
          ${hunt.species}
        </h3>
        <div style="color: #6b7280; font-size: 14px; line-height: 1.4;">
          <div style="margin: 4px 0;">
            <strong>Jägare:</strong> ${userName}
          </div>
          <div style="margin: 4px 0;">
            <strong>Datum:</strong> ${new Date(hunt.huntDate).toLocaleDateString('sv-SE')}
          </div>
          ${hunt.shootingDistance ? `
            <div style="margin: 4px 0;">
              <strong>Skottavstånd:</strong> ${hunt.shootingDistance}m
            </div>
          ` : ''}
          ${hunt.weapon ? `
            <div style="margin: 4px 0;">
              <strong>Vapen:</strong> ${hunt.weapon}
            </div>
          ` : ''}
        </div>
      </div>
    `;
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

  if (!property) {
    return (
      <div className={`${className} animate-pulse`}>
        <div className="h-96 bg-gray-200 rounded-lg"></div>
      </div>
    );
  }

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
              {members.map((member: any) => (
                <SelectItem key={member.userId} value={member.userId}>
                  {member.user.firstName && member.user.lastName 
                    ? `${member.user.firstName} ${member.user.lastName}`
                    : member.user.username || 'Okänd jägare'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1 min-w-48">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Filtrera art
          </label>
          <Select value={selectedSpecies} onValueChange={setSelectedSpecies}>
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
            Orange område visar fastighetsgränser. Ikoner markerar jaktpositioner.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <div ref={mapRef} className="w-full h-96 rounded-lg" />
            
            {!isMapLoaded && (
              <div className="absolute inset-0 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <div className="w-8 h-8 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin mx-auto mb-2"></div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Laddar karta...
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}