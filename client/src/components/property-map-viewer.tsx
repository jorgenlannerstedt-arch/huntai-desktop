import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X, Maximize2, Minimize2 } from "lucide-react";

interface PropertyMapViewerProps {
  property: {
    id: number;
    name: string;
    boundaryCoordinates: number[][];
    centerLatitude: number;
    centerLongitude: number;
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
        
        <div className={`${isFullscreen ? 'h-[calc(100vh-60px)]' : 'h-96'} w-full rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 transition-all duration-300`}>
          <div ref={mapRef} className="w-full h-full" />
        </div>
        
        <div className="flex justify-between items-center text-sm text-gray-600 dark:text-gray-400 pt-2">
          <div>
            <span className="font-medium">Koordinater:</span> {property.centerLatitude.toFixed(6)}, {property.centerLongitude.toFixed(6)}
          </div>
          <div>
            <span className="font-medium">Gränspunkter:</span> {property.boundaryCoordinates?.length || 0}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}