import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface PropertyMinimapProps {
  boundaryCoordinates: number[][];
  center: { lat: number; lng: number };
  className?: string;
}

export default function PropertyMinimap({
  boundaryCoordinates,
  center,
  className = "w-full h-32"
}: PropertyMinimapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;
    
    // Validate coordinates before creating map
    if (!center || typeof center.lat !== 'number' || typeof center.lng !== 'number' || 
        isNaN(center.lat) || isNaN(center.lng)) {
      console.warn('Invalid coordinates provided to PropertyMinimap:', center);
      return;
    }

    // Cleanup previous map instance with proper error handling
    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.off();
        mapInstanceRef.current.remove();
      } catch (error) {
        console.warn('Error cleaning up map:', error);
      }
      mapInstanceRef.current = null;
    }

    // Create new map
    const map = L.map(mapRef.current, {
      center: [center.lat, center.lng],
      zoom: 13,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      touchZoom: false,
      doubleClickZoom: false,
      scrollWheelZoom: false,
      boxZoom: false,
      keyboard: false,
    });

    mapInstanceRef.current = map;

    // Add tile layer
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "",
    }).addTo(map);

    // Add boundary polygon if coordinates exist
    if (boundaryCoordinates && boundaryCoordinates.length >= 3) {
      const polygon = L.polygon(
        boundaryCoordinates.map(coord => [coord[0], coord[1]]),
        {
          color: "#f97316",
          fillColor: "#f97316",
          fillOpacity: 0.2,
          weight: 2,
        }
      ).addTo(map);

      // Fit map to polygon bounds with padding
      const bounds = polygon.getBounds();
      map.fitBounds(bounds, { padding: [10, 10] });
    }

    return () => {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.off();
          mapInstanceRef.current.remove();
        } catch (error) {
          console.warn('Error cleaning up map on unmount:', error);
        }
        mapInstanceRef.current = null;
      }
    };
  }, [boundaryCoordinates, center]);

  return (
    <div className={`${className} rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700`}>
      <div ref={mapRef} className="w-full h-full" />
    </div>
  );
}