import { useState, useEffect, useRef } from 'react';
import { Loader } from '@googlemaps/js-api-loader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface GoogleLocationPickerProps {
  onLocationSelect: (lat: number, lng: number, address?: string) => void;
  initialPosition?: { lat: number; lng: number };
  className?: string;
}

export default function GoogleLocationPicker({ onLocationSelect, initialPosition, className }: GoogleLocationPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [marker, setMarker] = useState<google.maps.Marker | null>(null);
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(
    initialPosition || null
  );
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [address, setAddress] = useState<string>('');
  const [isLoaded, setIsLoaded] = useState(false);

  // Default center on central Sweden with better zoom
  const defaultCenter = { lat: 59.3293, lng: 18.0686 }; // Stockholm area

  useEffect(() => {
    const initMap = async () => {
      try {
        // Fetch API key from backend
        const configResponse = await fetch('/api/maps-config');
        const config = await configResponse.json();
        
        if (!config.apiKey) {
          console.error('Google Maps API key not configured');
          return;
        }

        const loader = new Loader({
          apiKey: config.apiKey,
          version: 'weekly',
          libraries: ['places', 'geometry']
        });

        await loader.load();
        
        if (mapRef.current) {
          const mapInstance = new google.maps.Map(mapRef.current, {
            center: position || defaultCenter,
            zoom: position ? 15 : 8,
            mapTypeId: google.maps.MapTypeId.TERRAIN,
            styles: [
              {
                featureType: "poi.business",
                stylers: [{ visibility: "off" }]
              }
            ],
            mapTypeControl: true,
            mapTypeControlOptions: {
              style: google.maps.MapTypeControlStyle.HORIZONTAL_BAR,
              position: google.maps.ControlPosition.TOP_CENTER,
            },
            streetViewControl: false
          });

          setMap(mapInstance);
          setIsLoaded(true);

          // Try to get user's current location if no initial position is set
          if (!position && navigator.geolocation) {
            setIsGettingLocation(true);
            navigator.geolocation.getCurrentPosition(
              (location) => {
                const userPos = {
                  lat: location.coords.latitude,
                  lng: location.coords.longitude
                };
                setPosition(userPos);
                mapInstance.setCenter(userPos);
                mapInstance.setZoom(15);
                setIsGettingLocation(false);
              },
              (error) => {
                console.log('Could not get location:', error);
                setIsGettingLocation(false);
              },
              { timeout: 10000, enableHighAccuracy: true }
            );
          }

          // Add click listener
          mapInstance.addListener('click', (event: google.maps.MapMouseEvent) => {
            if (event.latLng) {
              const lat = event.latLng.lat();
              const lng = event.latLng.lng();
              handlePositionChange(lat, lng);
            }
          });

          // Always add a draggable marker - use Stockholm as fallback if no position
          const initialPos = position || mapInstance.getCenter() || { lat: 59.3293, lng: 18.0686 };
          
          const markerInstance = new google.maps.Marker({
            position: initialPos,
            map: mapInstance,
            draggable: true,
            title: 'Dra mig till jaktplatsen',
            animation: google.maps.Animation.DROP,
            icon: {
              url: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png',
              scaledSize: new google.maps.Size(32, 32),
              anchor: new google.maps.Point(16, 32)
            }
          });

          // Handle marker drag
          markerInstance.addListener('dragend', () => {
            const newPos = markerInstance.getPosition();
            if (newPos) {
              handlePositionChange(newPos.lat(), newPos.lng());
            }
          });

          // Handle marker click
          markerInstance.addListener('click', () => {
            const currentPos = markerInstance.getPosition();
            if (currentPos) {
              handlePositionChange(currentPos.lat(), currentPos.lng());
            }
          });

          setMarker(markerInstance);
          
          // Set initial position if we don't have one
          if (!position) {
            let pos: { lat: number; lng: number };
            if (typeof initialPos === 'object' && 'lat' in initialPos) {
              pos = { 
                lat: typeof initialPos.lat === 'function' ? initialPos.lat() : initialPos.lat, 
                lng: typeof initialPos.lng === 'function' ? initialPos.lng() : initialPos.lng 
              };
            } else {
              pos = { lat: 59.3293, lng: 18.0686 };
            }
            setPosition(pos);
            handlePositionChange(pos.lat, pos.lng);
          }
        }
      } catch (error) {
        console.error('Error loading Google Maps:', error);
      }
    };

    if (!isLoaded) {
      initMap();
    }
  }, [position, isLoaded]);

  const handlePositionChange = async (lat: number, lng: number) => {
    setPosition({ lat, lng });

    // Update or create marker
    if (marker) {
      marker.setPosition({ lat, lng });
    } else if (map) {
      const newMarker = new google.maps.Marker({
        position: { lat, lng },
        map: map,
        draggable: true,
        title: 'Jaktplats'
      });

      newMarker.addListener('dragend', () => {
        const newPos = newMarker.getPosition();
        if (newPos) {
          handlePositionChange(newPos.lat(), newPos.lng());
        }
      });

      setMarker(newMarker);
    }

    // Center map on new position
    if (map) {
      map.panTo({ lat, lng });
    }

    // Reverse geocoding to get address
    try {
      const geocoder = new google.maps.Geocoder();
      const response = await geocoder.geocode({ location: { lat, lng } });
      
      if (response.results && response.results[0]) {
        setAddress(response.results[0].formatted_address);
      }
    } catch (error) {
      console.error('Error getting address:', error);
      setAddress('');
    }
  };

  const getCurrentLocation = () => {
    setIsGettingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          handlePositionChange(latitude, longitude);
          setIsGettingLocation(false);
          alert(`Position hittad! Noggrannhet: ${Math.round(position.coords.accuracy)} meter`);
        },
        (error) => {
          console.error('Error getting location:', error);
          setIsGettingLocation(false);
          
          let errorMessage = "Kunde inte hämta din position.";
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = "Du måste tillåta platsåtkomst i webbläsaren för att använda denna funktion.";
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = "Din position är inte tillgänglig just nu.";
              break;
            case error.TIMEOUT:
              errorMessage = "Det tog för lång tid att hämta din position. Försök igen.";
              break;
            default:
              errorMessage = "Ett fel uppstod när din position skulle hämtas.";
              break;
          }
          alert(errorMessage);
        },
        { 
          enableHighAccuracy: true, 
          timeout: 20000, // Increased to 20 seconds
          maximumAge: 60000 // Cache position for 1 minute
        }
      );
    } else {
      setIsGettingLocation(false);
      alert("Geolocation stöds inte av din webbläsare.");
    }
  };

  const zoomIn = () => {
    if (map) {
      const currentZoom = map.getZoom() || 15;
      map.setZoom(currentZoom + 1);
    }
  };

  const zoomOut = () => {
    if (map) {
      const currentZoom = map.getZoom() || 15;
      map.setZoom(currentZoom - 1);
    }
  };

  const handleConfirmLocation = () => {
    if (position) {
      onLocationSelect(position.lat, position.lng, address);
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-charcoal">Välj Jaktplats</CardTitle>
        <p className="text-sm text-gray-600">
          Dra den röda markören till rätt position eller klicka på kartan för att flytta den
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={getCurrentLocation}
            disabled={isGettingLocation}
            className="flex-1"
          >
            {isGettingLocation ? (
              <>
                <div className="w-4 h-4 border-2 border-forest border-t-transparent rounded-full animate-spin mr-2" />
                Hämtar position...
              </>
            ) : (
              <>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Använd Min Position
              </>
            )}
          </Button>
          
          {position && (
            <Button
              type="button"
              onClick={handleConfirmLocation}
              className="flex-1 bg-forest hover:bg-hunter text-white"
            >
              Bekräfta Position
            </Button>
          )}
        </div>

        <div className="relative">
          <div 
            ref={mapRef}
            className="w-full h-80 rounded-lg border"
            style={{ minHeight: '320px' }}
          />
          
          {/* Zoom controls */}
          <div className="absolute top-2 right-2 flex flex-col gap-1 z-10">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={zoomIn}
              className="w-8 h-8 p-0 bg-white shadow-md hover:bg-gray-50"
              title="Zooma in"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={zoomOut}
              className="w-8 h-8 p-0 bg-white shadow-md hover:bg-gray-50"
              title="Zooma ut"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 12H6" />
              </svg>
            </Button>
          </div>
        </div>

        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-forest border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Laddar karta...</p>
            </div>
          </div>
        )}

        {position && (
          <div className="text-sm space-y-1">
            <p className="font-medium text-charcoal">Vald Position:</p>
            <p className="text-gray-600">
              Latitud: {typeof position.lat === 'number' ? position.lat.toFixed(6) : position.lat}, Longitud: {typeof position.lng === 'number' ? position.lng.toFixed(6) : position.lng}
            </p>
            {address && (
              <p className="text-gray-600">
                <span className="font-medium">Adress:</span> {address}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}