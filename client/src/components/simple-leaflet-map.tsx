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
            html: `<div style="position: relative; width: 32px; height: 32px; cursor: grab; overflow: visible;">
              <svg width="32" height="32" viewBox="0 0 480 480" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
                <defs>
                  <radialGradient id="sight_gradient" cx="240.48" cy="240.88" fx="240.48" fy="240.88" r="233" gradientUnits="userSpaceOnUse">
                    <stop offset="0" stop-color="#d81b1a" stop-opacity="0"/>
                    <stop offset=".11" stop-color="#d81b1a" stop-opacity=".02"/>
                    <stop offset=".25" stop-color="#d81b1a" stop-opacity=".08"/>
                    <stop offset=".39" stop-color="#d91b1a" stop-opacity=".19"/>
                    <stop offset=".54" stop-color="#da1b1a" stop-opacity=".34"/>
                    <stop offset=".69" stop-color="#dc1b1a" stop-opacity=".52"/>
                    <stop offset=".85" stop-color="#dd1b1a" stop-opacity=".75"/>
                    <stop offset="1" stop-color="#e01b1b"/>
                  </radialGradient>
                </defs>
                <circle fill="url(#sight_gradient)" cx="240.48" cy="240.88" r="233"/>
                <path fill="#fff" d="M461,146.6c-12.1-28.6-29.4-54.3-51.4-76.3-21.9-22-47.6-39.3-76.2-51.4C303.8,6.4,272.4,0,240,0s-63.8,6.3-93.4,18.9c-28.6,12.1-54.3,29.4-76.3,51.4-22,22-39.3,47.7-51.4,76.3C6.4,176.2,0,207.6,0,240s6.3,63.8,18.9,93.4c12.1,28.6,29.4,54.3,51.4,76.3,22,22,47.7,39.3,76.3,51.4,29.6,12.5,61,18.9,93.4,18.9s63.8-6.3,93.4-18.9c28.6-12.1,54.3-29.4,76.3-51.4s39.3-47.7,51.4-76.3c12.5-29.6,18.9-61,18.9-93.4-.1-32.4-6.5-63.9-19-93.4h0ZM472.3,240c0,128.2-104.2,232.4-232.4,232.4S7.5,368.1,7.5,240,111.8,7.6,239.9,7.6s232.4,104.2,232.4,232.4Z"/>
                <path fill="#fff" d="M239.9,282.1c-11.33,0-21.04-4.04-29.11-12.11-8.07-8.07-12.11-17.77-12.11-29.11s4.04-21.04,12.11-29.11,17.77-12.11,29.11-12.11,21.04,4.04,29.11,12.11,12.11,17.77,12.11,29.11-4.04,21.04-12.11,29.11c-8.07,8.07-17.77,12.11-29.11,12.11h0ZM219.29,158.46V55.42h41.21v103.03h-41.21ZM219.29,426.34v-103.03h41.21v103.03h-41.21ZM322.33,261.49v-41.21h103.03v41.21h-103.03ZM54.44,261.49v-41.21h103.03v41.21H54.44Z"/>
              </svg>
              <div class="direction-triangle" style="
                position: absolute;
                width: 12px;
                height: 12px;
                top: -20px;
                left: 10px;
                transform-origin: 6px 36px;
                transition: transform 0.1s ease;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <div style="
                  width: 0;
                  height: 0;
                  border-left: 6px solid transparent;
                  border-right: 6px solid transparent;
                  border-bottom: 12px solid #dc2626;
                "></div>
              </div>
            </div>`,
            iconSize: [32, 32],
            iconAnchor: [16, 16]
          }),
          draggable: true
        }).addTo(map);

        shotMarkerRef.current = shotMarker;

        let isDraggingTriangle = false;
        let savedAngle = 0;

        // Add mouse tracking for direction triangle
        const updateDirectionTriangle = (e: any) => {
          const markerElement = shotMarker.getElement();
          if (!markerElement) return;
          
          const triangle = markerElement.querySelector('.direction-triangle') as HTMLElement;
          if (!triangle) return;
          
          // Don't update if triangle is being dragged
          if (isDraggingTriangle) return;
          
          const rect = markerElement.getBoundingClientRect();
          const centerX = rect.left + rect.width / 2;
          const centerY = rect.top + rect.height / 2;
          
          const mouseX = e.clientX;
          const mouseY = e.clientY;
          
          const deltaX = mouseX - centerX;
          const deltaY = mouseY - centerY;
          
          const angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI) + 90;
          triangle.style.transform = `rotate(${angle}deg)`;
        };
        
        // Add triangle interaction after marker is added
        setTimeout(() => {
          const markerElement = shotMarker.getElement();
          if (!markerElement) return;
          
          const triangle = markerElement.querySelector('.direction-triangle') as HTMLElement;
          if (!triangle) return;
          
          // Triangle drag functionality
          triangle.addEventListener('mousedown', (e: MouseEvent) => {
            e.stopPropagation();
            isDraggingTriangle = true;
            triangle.style.cursor = 'grabbing';
            console.log('🔺 Triangle drag started');
            
            const handleMouseMove = (moveEvent: MouseEvent) => {
              const rect = markerElement.getBoundingClientRect();
              const centerX = rect.left + rect.width / 2;
              const centerY = rect.top + rect.height / 2;
              
              const deltaX = moveEvent.clientX - centerX;
              const deltaY = moveEvent.clientY - centerY;
              
              const angle = Math.atan2(deltaY, deltaX) * (180 / Math.PI) + 90;
              savedAngle = angle;
              triangle.style.transform = `rotate(${angle}deg)`;
            };
            
            const handleMouseUp = () => {
              isDraggingTriangle = false;
              triangle.style.cursor = 'pointer';
              console.log('🔺 Triangle drag ended, saved angle:', savedAngle);
              
              document.removeEventListener('mousemove', handleMouseMove);
              document.removeEventListener('mouseup', handleMouseUp);
            };
            
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
          });
          
          // Triangle hover effects
          triangle.addEventListener('mouseenter', () => {
            const innerTriangle = triangle.querySelector('div') as HTMLElement;
            if (innerTriangle) {
              innerTriangle.style.borderBottomColor = '#b91c1c'; // Darker red on hover
            }
          });
          
          triangle.addEventListener('mouseleave', () => {
            const innerTriangle = triangle.querySelector('div') as HTMLElement;
            if (innerTriangle) {
              innerTriangle.style.borderBottomColor = '#dc2626'; // Original red
            }
          });
        }, 100);
        
        // Add mouse move event to map for direction tracking
        map.on('mousemove', updateDirectionTriangle);

        // Add drag events for shot marker  
        shotMarker.on('dragstart', () => {
          console.log('🔴 SHOT MARKER: Drag started');
          isDraggingRef.current = true;
          
          // Change cursor during drag
          const markerElement = shotMarker.getElement();
          if (markerElement) {
            markerElement.style.cursor = 'grabbing';
          }
        });
        
        shotMarker.on('dragend', () => {
          const newPos = shotMarker.getLatLng();
          console.log('🔴 SHOT MARKER: Drag ended at:', { lat: newPos.lat, lng: newPos.lng });
          setShotPosition({ lat: newPos.lat, lng: newPos.lng });
          isDraggingRef.current = false;
          
          // Restore cursor
          const markerElement = shotMarker.getElement();
          if (markerElement) {
            markerElement.style.cursor = 'grab';
          }
          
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
          <div className="flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 32 32">
              <circle cx="16" cy="16" r="14" fill="#e01b1b" stroke="white" stroke-width="2"/>
              <circle cx="16" cy="16" r="2.5" fill="white"/>
              <line x1="16" y1="2" x2="16" y2="9" stroke="white" stroke-width="2"/>
              <line x1="16" y1="23" x2="16" y2="30" stroke="white" stroke-width="2"/>
              <line x1="2" y1="16" x2="9" y2="16" stroke="white" stroke-width="2"/>
              <line x1="23" y1="16" x2="30" y2="16" stroke="white" stroke-width="2"/>
            </svg>
            <span>Röd markör = Skottplats (där du sköt)</span>
          </div>
          <p>💡 Dra markören för att justera positionen</p>
        </div>
      </CardContent>
    </Card>
  );
}