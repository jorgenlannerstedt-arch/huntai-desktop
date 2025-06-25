import { useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline } from 'react-leaflet';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface LeafletHuntDetailMapProps {
  huntLatitude: number;
  huntLongitude: number;
  shotLatitude?: number;
  shotLongitude?: number;
  shootingDistance?: number;
  location: string;
  shotLocation?: string;
  className?: string;
  isEditing?: boolean;
  onLocationChange?: (type: 'hunt' | 'shot', lat: number, lng: number) => void;
  onDistanceChange?: (distance: number) => void;
}

// Create simple colored marker icons
const huntIcon = new L.DivIcon({
  className: 'hunt-marker-icon',
  html: `<div style="
    background-color: #16a34a; 
    width: 16px; 
    height: 16px; 
    border-radius: 50%; 
    border: 2px solid white; 
    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
  "></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

const shotIcon = new L.DivIcon({
  className: 'shot-marker-icon',
  html: `<div style="
    background-color: #dc2626; 
    width: 16px; 
    height: 16px; 
    border-radius: 50%; 
    border: 2px solid white; 
    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
  "></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

export default function LeafletHuntDetailMap({ 
  huntLatitude, 
  huntLongitude, 
  shotLatitude, 
  shotLongitude, 
  shootingDistance,
  location,
  shotLocation,
  className,
  isEditing = false,
  onLocationChange,
  onDistanceChange
}: LeafletHuntDetailMapProps) {
  const [mapType, setMapType] = useState<'terrain' | 'satellite'>('terrain');
  const [isDragging, setIsDragging] = useState(false);
  
  console.log('LeafletHuntDetailMap - isEditing:', isEditing);
  console.log('Coordinates - hunt:', huntLatitude, huntLongitude, 'shot:', shotLatitude, shotLongitude);
  
  // Calculate distance between two points
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c * 1000; // Convert to meters
  };

  // Use exact coordinates without any modifications
  // Wildlife location shows where the animal was located
  // Shot location shows where the hunter shot from
  let estimatedShotLat = shotLatitude;
  let estimatedShotLng = shotLongitude;
  
  // Only add tiny visual offset if both positions are exactly identical
  if (shotLatitude === huntLatitude && shotLongitude === huntLongitude) {
    // Minimal offset just for visual clarity on the map
    const offset = 0.0001; // Very small offset in degrees (about 10 meters)
    estimatedShotLat = shotLatitude + offset;
    estimatedShotLng = shotLongitude + offset;
  }

  // Calculate center point between hunt and shot locations
  const centerLat = estimatedShotLat ? (huntLatitude + estimatedShotLat) / 2 : huntLatitude;
  const centerLng = estimatedShotLng ? (huntLongitude + estimatedShotLng) / 2 : huntLongitude;

  const displayDistance = shotLatitude && shotLongitude 
    ? calculateDistance(huntLatitude, huntLongitude, shotLatitude, shotLongitude)
    : shootingDistance;

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle className="text-lg font-semibold text-charcoal">
            {isEditing ? "Redigera skottplats och viltplats" : "Karta med skottplats och viltplats"}
          </CardTitle>
          <div className="flex gap-2">
            <Button
              variant={mapType === 'terrain' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMapType('terrain')}
              className="text-xs"
            >
              Terräng
            </Button>
            <Button
              variant={mapType === 'satellite' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setMapType('satellite')}
              className="text-xs"
            >
              Satellit
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="w-full h-80 rounded-lg overflow-hidden border mb-4">
          <MapContainer
            center={[centerLat, centerLng]}
            zoom={16}
            style={{ height: '100%', width: '100%' }}
            zoomControl={true}
            dragging={true}
            touchZoom={true}
            doubleClickZoom={true}
            scrollWheelZoom={true}
            boxZoom={true}
            keyboard={true}
          >
            <TileLayer
              url={mapType === 'satellite' 
                ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                : "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"
              }
              attribution={mapType === 'satellite'
                ? "© Esri, Maxar, Earthstar Geographics"
                : "© Esri"
              }
              maxZoom={18}
            />
            
            {/* Wildlife location marker (deer icon) - Where the animal was */}
            <Marker 
              key={`hunt-${huntLatitude}-${huntLongitude}`}
              position={[huntLatitude, huntLongitude]} 
              icon={huntIcon}
              zIndexOffset={1000}
              draggable={isEditing}
              eventHandlers={{
                dragstart: (e) => {
                  console.log('Hunt marker drag started');
                  setIsDragging(true);
                },
                dragend: (e) => {
                  if (!isEditing) return;
                  const marker = e.target;
                  const position = marker.getLatLng();
                  console.log('Hunt marker drag ended at:', position.lat, position.lng);
                  setIsDragging(false);
                  
                  // Use setTimeout to ensure state update happens after drag completes
                  setTimeout(() => {
                    onLocationChange?.('hunt', position.lat, position.lng);
                    
                    // Calculate and update distance if shot position exists
                    if (estimatedShotLat && estimatedShotLng) {
                      const newDistance = Math.round(calculateDistance(
                        position.lat, position.lng, 
                        estimatedShotLat, estimatedShotLng
                      ));
                      onDistanceChange?.(newDistance);
                    }
                  }, 0);
                }
              }}
            />
            
            {/* Shooting position marker (target icon) - Where the hunter shot from */}
            {estimatedShotLat && estimatedShotLng ? (
              <>
                <Marker 
                  key={`shot-${estimatedShotLat}-${estimatedShotLng}`}
                  position={[estimatedShotLat, estimatedShotLng]} 
                  icon={shotIcon}
                  zIndexOffset={900}
                  draggable={isEditing}
                  eventHandlers={{
                    dragstart: (e) => {
                      console.log('Shot marker drag started');
                      setIsDragging(true);
                    },
                    dragend: (e) => {
                      if (!isEditing) return;
                      const marker = e.target;
                      const position = marker.getLatLng();
                      console.log('Shot marker drag ended at:', position.lat, position.lng);
                      setIsDragging(false);
                      
                      // Use setTimeout to ensure state update happens after drag completes
                      setTimeout(() => {
                        onLocationChange?.('shot', position.lat, position.lng);
                        
                        // Calculate and update distance
                        const newDistance = Math.round(calculateDistance(
                          huntLatitude, huntLongitude, 
                          position.lat, position.lng
                        ));
                        onDistanceChange?.(newDistance);
                      }, 0);
                    }
                  }}
                />
                <Polyline
                  positions={[
                    [huntLatitude, huntLongitude],
                    [estimatedShotLat, estimatedShotLng]
                  ]}
                  color="#fbbf24"
                  weight={3}
                  opacity={shotLatitude && shotLongitude ? 0.8 : 0.5}
                  dashArray={shotLatitude && shotLongitude ? '8, 4' : '12, 8'}
                />
              </>
            ) : (
              /* If no shot location, show only hunt marker */
              null
            )}
          </MapContainer>
        </div>
        
        <div className="space-y-2">
          <div className="flex items-center gap-6">
            <p className="text-sm text-gray-600 flex items-center">
              <div className="w-3 h-3 rounded-full bg-red-600 border border-white shadow-sm mr-2"></div>
              Skottplats {isEditing && <span className="text-xs text-blue-600 ml-1">(dra för att flytta)</span>}
            </p>
            <p className="text-sm text-gray-600 flex items-center">
              <div className="w-3 h-3 rounded-full bg-green-600 border border-white shadow-sm mr-2"></div>
              Viltplats {isEditing && <span className="text-xs text-blue-600 ml-1">(dra för att flytta)</span>}
            </p>
          </div>
          
          <p className="text-sm text-gray-500 flex items-center">
            <svg className="inline w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
            </svg>
            {shotLocation && shotLatitude && shotLongitude ? shotLocation : location}
          </p>
          
          {displayDistance && (
            <p className="text-sm text-gray-500 flex items-center">
              <svg className="inline w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
              Skjutavstånd: {Math.round(displayDistance)}m
            </p>
          )}
          
          {/* Interactive Location Editing - Inside map card */}
          {isEditing && (
            <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-blue-800 mb-2">Redigera platser interaktivt</h4>
              <p className="text-sm text-blue-700 mb-3">
                Dra markerarna på kartan för att justera Skottplats (röd) och Viltplats (grön). 
                Du kan också ange exakta koordinater nedan.
              </p>
              
              {/* Coordinate inputs as backup */}
              <details className="text-sm">
                <summary className="cursor-pointer text-blue-600 hover:text-blue-800 font-medium">
                  Ange exakta koordinater
                </summary>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Viltplats (latitude)</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={huntLatitude}
                      onChange={(e) => {
                        const newLat = parseFloat(e.target.value);
                        if (!isNaN(newLat)) {
                          onLocationChange?.('hunt', newLat, huntLongitude);
                        }
                      }}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent text-sm"
                      placeholder="59.273567"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Viltplats (longitude)</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={huntLongitude}
                      onChange={(e) => {
                        const newLng = parseFloat(e.target.value);
                        if (!isNaN(newLng)) {
                          onLocationChange?.('hunt', huntLatitude, newLng);
                        }
                      }}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent text-sm"
                      placeholder="18.395437"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Skottplats (latitude)</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={shotLatitude || ''}
                      onChange={(e) => {
                        const newLat = parseFloat(e.target.value);
                        if (!isNaN(newLat) && shotLongitude) {
                          onLocationChange?.('shot', newLat, shotLongitude);
                        }
                      }}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent text-sm"
                      placeholder="59.273000"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Skottplats (longitude)</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={shotLongitude || ''}
                      onChange={(e) => {
                        const newLng = parseFloat(e.target.value);
                        if (!isNaN(newLng) && shotLatitude) {
                          onLocationChange?.('shot', shotLatitude, newLng);
                        }
                      }}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-forest focus:border-transparent text-sm"
                      placeholder="18.395000"
                    />
                  </div>
                </div>
              </details>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}