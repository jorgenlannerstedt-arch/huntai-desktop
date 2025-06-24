import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X, Maximize2, Minimize2, Users, Calendar, Clock, MapPin, BarChart3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface PropertyMapViewerProps {
  property: {
    id: number;
    name: string;
    description?: string;
    boundaryCoordinates: number[][];
    centerLatitude: number;
    centerLongitude: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
    memberCount: number;
  };
  isOpen: boolean;
  onClose: () => void;
}

export default function PropertyMapViewer({
  property,
  isOpen,
  onClose
}: PropertyMapViewerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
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

  useEffect(() => {
    if (!isOpen || !mapRef.current) return;

    // Cleanup previous map instance
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
    }

    // Create new map
    const map = L.map(mapRef.current, {
      center: [property.centerLatitude, property.centerLongitude],
      zoom: 15,
      zoomControl: true,
      attributionControl: true,
    });

    mapInstanceRef.current = map;

    // Add tile layer
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    // Add boundary polygon if coordinates exist
    if (property.boundaryCoordinates && property.boundaryCoordinates.length >= 3) {
      const polygon = L.polygon(
        property.boundaryCoordinates.map(coord => [coord[0], coord[1]]),
        {
          color: "#f97316",
          fillColor: "#f97316",
          fillOpacity: 0.3,
          weight: 3,
        }
      ).addTo(map);

      // Add popup to polygon
      polygon.bindPopup(`
        <div class="text-center">
          <h3 class="font-semibold">${property.name}</h3>
          <p class="text-sm text-gray-600">Jaktmarksgränser</p>
        </div>
      `);

      // Fit map to polygon bounds with padding
      const bounds = polygon.getBounds();
      map.fitBounds(bounds, { padding: [20, 20] });
    }

    // Add center marker
    L.marker([property.centerLatitude, property.centerLongitude])
      .addTo(map)
      .bindPopup(`
        <div class="text-center">
          <h3 class="font-semibold">${property.name}</h3>
          <p class="text-sm text-gray-600">Centrum</p>
        </div>
      `);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [isOpen, property, isFullscreen]);

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
    // Trigger map resize after fullscreen toggle
    setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    }, 100);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={`${isFullscreen ? 'max-w-screen max-h-screen w-screen h-screen' : 'max-w-5xl max-h-[80vh]'} transition-all duration-300`}>
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle className="text-xl font-semibold">
            {property.name} - Kartvy
          </DialogTitle>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleFullscreen}
              className="p-2"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="p-2"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>
        
        <div className={`${isFullscreen ? 'h-[calc(100vh-60px)]' : 'h-96'} flex gap-4 transition-all duration-300`}>
          {/* Informationspanel */}
          <Card className="w-80 flex-shrink-0">
            <CardHeader>
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg">{property.name}</CardTitle>
                <Badge variant={property.isActive ? "default" : "secondary"}>
                  {property.isActive ? "Aktiv" : "Inaktiv"}
                </Badge>
              </div>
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
                  <span>Centrum: {property.centerLatitude.toFixed(4)}, {property.centerLongitude.toFixed(4)}</span>
                </div>
              </div>
              
              <div className="border-t pt-4">
                <h4 className="font-medium text-sm mb-2">Markgränser</h4>
                <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                  <div className="flex items-center gap-2 mb-2">
                    <BarChart3 className="h-3 w-3" />
                    <span className="font-medium">
                      Area: {property.boundaryCoordinates && property.boundaryCoordinates.length > 2 
                        ? `${calculatePropertyArea(property.boundaryCoordinates).toFixed(1)} ha`
                        : 'Ej definierad'
                      }
                    </span>
                  </div>
                  <div>Gränspunkter: {property.boundaryCoordinates?.length || 0}</div>
                  {property.boundaryCoordinates && property.boundaryCoordinates.length > 0 && (
                    <div>
                      <p className="mb-1">Koordinater:</p>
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
            <div ref={mapRef} className="w-full h-full" />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}