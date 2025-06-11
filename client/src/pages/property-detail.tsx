import { useEffect, useRef, useState } from "react";
import { useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { MapContainer, TileLayer, Polygon, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Users, Calendar, Clock, MapPin, Maximize2, Minimize2 } from "lucide-react";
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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const mapRef = useRef<L.Map | null>(null);

  const { data: property, isLoading } = useQuery<PropertyDetailData>({
    queryKey: ['/api/properties', params?.id],
    enabled: !!params?.id,
  });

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
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [property]);

  useEffect(() => {
    if (mapRef.current) {
      setTimeout(() => {
        mapRef.current?.invalidateSize();
      }, 100);
    }
  }, [isFullscreen]);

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