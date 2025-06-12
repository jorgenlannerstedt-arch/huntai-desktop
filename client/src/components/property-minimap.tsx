import { MapPin } from "lucide-react";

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
  // Simple placeholder component to avoid Leaflet errors
  return (
    <div className={`${className} rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 flex items-center justify-center`}>
      <div className="text-center text-gray-500">
        <MapPin className="h-8 w-8 mx-auto mb-2" />
        <p className="text-sm">Karta</p>
      </div>
    </div>
  );
}