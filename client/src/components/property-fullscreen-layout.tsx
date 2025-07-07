import { useState, useEffect, ReactNode } from "react";
import { useLocation } from "wouter";
import { MapContainer, TileLayer, Polygon, Marker, Tooltip as LeafletTooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { X, Eye, EyeOff } from "lucide-react";

interface PropertyFullscreenLayoutProps {
  property: {
    id: number;
    name: string;
    boundaryCoordinates: number[][];
    centerLatitude: number;
    centerLongitude: number;
  };
  title: string;
  hunts?: any[];
  huntingStands?: any[];
  children: ReactNode;
  onClose?: () => void;
  showHeatmap?: boolean;
  showStands?: boolean;
  showBoundary?: boolean;
}

// Fix for Leaflet default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Create hunting stand icon
const createHuntingStandIcon = (standName: string) => L.divIcon({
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
  " title="${standName}">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <circle cx="12" cy="12" r="6"/>
      <circle cx="12" cy="12" r="2"/>
    </svg>
  </div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14]
});

export default function PropertyFullscreenLayout({
  property,
  title,
  hunts = [],
  huntingStands = [],
  children,
  onClose,
  showHeatmap = false,
  showStands = true,
  showBoundary = true
}: PropertyFullscreenLayoutProps) {
  const [, setLocation] = useLocation();
  const [mapType, setMapType] = useState<'street' | 'satellite'>('street');
  const [showBoundaryLayer, setShowBoundaryLayer] = useState(showBoundary);
  const [showStandsLayer, setShowStandsLayer] = useState(showStands);

  // Calculate map bounds and zoom
  const bounds = property.boundaryCoordinates.length > 0 ? 
    L.latLngBounds(property.boundaryCoordinates.map(coord => [coord[0], coord[1]])) : 
    L.latLngBounds([[property.centerLatitude, property.centerLongitude]]);

  const tileUrl = mapType === 'satellite' 
    ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
    : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

  return (
    <div className="fixed inset-0 bg-white z-50 flex flex-col md:flex-row">
      {/* Navigation Bar */}
      <div className="w-full bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between md:hidden">
        <h1 className="text-lg font-semibold">{title}</h1>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose || (() => setLocation('/properties'))}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Map Container */}
      <div className="flex-1 relative">
        <MapContainer
          key={`${property.id}-${mapType}`}
          bounds={bounds}
          style={{ height: '100%', width: '100%' }}
          className="z-0"
          zoomControl={false}
          maxZoom={20}
        >
          <TileLayer
            url={tileUrl}
            attribution={mapType === 'satellite' ? '© Esri' : '© OpenStreetMap contributors'}
          />
          
          {/* Property Boundary */}
          {showBoundaryLayer && property.boundaryCoordinates.length > 0 && (
            <Polygon
              positions={property.boundaryCoordinates}
              pathOptions={{
                color: '#f97316',
                weight: 3,
                opacity: 0.8,
                fillColor: '#f97316',
                fillOpacity: 0.1
              }}
            />
          )}

          {/* Hunting Stands */}
          {showStandsLayer && huntingStands.map((stand) => (
            <Marker
              key={stand.id}
              position={[stand.latitude, stand.longitude]}
              icon={createHuntingStandIcon(stand.name)}
            >
              <LeafletTooltip permanent={true} direction="top" offset={[0, -20]}>
                <div className="text-xs font-medium text-green-800 bg-white px-2 py-1 rounded shadow">
                  {stand.name}
                </div>
              </LeafletTooltip>
            </Marker>
          ))}

          {/* Hunt Markers */}
          {hunts.map((hunt) => (
            <Marker
              key={hunt.id}
              position={[hunt.latitude, hunt.longitude]}
            >
              <LeafletTooltip>
                <div className="text-xs">
                  <div className="font-medium">{hunt.species}</div>
                  <div>{hunt.huntDate}</div>
                </div>
              </LeafletTooltip>
            </Marker>
          ))}
        </MapContainer>
        
        {/* Map Type Toggle */}
        <div className="absolute top-2 right-2 md:top-4 md:right-4 z-[1000]">
          <div className="bg-white rounded-lg shadow-md p-1 md:p-2 flex gap-1">
            <Button
              variant={mapType === 'street' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMapType('street')}
              className="text-xs px-2 py-1 md:px-3"
            >
              Karta
            </Button>
            <Button
              variant={mapType === 'satellite' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMapType('satellite')}
              className="text-xs px-2 py-1 md:px-3"
            >
              Satellit
            </Button>
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <div className="w-full md:w-80 bg-gray-50 border-l border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-2 sm:p-4 border-b border-gray-200 bg-white">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-semibold">{title}</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose || (() => setLocation('/properties'))}
              className="hidden md:flex"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <button 
            onClick={() => {
              onClose?.();
              setLocation('/properties');
            }}
            className="text-xs sm:text-sm text-gray-600 mt-1 hover:text-blue-600 hover:underline cursor-pointer text-left"
          >
            Jaktmark – {property.name}
          </button>
        </div>

        {/* Layer Controls */}
        <div className="p-2 sm:p-4 border-b border-gray-200 bg-white">
          <h3 className="text-sm font-medium mb-3">Lager</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm">Markgränser</span>
              <Button
                variant={showBoundaryLayer ? "default" : "outline"}
                size="sm"
                onClick={() => setShowBoundaryLayer(!showBoundaryLayer)}
              >
                {showBoundaryLayer ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </Button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Jaktpass</span>
              <Button
                variant={showStandsLayer ? "default" : "outline"}
                size="sm"
                onClick={() => setShowStandsLayer(!showStandsLayer)}
              >
                {showStandsLayer ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-2 sm:p-4 space-y-3 sm:space-y-4">
          {children}
        </div>
      </div>
    </div>
  );
}