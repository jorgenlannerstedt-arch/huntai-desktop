import { useState, useRef, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MapPin, Search, Plus, Minus } from 'lucide-react';

interface Position {
  lat: number;
  lng: number;
}

interface SimpleLeafletMapProps {
  initialPosition?: Position;
  onLocationSelect?: (shotLat: number, shotLng: number, address?: string) => void;
  className?: string;
}

declare global {
  interface Window {
    L: any;
  }
}

export default function SimpleLeafletMap({
  initialPosition,
  onLocationSelect,
  className = ""
}: SimpleLeafletMapProps) {
  const [shotPosition, setShotPosition] = useState<Position>(initialPosition || { lat: 59.3293, lng: 18.0686 });
  
  // Update shot position when initial position changes (but not during dragging)
  const lastInitialPositionRef = useRef<Position | null>(null);
  
  useEffect(() => {
    if (!isDraggingRef.current && initialPosition) {
      // Only update if initialPosition actually changed
      const lastPos = lastInitialPositionRef.current;
      if (!lastPos || lastPos.lat !== initialPosition.lat || lastPos.lng !== initialPosition.lng) {
        console.log('🗺️ MAP: Updating shot position to', initialPosition);
        setShotPosition(initialPosition);
        lastInitialPositionRef.current = initialPosition;
      }
    }
  }, [initialPosition]);
  
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const shotMarkerRef = useRef<any>(null);
  const isInitializedRef = useRef(false);
  const isDraggingRef = useRef(false);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || isInitializedRef.current) return;

    const initMap = async () => {
      try {
        // Load Leaflet if not already loaded
        if (!window.L) {
          // Load CSS
          const cssLink = document.createElement('link');
          cssLink.rel = 'stylesheet';
          cssLink.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
          document.head.appendChild(cssLink);

          // Load JS
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
          await new Promise((resolve, reject) => {
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
          });
        }

        // Create map
        console.log('🗺️ MAP INIT: Creating map with shot position:', shotPosition);
        const map = window.L.map(mapRef.current, {
          zoomControl: false,
          preferCanvas: false
        }).setView([shotPosition.lat, shotPosition.lng], 15);

        // Add tile layer
        window.L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenTopoMap contributors',
          maxZoom: 17
        }).addTo(map);

        mapInstanceRef.current = map;

        // Add shot marker only
        console.log('🗺️ MAP INIT: Creating shot marker at:', shotPosition);
        const shotMarker = window.L.marker([shotPosition.lat, shotPosition.lng], {
          icon: window.L.divIcon({
            className: 'custom-marker',
            html: '<div style="background-color: #dc2626; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
            iconSize: [20, 20],
            iconAnchor: [10, 10]
          }),
          draggable: true
        }).addTo(map);

        shotMarkerRef.current = shotMarker;

        // Add drag events for shot marker
        shotMarker.on('dragstart', () => {
          console.log('🔴 SHOT MARKER: Drag started');
          isDraggingRef.current = true;
        });
        
        shotMarker.on('dragend', () => {
          const newPos = shotMarker.getLatLng();
          console.log('🔴 SHOT MARKER: Drag ended at:', { lat: newPos.lat, lng: newPos.lng });
          setShotPosition({ lat: newPos.lat, lng: newPos.lng });
          isDraggingRef.current = false;
          
          // Notify parent component of the shot location update
          if (onLocationSelect) {
            onLocationSelect(newPos.lat, newPos.lng);
          }
        });

        isInitializedRef.current = true;
        console.log('Simple map initialized successfully');

      } catch (error) {
        console.error('Error initializing map:', error);
      }
    };

    initMap();

    // Cleanup
    return () => {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
          isInitializedRef.current = false;
        } catch (error) {
          console.warn('Cleanup error:', error);
        }
      }
    };
  }, []);

  // Update shot marker position when state changes (but not during dragging)
  useEffect(() => {
    if (shotMarkerRef.current && mapInstanceRef.current && !isDraggingRef.current) {
      console.log('🗺️ MAP: Moving shot marker to:', shotPosition);
      shotMarkerRef.current.setLatLng([shotPosition.lat, shotPosition.lng]);
    }
  }, [shotPosition]);

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolokalisering stöds inte av denna webbläsare.");
      return;
    }

    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newShotPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        
        setShotPosition(newShotPos);
        
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([newShotPos.lat, newShotPos.lng], 16);
          if (shotMarkerRef.current) shotMarkerRef.current.setLatLng([newShotPos.lat, newShotPos.lng]);
        }
        
        // Notify parent component of the shot location
        if (onLocationSelect) {
          onLocationSelect(newShotPos.lat, newShotPos.lng);
        }
        
        setIsGettingLocation(false);
        alert(`Position hittad! Noggrannhet: ${Math.round(pos.coords.accuracy)} meter`);
      },
      (error) => {
        setIsGettingLocation(false);
        alert("Kunde inte hämta din position. Kontrollera att GPS är aktiverat.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&countrycodes=se&limit=1`);
      const data = await response.json();
      
      if (data && data.length > 0) {
        const result = data[0];
        const lat = parseFloat(result.lat);
        const lng = parseFloat(result.lon);
        
        const newShotPos = { lat, lng };
        setShotPosition(newShotPos);
        
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([lat, lng], 16);
          if (shotMarkerRef.current) shotMarkerRef.current.setLatLng([newShotPos.lat, newShotPos.lng]);
        }
        
        // Notify parent component of the shot location
        if (onLocationSelect) {
          onLocationSelect(newShotPos.lat, newShotPos.lng, result.display_name);
        }
        
        setSearchQuery('');
      }
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  const zoomIn = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomIn();
    }
  };

  const zoomOut = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomOut();
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-charcoal">Välj skottplats</CardTitle>
        <p className="text-sm text-gray-600">
          Dra röda markören till rätt skottposition på kartan
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={getCurrentLocation}
            disabled={isGettingLocation}
            className="whitespace-nowrap"
          >
            {isGettingLocation ? (
              <>
                <div className="w-4 h-4 border-2 border-forest border-t-transparent rounded-full animate-spin mr-2" />
                Hämtar position...
              </>
            ) : (
              <>
                <MapPin className="w-4 h-4 mr-2" />
                Min Position
              </>
            )}
          </Button>
          
          <div className="flex-1 flex gap-2">
            <Input
              type="text"
              placeholder="Sök plats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="flex-1"
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleSearch}
              disabled={!searchQuery.trim()}
            >
              <Search className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="relative">
          <div 
            ref={mapRef} 
            className="w-full h-96 rounded-lg border border-gray-300"
            style={{ minHeight: '384px' }}
          />
          
          {distance !== null && (
            <div className="absolute top-2 left-2 z-[1001] bg-white/95 backdrop-blur-sm p-3 rounded-lg border border-yellow-300 shadow-lg">
              <p className="text-sm font-semibold text-yellow-800">
                <strong>Skjutavstånd:</strong> {distance >= 1000 
                  ? `${(distance / 1000).toFixed(1)} km`
                  : `${Math.round(distance)} m`}
              </p>
            </div>
          )}

          <div className="absolute top-2 right-2 flex flex-col gap-1 z-[1000]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={zoomIn}
              className="w-8 h-8 p-0 bg-white shadow-md"
            >
              <Plus className="w-4 h-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={zoomOut}
              className="w-8 h-8 p-0 bg-white shadow-md"
            >
              <Minus className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="text-xs text-gray-500 space-y-1">
          <p>🔴 Röd markör = Skottplats (där du sköt)</p>
          <p>🟢 Grön markör = Vilt (där viltet låg)</p>
          <p>💡 Dra markörerna för att justera positionerna</p>
        </div>
      </CardContent>
    </Card>
  );
}