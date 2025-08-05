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
  initialShotPosition?: Position;
  onLocationSelect?: (huntLat: number, huntLng: number, address?: string, shotLat?: number, shotLng?: number) => void;
  className?: string;
}

declare global {
  interface Window {
    L: any;
  }
}

export default function SimpleLeafletMap({
  initialPosition,
  initialShotPosition,
  onLocationSelect,
  className = ""
}: SimpleLeafletMapProps) {
  const [position, setPosition] = useState<Position>(initialPosition || { lat: 59.3293, lng: 18.0686 });
  const [shotPosition, setShotPosition] = useState<Position>(() => {
    if (initialShotPosition) return initialShotPosition;
    if (initialPosition) return { lat: initialPosition.lat + 0.001, lng: initialPosition.lng + 0.001 };
    return { lat: 59.3293 + 0.001, lng: 18.0686 + 0.001 };
  });
  
  // Update positions when props change (but not during dragging)
  const lastInitialPositionRef = useRef<Position | null>(null);
  
  useEffect(() => {
    if (!isDraggingRef.current && initialPosition) {
      // Only update if initialPosition actually changed
      const lastPos = lastInitialPositionRef.current;
      if (!lastPos || lastPos.lat !== initialPosition.lat || lastPos.lng !== initialPosition.lng) {
        console.log('🗺️ MAP: Updating position to', initialPosition);
        setPosition(initialPosition);
        lastInitialPositionRef.current = initialPosition;
        
        // Only reset shot position if no specific shot position was provided
        if (!initialShotPosition) {
          setShotPosition({
            lat: initialPosition.lat + 0.001,
            lng: initialPosition.lng + 0.001
          });
        }
      }
    }
  }, [initialPosition, initialShotPosition]);
  
  useEffect(() => {
    console.log('🗺️ MAP: Shot position effect triggered:', {
      initialShotPosition,
      initialPosition,
      currentShotPosition: shotPosition,
      isDragging: isDraggingRef.current
    });
    
    // Don't update positions during dragging
    if (isDraggingRef.current) return;
    
    if (initialShotPosition && (initialShotPosition.lat !== shotPosition.lat || initialShotPosition.lng !== shotPosition.lng)) {
      console.log('🗺️ MAP: Updating shot position to explicit:', initialShotPosition);
      setShotPosition(initialShotPosition);
    } else if (initialPosition && !initialShotPosition) {
      // Auto-calculate shot position based on hunt position when no explicit shot position provided
      const autoShotPosition = {
        lat: initialPosition.lat + 0.001,
        lng: initialPosition.lng + 0.001
      };
      console.log('🗺️ MAP: Setting shot position for property:', autoShotPosition);
      setShotPosition(autoShotPosition);
    }
  }, [initialShotPosition, initialPosition]);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [distance, setDistance] = useState<number | null>(null);
  
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const huntMarkerRef = useRef<any>(null);
  const shotMarkerRef = useRef<any>(null);
  const distanceLineRef = useRef<any>(null);
  const isInitializedRef = useRef(false);
  const isDraggingRef = useRef(false);

  // Calculate distance between two points
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Update distance line
  const updateDistanceLine = () => {
    if (!mapInstanceRef.current || !window.L) return;

    try {
      // Remove existing line
      if (distanceLineRef.current) {
        mapInstanceRef.current.removeLayer(distanceLineRef.current);
        distanceLineRef.current = null;
      }

      // Calculate and display distance
      const dist = calculateDistance(position.lat, position.lng, shotPosition.lat, shotPosition.lng);
      setDistance(dist);
      
      // Notify parent component about the distance measurement
      if (onLocationSelect) {
        onLocationSelect(position.lat, position.lng, undefined, shotPosition.lat, shotPosition.lng);
      }

      // Create new line
      const line = window.L.polyline([
        [shotPosition.lat, shotPosition.lng],
        [position.lat, position.lng]
      ], {
        color: '#fbbf24',
        weight: 3,
        opacity: 0.8,
        dashArray: '10, 5'
      });

      line.addTo(mapInstanceRef.current);
      distanceLineRef.current = line;
    } catch (error) {
      console.warn('Error updating distance line:', error);
    }
  };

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
        console.log('🗺️ MAP INIT: Creating map with position:', position);
        const map = window.L.map(mapRef.current, {
          zoomControl: false,
          preferCanvas: false
        }).setView([position.lat, position.lng], 15);

        // Add tile layer
        window.L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenTopoMap contributors',
          maxZoom: 17
        }).addTo(map);

        mapInstanceRef.current = map;

        // Add markers
        console.log('🗺️ MAP INIT: Creating hunt marker at:', position);
        const huntMarker = window.L.marker([position.lat, position.lng], {
          icon: window.L.divIcon({
            className: 'custom-marker',
            html: '<div style="background-color: #16a34a; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
            iconSize: [20, 20],
            iconAnchor: [10, 10]
          }),
          draggable: true
        }).addTo(map);

        // ALWAYS use current map position for shot marker to ensure it appears in the correct area
        const finalShotPosition = {
          lat: position.lat + 0.001,
          lng: position.lng + 0.001
        };
        console.log('🗺️ MAP INIT: FORCING shot marker to current map area:', finalShotPosition);
        const shotMarker = window.L.marker([finalShotPosition.lat, finalShotPosition.lng], {
          icon: window.L.divIcon({
            className: 'custom-marker',
            html: '<div style="background-color: #dc2626; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
            iconSize: [20, 20],
            iconAnchor: [10, 10]
          }),
          draggable: true
        }).addTo(map);

        huntMarkerRef.current = huntMarker;
        shotMarkerRef.current = shotMarker;
        
        // ALWAYS update shot position state to match the actual marker position
        setShotPosition(finalShotPosition);

        // Add drag events with drag state tracking
        huntMarker.on('dragstart', () => {
          console.log('🟢 HUNT MARKER: Drag started');
          isDraggingRef.current = true;
        });
        
        huntMarker.on('dragend', () => {
          const newPos = huntMarker.getLatLng();
          console.log('🟢 HUNT MARKER: Drag ended at:', { lat: newPos.lat, lng: newPos.lng });
          setPosition({ lat: newPos.lat, lng: newPos.lng });
          isDraggingRef.current = false;
        });

        shotMarker.on('dragstart', () => {
          console.log('🔴 SHOT MARKER: Drag started');
          isDraggingRef.current = true;
        });
        
        shotMarker.on('dragend', () => {
          const newPos = shotMarker.getLatLng();
          console.log('🔴 SHOT MARKER: Drag ended at:', { lat: newPos.lat, lng: newPos.lng });
          setShotPosition({ lat: newPos.lat, lng: newPos.lng });
          isDraggingRef.current = false;
        });

        // Initial distance line
        updateDistanceLine();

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

  // Update marker positions when state changes (but not during dragging)
  useEffect(() => {
    if (huntMarkerRef.current && mapInstanceRef.current && !isDraggingRef.current) {
      console.log('🗺️ MAP: Moving hunt marker to:', position);
      huntMarkerRef.current.setLatLng([position.lat, position.lng]);
      // Don't auto-center map view during normal position updates to prevent interference
      // mapInstanceRef.current.setView([position.lat, position.lng], mapInstanceRef.current.getZoom());
    }
  }, [position]);

  useEffect(() => {
    if (shotMarkerRef.current && mapInstanceRef.current && !isDraggingRef.current) {
      console.log('🗺️ MAP: Moving shot marker to:', shotPosition);
      shotMarkerRef.current.setLatLng([shotPosition.lat, shotPosition.lng]);
    }
  }, [shotPosition]);

  // Update distance line when positions change
  useEffect(() => {
    if (isInitializedRef.current) {
      updateDistanceLine();
    }
  }, [position, shotPosition]);

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolokalisering stöds inte av denna webbläsare.");
      return;
    }

    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const newPos = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const shotPos = { lat: pos.coords.latitude + 0.001, lng: pos.coords.longitude + 0.001 };
        
        setPosition(newPos);
        setShotPosition(shotPos);
        
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([newPos.lat, newPos.lng], 16);
          if (huntMarkerRef.current) huntMarkerRef.current.setLatLng([newPos.lat, newPos.lng]);
          if (shotMarkerRef.current) shotMarkerRef.current.setLatLng([shotPos.lat, shotPos.lng]);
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
        
        const newHuntPos = { lat, lng };
        const newShotPos = { lat: lat + 0.001, lng: lng + 0.001 };
        
        setPosition(newHuntPos);
        setShotPosition(newShotPos);
        
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([lat, lng], 16);
          if (huntMarkerRef.current) huntMarkerRef.current.setLatLng([lat, lng]);
          if (shotMarkerRef.current) shotMarkerRef.current.setLatLng([newShotPos.lat, newShotPos.lng]);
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
          Justera markörerna till rätt position för din plats och viltet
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