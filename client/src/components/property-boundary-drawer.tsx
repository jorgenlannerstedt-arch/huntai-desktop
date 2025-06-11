import { useEffect, useRef, useState } from "react";
import { Loader } from "@googlemaps/js-api-loader";
import { Button } from "@/components/ui/button";
import { Trash2, RotateCcw } from "lucide-react";

interface PropertyBoundaryDrawerProps {
  onBoundaryComplete: (coordinates: number[][], center: { lat: number; lng: number }) => void;
  className?: string;
  initialBoundary?: number[][];
}

export default function PropertyBoundaryDrawer({ 
  onBoundaryComplete, 
  className = "",
  initialBoundary = []
}: PropertyBoundaryDrawerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [polygon, setPolygon] = useState<google.maps.Polygon | null>(null);
  const [coordinates, setCoordinates] = useState<number[][]>(initialBoundary);
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  useEffect(() => {
    const initMap = async () => {
      if (!mapRef.current) return;

      const loader = new Loader({
        apiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
        version: "weekly",
      });

      try {
        const google = await loader.load();
        
        const mapInstance = new google.maps.Map(mapRef.current, {
          center: { lat: 59.3293, lng: 18.0686 }, // Stockholm default
          zoom: 13,
          mapTypeId: google.maps.MapTypeId.HYBRID,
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

        // Initialize polygon if we have initial boundary
        if (initialBoundary.length > 0) {
          createPolygonFromCoordinates(mapInstance, initialBoundary);
        }

        // Add click listener for drawing polygon
        mapInstance.addListener("click", (event: google.maps.MapMouseEvent) => {
          if (event.latLng) {
            addPointToPolygon(mapInstance, event.latLng);
          }
        });

      } catch (error) {
        console.error("Error loading Google Maps:", error);
      }
    };

    initMap();
  }, []);

  const createPolygonFromCoordinates = (mapInstance: google.maps.Map, coords: number[][]) => {
    if (polygon) {
      polygon.setMap(null);
    }

    const paths = coords.map(coord => ({ lat: coord[0], lng: coord[1] }));
    
    const newPolygon = new google.maps.Polygon({
      paths: paths,
      strokeColor: "#FF6B35",
      strokeOpacity: 0.8,
      strokeWeight: 3,
      fillColor: "#FF6B35",
      fillOpacity: 0.2,
      editable: true,
      draggable: false,
    });

    newPolygon.setMap(mapInstance);
    setPolygon(newPolygon);

    // Add listeners for polygon editing
    newPolygon.getPath().addListener("set_at", () => updateCoordinatesFromPolygon(newPolygon));
    newPolygon.getPath().addListener("insert_at", () => updateCoordinatesFromPolygon(newPolygon));
    newPolygon.getPath().addListener("remove_at", () => updateCoordinatesFromPolygon(newPolygon));

    // Fit map to polygon bounds
    const bounds = new google.maps.LatLngBounds();
    paths.forEach(path => bounds.extend(path));
    mapInstance.fitBounds(bounds);

    setCoordinates(coords);
  };

  const addPointToPolygon = (mapInstance: google.maps.Map, latLng: google.maps.LatLng) => {
    const newCoordinates = [...coordinates, [latLng.lat(), latLng.lng()]];
    setCoordinates(newCoordinates);
    createPolygonFromCoordinates(mapInstance, newCoordinates);

    // Notify parent component
    if (newCoordinates.length >= 3) {
      const center = calculatePolygonCenter(newCoordinates);
      onBoundaryComplete(newCoordinates, center);
    }
  };

  const updateCoordinatesFromPolygon = (currentPolygon: google.maps.Polygon) => {
    const path = currentPolygon.getPath();
    const newCoordinates: number[][] = [];
    
    for (let i = 0; i < path.getLength(); i++) {
      const point = path.getAt(i);
      newCoordinates.push([point.lat(), point.lng()]);
    }
    
    setCoordinates(newCoordinates);

    if (newCoordinates.length >= 3) {
      const center = calculatePolygonCenter(newCoordinates);
      onBoundaryComplete(newCoordinates, center);
    }
  };

  const calculatePolygonCenter = (coords: number[][]): { lat: number; lng: number } => {
    let latSum = 0;
    let lngSum = 0;
    
    coords.forEach(coord => {
      latSum += coord[0];
      lngSum += coord[1];
    });

    return {
      lat: latSum / coords.length,
      lng: lngSum / coords.length,
    };
  };

  const clearPolygon = () => {
    if (polygon) {
      polygon.setMap(null);
      setPolygon(null);
    }
    setCoordinates([]);
  };

  const resetToInitial = () => {
    if (map && initialBoundary.length > 0) {
      createPolygonFromCoordinates(map, initialBoundary);
    } else {
      clearPolygon();
    }
  };

  const undoLastPoint = () => {
    if (coordinates.length > 0) {
      const newCoordinates = coordinates.slice(0, -1);
      setCoordinates(newCoordinates);
      
      if (map) {
        if (newCoordinates.length >= 3) {
          createPolygonFromCoordinates(map, newCoordinates);
        } else {
          clearPolygon();
        }
      }
    }
  };

  return (
    <div className={`relative ${className}`}>
      <div ref={mapRef} className="w-full h-full rounded-lg" />
      
      {isMapLoaded && (
        <div className="absolute top-4 right-4 flex flex-col gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={undoLastPoint}
            disabled={coordinates.length === 0}
            className="bg-white hover:bg-gray-100 shadow-md"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={clearPolygon}
            disabled={coordinates.length === 0}
            className="bg-white hover:bg-gray-100 shadow-md"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      )}

      <div className="absolute bottom-4 left-4 bg-white dark:bg-gray-800 p-3 rounded-lg shadow-md">
        <div className="text-sm">
          <div className="font-medium text-gray-900 dark:text-white">
            Ritinstruktioner
          </div>
          <div className="text-gray-600 dark:text-gray-300 mt-1">
            • Klicka på kartan för att lägga till punkter
            • Minst 3 punkter krävs
            • Dra punkter för att justera gränser
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Punkter: {coordinates.length}
          </div>
        </div>
      </div>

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
  );
}