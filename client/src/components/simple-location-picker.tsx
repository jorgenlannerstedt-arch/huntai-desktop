import { useState, useRef, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';

interface SimpleLocationPickerProps {
  onLocationSelect: (lat: number, lng: number, address?: string) => void;
  initialPosition?: { lat: number; lng: number };
  className?: string;
}

export default function SimpleLocationPicker({ onLocationSelect, initialPosition, className }: SimpleLocationPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [marker, setMarker] = useState<google.maps.Marker | null>(null);
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(initialPosition || null);
  const [address, setAddress] = useState<string>('');
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [hasMovedMarker, setHasMovedMarker] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSearching, setIsSearching] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [autocomplete, setAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);

  // Get Google Maps API key
  const { data: mapsConfig } = useQuery({
    queryKey: ['/api/maps-config'],
  });

  const handlePositionChange = async (lat: number, lng: number, markAsMoved = true) => {
    setPosition({ lat, lng });
    
    if (markAsMoved) {
      setHasMovedMarker(true);
    }

    // Update marker position
    if (marker) {
      marker.setPosition({ lat, lng });
    }

    // Get address
    try {
      const geocoder = new google.maps.Geocoder();
      const response = await geocoder.geocode({ location: { lat, lng } });
      
      if (response.results && response.results[0]) {
        const addr = response.results[0].formatted_address;
        setAddress(addr);
      } else {
        setAddress('');
      }
    } catch (error) {
      console.error('Geocoding error:', error);
      setAddress('');
    }
  };

  const confirmPosition = () => {
    if (position) {
      onLocationSelect(position.lat, position.lng, address);
      setHasMovedMarker(false);
    }
  };

  const getCurrentLocation = () => {
    setIsGettingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          console.log('Position found:', { latitude, longitude, accuracy: position.coords.accuracy });
          
          handlePositionChange(latitude, longitude, false); // Don't mark as moved when using GPS
          if (map) {
            map.setCenter({ lat: latitude, lng: longitude });
            map.setZoom(16); // Zoom in a bit more for better accuracy
          }
          onLocationSelect(latitude, longitude, address); // Auto-confirm GPS location
          setIsGettingLocation(false);
          
          // Show success message
          alert(`Position hittad! Noggrannhet: ${Math.round(position.coords.accuracy)} meter`);
        },
        (error) => {
          console.error('Error getting location:', error);
          setIsGettingLocation(false);
          
          let errorMessage = "Kunde inte hämta din position.";
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = "Du måste tillåta platåtkomst i webbläsaren för att använda denna funktion.";
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = "Din position är inte tillgänglig just nu.";
              break;
            case error.TIMEOUT:
              errorMessage = "Positionshämtning tog för lång tid. Försök igen.";
              break;
          }
          
          alert(errorMessage);
        },
        { 
          enableHighAccuracy: true, 
          timeout: 20000, // Increased to 20 seconds timeout for better reliability
          maximumAge: 60000 // Accept cached position up to 1 minute old
        }
      );
    } else {
      setIsGettingLocation(false);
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

  const handleManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || !map) return;
    
    setIsSearching(true);
    try {
      console.log('Manual search for:', searchQuery);
      
      // Predefined Swedish locations for quick testing
      const swedishLocations: { [key: string]: { lat: number; lng: number } } = {
        'stockholm': { lat: 59.3293, lng: 18.0686 },
        'göteborg': { lat: 57.7089, lng: 11.9746 },
        'malmö': { lat: 55.6050, lng: 13.0038 },
        'uppsala': { lat: 59.8586, lng: 17.6389 },
        'västerås': { lat: 59.6162, lng: 16.5528 },
        'örebro': { lat: 59.2741, lng: 15.2066 },
        'linköping': { lat: 58.4108, lng: 15.6214 },
        'helsingborg': { lat: 56.0465, lng: 12.6945 },
        'jönköping': { lat: 57.7826, lng: 14.1618 },
        'norrköping': { lat: 58.5877, lng: 16.1924 }
      };
      
      const searchLower = searchQuery.toLowerCase().trim();
      let targetLocation = swedishLocations[searchLower];
      
      if (!targetLocation) {
        // Try Google Geocoding API as fallback
        try {
          if (typeof google !== 'undefined' && google.maps && google.maps.Geocoder) {
            const geocoder = new google.maps.Geocoder();
            const response = await geocoder.geocode({ 
              address: searchQuery,
              componentRestrictions: { country: 'SE' }
            });
            
            if (response.results && response.results[0]) {
              const location = response.results[0].geometry.location;
              targetLocation = { lat: location.lat(), lng: location.lng() };
            }
          }
        } catch (geocodeError) {
          console.warn('Geocoding failed, using predefined locations only:', geocodeError);
        }
      }
      
      if (targetLocation) {
        console.log('Found location:', targetLocation);
        
        // Update map center and marker
        map.setCenter(targetLocation);
        map.setZoom(16);
        
        // Update marker position
        if (marker) {
          marker.setPosition(targetLocation);
        }
        
        // Update internal state and notify parent
        handlePositionChange(targetLocation.lat, targetLocation.lng, true);
        
        // Clear search
        setSearchQuery('');
        
        console.log('Search completed successfully');
      } else {
        alert(`Plats "${searchQuery}" hittades inte. Försök med en större stad som Stockholm, Göteborg, eller Malmö.`);
      }
    } catch (error) {
      console.error('Search error:', error);
      alert('Ett fel uppstod vid sökningen. Försök igen.');
    } finally {
      setIsSearching(false);
    }
  };

  const searchLocation = async () => {
    if (!searchQuery.trim() || !map) {
      console.warn('Cannot search: missing query or map not initialized');
      return;
    }
    
    setIsSearching(true);
    try {
      // Check if Google Maps API is available
      if (typeof google === 'undefined' || !google.maps || !google.maps.Geocoder) {
        throw new Error('Google Maps API not loaded');
      }

      const geocoder = new google.maps.Geocoder();
      const response = await geocoder.geocode({ 
        address: searchQuery,
        region: 'SE', // Prioritize Swedish results
        componentRestrictions: { country: 'SE' }
      });
      
      console.log('Geocoding response:', response);
      
      if (response.results && response.results.length > 0) {
        const result = response.results[0];
        const location = result.geometry.location;
        const lat = location.lat();
        const lng = location.lng();
        
        console.log('Found location:', { lat, lng, address: result.formatted_address });
        
        // Update map and marker
        map.setCenter({ lat, lng });
        map.setZoom(15);
        handlePositionChange(lat, lng, true);
        
        setSearchQuery(''); // Clear search after successful search
      } else {
        console.warn('No results found for:', searchQuery);
        alert(`Inga resultat hittades för "${searchQuery}". Försök med en mer specifik adress.`);
      }
    } catch (error) {
      console.error('Search error:', error);
      alert(`Fel vid sökning: ${error instanceof Error ? error.message : 'Okänt fel'}`);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    searchLocation();
  };

  useEffect(() => {
    if (!mapsConfig?.apiKey || !mapRef.current) return;

    const initMap = async () => {
      try {
        // Check if Google Maps is already loaded
        if (typeof google !== 'undefined' && google.maps) {
          // Already loaded, proceed
        } else {
          // Load Google Maps JavaScript API only if not already present
          const existingScript = document.querySelector(`script[src*="maps.googleapis.com"]`);
          if (!existingScript) {
            const script = document.createElement('script');
            script.src = `https://maps.googleapis.com/maps/api/js?key=${mapsConfig.apiKey}&libraries=places,geometry`;
            script.async = true;
            
            await new Promise<void>((resolve, reject) => {
              script.onload = () => resolve();
              script.onerror = () => reject(new Error('Failed to load Google Maps'));
              document.head.appendChild(script);
            });
          } else {
            // Script exists, wait for it to load
            await new Promise<void>((resolve) => {
              const checkGoogleMaps = () => {
                if (typeof google !== 'undefined' && google.maps) {
                  resolve();
                } else {
                  setTimeout(checkGoogleMaps, 100);
                }
              };
              checkGoogleMaps();
            });
          }
        }

        // Default to Stockholm if no initial position
        const defaultPos = initialPosition || { lat: 59.3293, lng: 18.0686 };

        // Create map
        const mapInstance = new google.maps.Map(mapRef.current!, {
          center: defaultPos,
          zoom: 15,
          mapTypeId: google.maps.MapTypeId.TERRAIN,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          zoomControl: false, // We'll use custom zoom buttons
        });

        setMap(mapInstance);

        // Create marker immediately
        const markerInstance = new google.maps.Marker({
          position: defaultPos,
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

        setMarker(markerInstance);

        // Add click listener to map
        mapInstance.addListener('click', (event: google.maps.MapMouseEvent) => {
          if (event.latLng) {
            const lat = event.latLng.lat();
            const lng = event.latLng.lng();
            handlePositionChange(lat, lng);
          }
        });

        // Add drag listener to marker
        markerInstance.addListener('dragend', () => {
          const newPos = markerInstance.getPosition();
          if (newPos) {
            handlePositionChange(newPos.lat(), newPos.lng());
          }
        });

        // Set initial position
        if (!position) {
          setPosition(defaultPos);
          handlePositionChange(defaultPos.lat, defaultPos.lng);
        }

        // Initialize Google Places Autocomplete
        setTimeout(() => {
          if (searchInputRef.current && !autocomplete) {
            console.log('Initializing Google Places Autocomplete...');
            try {
              const autocompleteInstance = new google.maps.places.Autocomplete(searchInputRef.current, {
                types: ['geocode'],
                componentRestrictions: { country: 'se' },
                fields: ['place_id', 'geometry', 'name', 'formatted_address']
              });

              const handlePlaceChanged = () => {
                console.log('Place changed event triggered');
                const place = autocompleteInstance.getPlace();
                console.log('Selected place:', place);
                
                if (place && place.geometry && place.geometry.location) {
                  const lat = place.geometry.location.lat();
                  const lng = place.geometry.location.lng();
                  console.log('Moving map to coordinates:', { lat, lng });
                  
                  // Force map update with multiple methods
                  mapInstance.setCenter({ lat, lng });
                  mapInstance.panTo({ lat, lng });
                  mapInstance.setZoom(16);
                  
                  // Force marker update
                  if (markerInstance) {
                    markerInstance.setPosition({ lat, lng });
                    markerInstance.setMap(mapInstance);
                  }
                  
                  // Update internal state directly
                  setPosition({ lat, lng });
                  handlePositionChange(lat, lng, true);
                  
                  console.log('Map and marker forcefully updated');
                } else {
                  console.log('No valid geometry in place data');
                }
              };

              // Add multiple event listeners for better compatibility
              autocompleteInstance.addListener('place_changed', handlePlaceChanged);
              
              // Listen for DOM changes in the autocomplete dropdown
              const observer = new MutationObserver(() => {
                const pacItems = document.querySelectorAll('.pac-item');
                pacItems.forEach(item => {
                  item.addEventListener('click', () => {
                    setTimeout(() => {
                      console.log('Autocomplete item clicked');
                      handlePlaceChanged();
                    }, 100);
                  });
                });
              });
              
              observer.observe(document.body, {
                childList: true,
                subtree: true
              });
              
              // Keyboard navigation handler
              if (searchInputRef.current) {
                searchInputRef.current.addEventListener('keydown', (e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    setTimeout(handlePlaceChanged, 100);
                  }
                  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    setTimeout(() => {
                      const selected = document.querySelector('.pac-item-selected');
                      if (selected) {
                        setTimeout(handlePlaceChanged, 100);
                      }
                    }, 50);
                  }
                });
              }

              setAutocomplete(autocompleteInstance);
              console.log('Google Places Autocomplete initialized successfully');
            } catch (error) {
              console.error('Failed to initialize autocomplete:', error);
            }
          }
        }, 1000);
        
        console.log('Map initialized successfully');

      } catch (error) {
        console.error('Error initializing map:', error);
      }
    };

    initMap();
  }, [mapsConfig?.apiKey, autocomplete]);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-charcoal">Välj skottplats</CardTitle>
        <p className="text-sm text-gray-600">
          Dra den röda markören till rätt position eller klicka på kartan för att flytta den
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search Field with Google Places Autocomplete */}
        <div className="space-y-2">
          <form onSubmit={handleManualSearch} className="flex gap-2">
            <div className="flex-1 relative">
              <Input
                ref={searchInputRef}
                type="text"
                placeholder="Sök plats (börja skriva för förslag...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10 focus:ring-forest"
              />
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            </div>
            <Button
              type="submit"
              variant="outline"
              disabled={isSearching || !searchQuery.trim()}
              className="px-4"
            >
              {isSearching ? (
                <div className="w-4 h-4 border-2 border-forest border-t-transparent rounded-full animate-spin" />
              ) : (
                "Sök"
              )}
            </Button>
          </form>
          <div className="text-xs text-gray-500">
            Skriv en plats och klicka på förslag ELLER klicka "Sök"-knappen
          </div>
        </div>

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
          
          {hasMovedMarker && (
            <Button
              type="button"
              onClick={confirmPosition}
              className="flex-1 bg-forest hover:bg-hunter text-white"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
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

        {position && (
          <div className="text-sm space-y-1">
            <p className="font-medium text-charcoal">Vald Position:</p>
            <p className="text-gray-600">
              Latitud: {position.lat.toFixed(6)}, Longitud: {position.lng.toFixed(6)}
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