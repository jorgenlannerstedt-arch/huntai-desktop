import { useState, useRef, useEffect, useCallback } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, MapPin, Plus, Minus, Target, Dog } from 'lucide-react';

interface LeafletLocationPickerProps {
  onLocationSelect: (huntLat: number, huntLng: number, address?: string, shotLat?: number, shotLng?: number) => void;
  onPositionsConfirmed?: () => void;
  initialPosition?: { lat: number; lng: number };
  initialShotPosition?: { lat: number; lng: number };
  className?: string;
}

export default function LeafletLocationPicker({ onLocationSelect, onPositionsConfirmed, initialPosition, initialShotPosition, className }: LeafletLocationPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);
  const [huntLocationMarker, setHuntLocationMarker] = useState<any>(null);
  const [shotLocationMarker, setShotLocationMarker] = useState<any>(null);
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(initialPosition || null);
  const [shotPosition, setShotPosition] = useState<{ lat: number; lng: number } | null>(initialShotPosition || null);
  const [address, setAddress] = useState<string>('');
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSearching, setIsSearching] = useState(false);
  const [hasMovedMarker, setHasMovedMarker] = useState(false);
  const [activeMarkerMode, setActiveMarkerMode] = useState<'hunt' | 'shot'>('shot');
  const [searchSuggestions, setSearchSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout | null>(null);
  const [distanceLine, setDistanceLine] = useState<any>(null);
  const [distanceLabel, setDistanceLabel] = useState<any>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [layerGroup, setLayerGroup] = useState<any>(null);
  const [mapType, setMapType] = useState<'terrain' | 'satellite'>('terrain');
  const [currentTileLayer, setCurrentTileLayer] = useState<any>(null);

  // Function to switch between terrain and satellite map types
  const switchMapType = (newMapType: 'terrain' | 'satellite') => {
    if (!map || !currentTileLayer) return;
    
    // Remove current tile layer
    map.removeLayer(currentTileLayer);
    
    let newTileLayer;
    if (newMapType === 'satellite') {
      newTileLayer = window.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: '© Esri',
        maxZoom: 18,
      });
    } else {
      newTileLayer = window.L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenTopoMap contributors',
        maxZoom: 17,
        subdomains: ['a', 'b', 'c'],
      });
    }
    
    // Add error handling for new layer
    newTileLayer.on('tileerror', (e) => {
      console.warn('Tile loading error for', newMapType, ':', e);
      // Fallback to OpenStreetMap if tiles fail
      const osmLayer = window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      });
      map.removeLayer(newTileLayer);
      osmLayer.addTo(map);
      setCurrentTileLayer(osmLayer);
    });
    
    newTileLayer.addTo(map);
    setCurrentTileLayer(newTileLayer);
    setMapType(newMapType);
  };

  const handlePositionChange = async (lat: number, lng: number, markAsMoved = true) => {
    // Validate coordinates first
    if (!validateCoordinate(lat) || !validateCoordinate(lng)) {
      console.warn('Invalid coordinates provided to handlePositionChange:', { lat, lng });
      return;
    }

    if (activeMarkerMode === 'hunt') {
      setPosition({ lat, lng });
      
      // Update hunt location marker
      if (huntLocationMarker && window.L) {
        try {
          huntLocationMarker.setLatLng([lat, lng]);
        } catch (error) {
          console.warn('Error updating hunt marker position:', error);
        }
      }
    } else {
      setShotPosition({ lat, lng });
      
      // Update shot location marker
      if (shotLocationMarker && window.L) {
        try {
          shotLocationMarker.setLatLng([lat, lng]);
        } catch (error) {
          console.warn('Error updating shot marker position:', error);
        }
      }
    }

    if (markAsMoved) {
      setHasMovedMarker(true);
    }

    // Get address using Nominatim reverse geocoding
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`);
      const data = await response.json();
      
      if (data && data.display_name) {
        const addr = data.display_name;
        setAddress(addr);
      } else {
        setAddress(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
      }
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      setAddress(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    }

    // Update distance and line after position change
    updateDistanceAndLine();
  };

  // Function to calculate distance between two points in meters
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

  // Function to validate coordinates
  const validateCoordinate = (coord: any): boolean => {
    return typeof coord === 'number' && !isNaN(coord) && isFinite(coord);
  };

  // Function to validate position objects  
  const validatePosition = (pos: any): pos is { lat: number; lng: number } => {
    return pos && 
           typeof pos === 'object' && 
           validateCoordinate(pos.lat) && 
           validateCoordinate(pos.lng);
  };

  // Function to force clear all polylines from map
  const forceCleanMap = useCallback(() => {
    if (map) {
      // Remove all polylines by iterating through all layers with error handling
      try {
        map.eachLayer((layer: any) => {
          if (layer instanceof window.L.Polyline && layer !== huntLocationMarker && layer !== shotLocationMarker) {
            try {
              map.removeLayer(layer);
            } catch (error) {
              console.warn('Error removing polyline:', error);
            }
          }
        });
      } catch (error) {
        console.warn('Error iterating map layers:', error);
      }
    }
  }, [map, huntLocationMarker, shotLocationMarker]);

  // Function to update distance line and calculation with optional position override
  const updateDistanceAndLine = useCallback((huntPos?: {lat: number, lng: number}, shotPos?: {lat: number, lng: number}) => {
    const currentHuntPos = huntPos || position;
    const currentShotPos = shotPos || shotPosition;
    
    // Validate positions before proceeding
    if (!validatePosition(currentHuntPos) || !validatePosition(currentShotPos) || !map || !window.L) {
      console.warn('Invalid positions or map not ready:', { currentHuntPos, currentShotPos, map: !!map });
      forceCleanMap();
      setDistanceLine(null);
      setDistance(null);
      return;
    }
    
    console.log('Updating distance line - positions:', currentHuntPos, currentShotPos);
    
    // Force clean all polylines first
    forceCleanMap();
    
    // Clear layer group if it exists with error handling
    if (layerGroup) {
      try {
        layerGroup.eachLayer((layer) => {
          try {
            layerGroup.removeLayer(layer);
          } catch (error) {
            console.warn('Error removing layer:', error);
          }
        });
      } catch (error) {
        console.warn('Error clearing layer group:', error);
      }
    }

    // Calculate distance with validated coordinates
    try {
      const calculatedDistance = calculateDistance(currentHuntPos.lat, currentHuntPos.lng, currentShotPos.lat, currentShotPos.lng);
      
      if (!validateCoordinate(calculatedDistance)) {
        console.warn('Invalid distance calculated:', calculatedDistance);
        return;
      }
      
      setDistance(calculatedDistance);

      // Create animated line from shot to hunt position with validated coordinates
      const coords = [
        [currentShotPos.lat, currentShotPos.lng],
        [currentHuntPos.lat, currentHuntPos.lng]
      ];
      
      // Validate coordinates before creating polyline
      const validCoords = coords.filter(coord => 
        Array.isArray(coord) && 
        coord.length === 2 && 
        validateCoordinate(coord[0]) && 
        validateCoordinate(coord[1])
      );
      
      if (validCoords.length !== 2) {
        console.warn('Invalid coordinates for polyline:', coords);
        return;
      }

      const newLine = window.L.polyline(validCoords, {
        color: '#fbbf24',
        weight: 4,
        opacity: 0.9,
        dashArray: '8, 12',
        interactive: false,
        className: `animated-distance-line-${Date.now()}`
      });

      // Add directly to map
      newLine.addTo(map);
      setDistanceLine(newLine);

      console.log('New distance line created between:', currentHuntPos, currentShotPos);
    } catch (error) {
      console.error('Error creating distance line:', error);
      forceCleanMap();
      setDistanceLine(null);
      setDistance(null);
    }
  }, [position, shotPosition, map, layerGroup, forceCleanMap, validatePosition, validateCoordinate]);

  const getCurrentLocation = () => {
    setIsGettingLocation(true);
    console.log('Starting geolocation request...');
    
    if (navigator.geolocation) {
      // Check if permissions are already granted
      if (navigator.permissions) {
        navigator.permissions.query({ name: 'geolocation' }).then((result) => {
          console.log('Geolocation permission status:', result.state);
          if (result.state === 'denied') {
            setIsGettingLocation(false);
            alert('Platsåtkomst är blockerad. Aktivera platsåtkomst i webbläsarinställningar:\n\n1. Klicka på låsikonen/platsikonen i adressfältet\n2. Välj "Tillåt" för platsåtkomst\n3. Uppdatera sidan och försök igen');
            return;
          }
        });
      }
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          console.log('Position found:', { latitude, longitude, accuracy: position.coords.accuracy });
          
          // Calculate position for hunt marker (offset from shot position)
          const offsetLat = latitude + 0.0002; // About 20-25 meters north
          const offsetLng = longitude + 0.0002; // About 20-25 meters east
          
          // Set both positions
          setShotPosition({ lat: latitude, lng: longitude });
          setPosition({ lat: offsetLat, lng: offsetLng });
          
          // Update markers on map
          if (map && window.L && map.getContainer()) {
            try {
              // Update shot marker (blue)
              if (shotLocationMarker) {
                shotLocationMarker.setLatLng([latitude, longitude]);
              } else {
                const newShotMarker = window.L.marker([latitude, longitude], {
                  icon: window.L.divIcon({
                    className: 'custom-marker shot-marker',
                    html: '<div class="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-lg"></div>',
                    iconSize: [16, 16],
                    iconAnchor: [8, 8]
                  }),
                  draggable: true
                });
                if (layerGroup && mapInstance.hasLayer(layerGroup)) {
                  newShotMarker.addTo(layerGroup);
                } else {
                  newShotMarker.addTo(mapInstance);
                }
                setShotLocationMarker(newShotMarker);
              }

              // Update hunt marker (red)
              if (huntLocationMarker) {
                huntLocationMarker.setLatLng([offsetLat, offsetLng]);
              } else {
                const newHuntMarker = window.L.marker([offsetLat, offsetLng], {
                  icon: window.L.divIcon({
                    className: 'custom-marker hunt-marker',
                    html: '<div class="w-4 h-4 rounded-full bg-green-600 border-2 border-white shadow-lg"></div>',
                    iconSize: [16, 16],
                    iconAnchor: [8, 8]
                  }),
                  draggable: true
                });
                if (layerGroup && mapInstance.hasLayer(layerGroup)) {
                  newHuntMarker.addTo(layerGroup);
                } else {
                  newHuntMarker.addTo(mapInstance);
                }
                setHuntLocationMarker(newHuntMarker);
              }

              map.setView([latitude, longitude], 16);
            } catch (error) {
              console.error('Error adding markers in getCurrentLocation:', error);
            }
          }
          
          // Don't call onLocationSelect here - only from confirm button
          setIsGettingLocation(false);
          
          alert(`Position hittad! Noggrannhet: ${Math.round(position.coords.accuracy)} meter`);
        },
        (error) => {
          console.error('Geolocation error:', error);
          setIsGettingLocation(false);
          
          let errorMessage = "Kunde inte hämta din position. ";
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMessage += "Platsåtkomst är blockerad. Aktivera platsåtkomst:\n\n1. Klicka på låsikonen/platsikonen i adressfältet\n2. Välj 'Tillåt' för platsåtkomst\n3. Uppdatera sidan och försök igen";
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage += "Position är inte tillgänglig. Kontrollera att GPS är aktiverat på din enhet och att du har internetanslutning.";
              break;
            case error.TIMEOUT:
              errorMessage += "Timeout efter 20 sekunder. Försök igen eller placera markören manuellt på kartan.";
              break;
            default:
              errorMessage += "Ett okänt fel uppstod. Försök igen eller placera markören manuellt.";
              break;
          }
          
          alert(errorMessage);
        },
        { 
          enableHighAccuracy: false, // Use network positioning only
          timeout: 5000, // Short 5-second timeout for fast response
          maximumAge: 900000 // Cache position for 15 minutes
        }
      );
    } else {
      setIsGettingLocation(false);
      alert("Geolokalisering stöds inte av denna webbläsare.");
    }
  };

  const zoomIn = () => {
    if (map) {
      const currentZoom = map.getZoom();
      map.setZoom(currentZoom + 1);
    }
  };

  const zoomOut = () => {
    if (map) {
      const currentZoom = map.getZoom();
      map.setZoom(currentZoom - 1);
    }
  };

  // Debounced autocomplete search function
  const debouncedSearchSuggestions = (query: string) => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    if (query.length < 2) {
      setSearchSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=se&limit=5&addressdetails=1`);
        const data = await response.json();
        
        if (data && data.length > 0) {
          setSearchSuggestions(data);
          setShowSuggestions(true);
        } else {
          setSearchSuggestions([]);
          setShowSuggestions(false);
        }
      } catch (error) {
        console.error('Autocomplete error:', error);
        setSearchSuggestions([]);
        setShowSuggestions(false);
      }
    }, 300); // 300ms delay

    setDebounceTimer(timer);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    console.log('Search initiated with query:', searchQuery);
    
    if (!searchQuery.trim()) {
      console.log('Empty search query, returning');
      return;
    }
    
    setIsSearching(true);
    setShowSuggestions(false);
    
    try {
      // Use Nominatim geocoding for search with better parameters
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&countrycodes=se&limit=1&addressdetails=1`;
      console.log('Fetching URL:', url);
      
      const response = await fetch(url);
      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);
      
      const data = await response.json();
      console.log('Response data:', data);
      
      if (data && data.length > 0) {
        const result = data[0];
        const lat = parseFloat(result.lat);
        const lng = parseFloat(result.lon);
        
        // Calculate offset positions for both markers (500m apart in east-west direction)
        const offsetDistance = 0.005; // roughly 500 meters
        const huntLat = lat;
        const huntLng = lng + offsetDistance; // Hunt marker to the east
        const shotLat = lat;
        const shotLng = lng - offsetDistance; // Shot marker to the west
        
        console.log('Setting positions - Hunt:', { lat: huntLat, lng: huntLng }, 'Shot:', { lat: shotLat, lng: shotLng });
        
        // Update both position states
        setPosition({ lat: huntLat, lng: huntLng });
        setShotPosition({ lat: shotLat, lng: shotLng });
        
        // Update map view to center between markers
        if (map) {
          console.log('Updating map view to:', [lat, lng]);
          map.setView([lat, lng], 16);
        } else {
          console.log('Map not available');
        }
        
        // Update or create both markers with proper error handling
        if (map && window.L && map.getContainer()) {
          try {
            // Update or create hunt marker (red)
            if (huntLocationMarker) {
              huntLocationMarker.setLatLng([huntLat, huntLng]);
            } else {
              const newHuntMarker = window.L.marker([huntLat, huntLng], {
                icon: window.L.divIcon({
                  className: 'custom-marker hunt-marker',
                  html: '<div class="w-4 h-4 rounded-full bg-green-600 border-2 border-white shadow-lg"></div>',
                  iconSize: [16, 16],
                  iconAnchor: [8, 8]
                }),
                draggable: true
              });
              if (layerGroup && map.hasLayer(layerGroup)) {
                newHuntMarker.addTo(layerGroup);
              } else {
                newHuntMarker.addTo(map);
              }
              setHuntLocationMarker(newHuntMarker);
            }

            // Update or create shot marker (blue)
            if (shotLocationMarker) {
              shotLocationMarker.setLatLng([shotLat, shotLng]);
            } else {
              const newShotMarker = window.L.marker([shotLat, shotLng], {
                icon: window.L.divIcon({
                  className: 'custom-marker shot-marker',
                  html: '<div class="w-4 h-4 rounded-full bg-red-600 border-2 border-white shadow-lg"></div>',
                  iconSize: [16, 16],
                  iconAnchor: [8, 8]
                }),
                draggable: true
              });
              if (layerGroup && map.hasLayer(layerGroup)) {
                newShotMarker.addTo(layerGroup);
              } else {
                newShotMarker.addTo(map);
              }
              setShotLocationMarker(newShotMarker);
            }
          } catch (error) {
            console.error('Error adding markers:', error);
          }
        }
        
        // Update address and trigger position change
        setAddress(result.display_name || '');
        handlePositionChange(huntLat, huntLng, true);
        
        // Update distance line with new positions
        setTimeout(() => {
          updateDistanceAndLine({ lat: huntLat, lng: huntLng }, { lat: shotLat, lng: shotLng });
        }, 100);
        
        setSearchQuery('');
      } else {
        alert(`Plats "${searchQuery}" hittades inte. Försök med en annan sökterm.`);
      }
    } catch (error) {
      console.error('Search error:', error);
      alert('Ett fel uppstod vid sökningen. Försök igen.');
    } finally {
      setIsSearching(false);
    }
  };

  const selectSuggestion = (suggestion: any) => {
    const lat = parseFloat(suggestion.lat);
    const lng = parseFloat(suggestion.lon);
    
    // Calculate offset positions for both markers (500m apart in east-west direction)
    const offsetDistance = 0.005; // roughly 500 meters
    const huntLat = lat;
    const huntLng = lng + offsetDistance; // Hunt marker to the east
    const shotLat = lat;
    const shotLng = lng - offsetDistance; // Shot marker to the west
    
    // Update both position states
    setPosition({ lat: huntLat, lng: huntLng });
    setShotPosition({ lat: shotLat, lng: shotLng });
    
    // Update map view to center between markers
    if (map) {
      map.setView([lat, lng], 16);
    }
    
    // Update or create both markers with proper error handling
    if (map && window.L && map.getContainer()) {
      try {
        // Update or create hunt marker (red)
        if (huntLocationMarker) {
          huntLocationMarker.setLatLng([huntLat, huntLng]);
        } else {
          const newHuntMarker = window.L.marker([huntLat, huntLng], {
            icon: window.L.divIcon({
              className: 'custom-marker hunt-marker',
              html: '<div class="w-4 h-4 rounded-full bg-red-600 border-2 border-white shadow-lg"></div>',
              iconSize: [16, 16],
              iconAnchor: [8, 8]
            }),
            draggable: true
          });
          if (layerGroup && map.hasLayer(layerGroup)) {
            newHuntMarker.addTo(layerGroup);
          } else {
            newHuntMarker.addTo(map);
          }
          setHuntLocationMarker(newHuntMarker);
        }

        // Update or create shot marker (blue)
        if (shotLocationMarker) {
          shotLocationMarker.setLatLng([shotLat, shotLng]);
        } else {
          const newShotMarker = window.L.marker([shotLat, shotLng], {
            icon: window.L.divIcon({
              className: 'custom-marker shot-marker',
              html: '<div class="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-lg"></div>',
              iconSize: [16, 16],
              iconAnchor: [8, 8]
            }),
            draggable: true
          });
          if (layerGroup && map.hasLayer(layerGroup)) {
            newShotMarker.addTo(layerGroup);
          } else {
            newShotMarker.addTo(map);
          }
          setShotLocationMarker(newShotMarker);
        }
      } catch (error) {
        console.error('Error adding markers in selectSuggestion:', error);
      }
    }
    
    // Update address and trigger reverse geocoding
    setAddress(suggestion.display_name || '');
    handlePositionChange(huntLat, huntLng, true);
    
    // Update distance line with new positions
    setTimeout(() => {
      updateDistanceAndLine({ lat: huntLat, lng: huntLng }, { lat: shotLat, lng: shotLng });
    }, 100);
    
    setSearchQuery('');
    setShowSuggestions(false);
  };

  // Handle click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.search-container')) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
    };
  }, [debounceTimer]);

  useEffect(() => {
    if (!mapRef.current) {
      console.log('Map ref not ready yet');
      return;
    }

    const initMap = async () => {
      try {
        console.log('Starting map initialization...');
        
        // Load Leaflet dynamically
        if (!window.L) {
          console.log('Loading Leaflet library...');
          
          // Load Leaflet CSS
          const cssLink = document.createElement('link');
          cssLink.rel = 'stylesheet';
          cssLink.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
          document.head.appendChild(cssLink);

          // Load Leaflet JS
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
          await new Promise((resolve, reject) => {
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
          });
          
          console.log('Leaflet library loaded successfully');
        }

        // Wait a bit for DOM to be ready
        await new Promise(resolve => setTimeout(resolve, 100));

        // Check if map container still exists and is valid
        if (!mapRef.current) {
          console.warn('Map container disappeared during initialization');
          return;
        }

        // Properly clean up any existing map instance
        if (mapRef.current._leaflet_id) {
          console.log('Clearing existing map instance');
          try {
            // Remove the Leaflet ID to allow reuse
            delete mapRef.current._leaflet_id;
          } catch (error) {
            console.warn('Error cleaning existing map ID:', error);
          }
        }

        // Clear container content
        mapRef.current.innerHTML = '';

        // Default to Stockholm if no initial position
        const defaultPos = initialPosition || { lat: 59.3293, lng: 18.0686 };
        console.log('Using default position:', defaultPos);

        // Create map with terrain layer and mobile-optimized settings
        const mapInstance = window.L.map(mapRef.current, {
          zoomControl: false,  // Disable default zoom controls to avoid duplicates
          tapTolerance: 15,   // Increase tap tolerance for better mobile experience
          touchZoom: true,    // Enable touch zoom
          dragging: true,     // Enable dragging
          maxZoom: 19,        // Set max zoom for better performance
          preferCanvas: false  // Use SVG renderer for better compatibility
        }).setView([defaultPos.lat, defaultPos.lng], 15);

        console.log('Map instance created successfully');

        // Add initial terrain layer with fallback
        const terrainLayer = window.L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenTopoMap contributors',
          maxZoom: 17,
          subdomains: ['a', 'b', 'c'],
        });
        
        terrainLayer.addTo(mapInstance);
        setCurrentTileLayer(terrainLayer);
        console.log('Terrain layer added successfully');
        
        // Add error handling for tile loading
        terrainLayer.on('tileerror', (e) => {
          console.warn('Tile loading error:', e);
          // Fallback to OpenStreetMap if terrain fails
          const osmLayer = window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19,
          });
          mapInstance.removeLayer(terrainLayer);
          osmLayer.addTo(mapInstance);
          setCurrentTileLayer(osmLayer);
        });

        setMap(mapInstance);

        // Wait for map to be fully initialized before adding markers
        setTimeout(() => {
          try {
            // Only add markers if map is still valid
            if (!mapInstance || !mapInstance.getContainer()) {
              console.warn('Map instance invalid when adding markers');
              return;
            }

            // Create hunt location marker (green) - both markers always visible
            const huntMarkerInstance = window.L.marker([defaultPos.lat + 0.001, defaultPos.lng + 0.001], {
              icon: window.L.divIcon({
                className: 'custom-marker hunt-marker',
                html: '<div style="background-color: #16a34a; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); cursor: pointer; touch-action: manipulation;"></div>',
                iconSize: [20, 20],
                iconAnchor: [10, 10]
              }),
              draggable: true,
              title: 'Vilt - Dra mig till platsen där viltet var',
              bubblingMouseEvents: false  // Prevent event bubbling conflicts
            });

            huntMarkerInstance.addTo(mapInstance);
            setHuntLocationMarker(huntMarkerInstance);
            setPosition({ lat: defaultPos.lat + 0.001, lng: defaultPos.lng + 0.001 });

            // Create shot location marker (red) - both markers always visible
            const shotMarkerInstance = window.L.marker([defaultPos.lat, defaultPos.lng], {
              icon: window.L.divIcon({
                className: 'custom-marker shot-marker',
                html: '<div style="background-color: #dc2626; width: 20px; height: 20px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); cursor: pointer; touch-action: manipulation;"></div>',
                iconSize: [20, 20],
                iconAnchor: [10, 10]
              }),
              draggable: true,
              title: 'Skottplats - Dra mig till platsen där du sköt',
              bubblingMouseEvents: false  // Prevent event bubbling conflicts
            });

            shotMarkerInstance.addTo(mapInstance);
            setShotPosition({ lat: defaultPos.lat, lng: defaultPos.lng });
            setShotLocationMarker(shotMarkerInstance);

            // Create dedicated layer group for distance lines
            const distanceLayerGroup = window.L.layerGroup().addTo(mapInstance);
            setLayerGroup(distanceLayerGroup);

            // Add comprehensive touch and drag listeners to markers
            huntMarkerInstance.on('dragstart', () => {
              setActiveMarkerMode('hunt');
            });
            
            huntMarkerInstance.on('drag', () => {
              const newPos = huntMarkerInstance.getLatLng();
              const newHuntPos = { lat: newPos.lat, lng: newPos.lng };
              setPosition(newHuntPos);
            });
            
            huntMarkerInstance.on('dragend', () => {
              const newPos = huntMarkerInstance.getLatLng();
              const newHuntPos = { lat: newPos.lat, lng: newPos.lng };
              const currentShotPos = shotMarkerInstance.getLatLng();
              const shotPos = { lat: currentShotPos.lat, lng: currentShotPos.lng };
              console.log('Hunt marker moved to:', newHuntPos, 'Shot at:', shotPos);
              setPosition(newHuntPos);
              setActiveMarkerMode('hunt');
              setHasMovedMarker(true);
              // Force immediate distance update with both actual positions
              updateDistanceAndLine(newHuntPos, shotPos);
            });

            shotMarkerInstance.on('dragstart', () => {
              setActiveMarkerMode('shot');
            });
            
            shotMarkerInstance.on('drag', () => {
              const newPos = shotMarkerInstance.getLatLng();
              const newShotPos = { lat: newPos.lat, lng: newPos.lng };
              setShotPosition(newShotPos);
            });
            
            shotMarkerInstance.on('dragend', () => {
              const newPos = shotMarkerInstance.getLatLng();
              const newShotPos = { lat: newPos.lat, lng: newPos.lng };
              const currentHuntPos = huntMarkerInstance.getLatLng();
              const huntPos = { lat: currentHuntPos.lat, lng: currentHuntPos.lng };
              console.log('Shot marker moved to:', newShotPos, 'Hunt at:', huntPos);
              setShotPosition(newShotPos);
              setActiveMarkerMode('shot');
              setHasMovedMarker(true);
              // Force immediate distance update with both actual positions
              updateDistanceAndLine(huntPos, newShotPos);
            });

            console.log('Markers added successfully after delay');
          } catch (error) {
            console.error('Error adding markers after delay:', error);
          }
        }, 100);

        // Initial distance calculation and line - force update after markers are created
        setTimeout(() => {
          setMap(mapInstance);
          updateDistanceAndLine();
        }, 200);

        // Add click listener to map
        mapInstance.on('click', (e: any) => {
          const lat = e.latlng.lat;
          const lng = e.latlng.lng;
          handlePositionChange(lat, lng);
        });

        // Set initial position
        if (!position) {
          setPosition(defaultPos);
          handlePositionChange(defaultPos.lat, defaultPos.lng, false);
        }

        console.log('Leaflet map initialized successfully');

      } catch (error) {
        console.error('Error initializing Leaflet map:', error);
      }
    };

    initMap();
  }, []);

  // Update distance line when positions change
  useEffect(() => {
    if (map && position && shotPosition) {
      console.log('Updating distance line with positions:', position, shotPosition);
      // Add small delay to ensure previous cleanup is complete
      setTimeout(() => {
        updateDistanceAndLine();
      }, 10);
    }
  }, [position, shotPosition, map, updateDistanceAndLine]);

  // Cleanup function
  useEffect(() => {
    return () => {
      try {
        console.log('Starting map cleanup...');
        
        // Clean markers first
        if (huntLocationMarker) {
          try {
            huntLocationMarker.off();
            if (map && map.hasLayer && map.hasLayer(huntLocationMarker)) {
              map.removeLayer(huntLocationMarker);
            }
          } catch (error) {
            console.warn('Error removing hunt marker:', error);
          }
        }
        
        if (shotLocationMarker) {
          try {
            shotLocationMarker.off();
            if (map && map.hasLayer && map.hasLayer(shotLocationMarker)) {
              map.removeLayer(shotLocationMarker);
            }
          } catch (error) {
            console.warn('Error removing shot marker:', error);
          }
        }
        
        // Clean distance line
        if (distanceLine) {
          try {
            if (map && map.hasLayer && map.hasLayer(distanceLine)) {
              map.removeLayer(distanceLine);
            }
          } catch (error) {
            console.warn('Error removing distance line:', error);
          }
        }
        
        // Clean layer group
        if (layerGroup && map) {
          try {
            if (layerGroup.clearLayers) {
              layerGroup.clearLayers();
            }
            if (map.hasLayer && map.hasLayer(layerGroup)) {
              map.removeLayer(layerGroup);
            }
          } catch (error) {
            console.warn('Error cleaning layer group:', error);
          }
        }
        
        // Clean map last with proper disposal
        if (map) {
          try {
            // Remove all event listeners
            if (map.off) {
              map.off();
            }
            
            // Remove all layers safely
            if (map.eachLayer) {
              map.eachLayer((layer) => {
                try {
                  if (map.removeLayer) {
                    map.removeLayer(layer);
                  }
                } catch (error) {
                  console.warn('Error removing map layer:', error);
                }
              });
            }
            
            // Properly dispose of the map
            if (map.remove) {
              map.remove();
            }
            
            // Clear the container's Leaflet ID to allow reuse
            if (mapRef.current && mapRef.current._leaflet_id) {
              delete mapRef.current._leaflet_id;
            }
            
            console.log('Map cleanup completed successfully');
          } catch (error) {
            console.warn('Error removing map:', error);
          }
        }
      } catch (error) {
        console.warn('Error during Leaflet cleanup:', error);
      }
    };
  }, [layerGroup, map, huntLocationMarker, shotLocationMarker, distanceLine]);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-charcoal">Välj skottplats</CardTitle>
        <p className="text-sm text-gray-600">
          Justera markörerna till rätt position för din plats och viltet
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Location Button and Search Field on Same Row */}
        <div className="flex gap-2">
          <div className="flex flex-col gap-2">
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
                  Använd Min Position
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                if (map) {
                  const center = map.getCenter();
                  const offsetLat = center.lat + 0.0002;
                  const offsetLng = center.lng + 0.0002;
                  
                  setShotPosition({ lat: center.lat, lng: center.lng });
                  setPosition({ lat: offsetLat, lng: offsetLng });
                  
                  alert('Markör placerad i kartcentrum. Dra markörerna för att justera positionen exakt.');
                }
              }}
              className="text-xs text-gray-600 hover:bg-gray-100"
            >
              Placera Här
            </Button>
          </div>
          
          <div className="flex-1 relative search-container">
            <Input
              type="text"
              placeholder="Sök plats (t.ex. Stockholm, Göteborg, Malmö)"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                debouncedSearchSuggestions(e.target.value);
              }}
              onFocus={() => {
                if (searchQuery.length >= 2) {
                  setShowSuggestions(true);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSearch(e);
                }
              }}
              className="pr-10 focus:ring-forest"
            />
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            
            {/* Autocomplete Suggestions */}
            {showSuggestions && searchSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto z-50 mt-1">
                {searchSuggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => selectSuggestion(suggestion)}
                    className="w-full text-left px-3 py-2 hover:bg-gray-100 border-b border-gray-100 last:border-b-0"
                  >
                    <div className="font-medium text-sm">
                      {suggestion.display_name}
                    </div>
                    <div className="text-xs text-gray-500">
                      {suggestion.type && `${suggestion.type} - `}
                      {suggestion.class}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          
          <Button
            type="button"
            variant="outline"
            disabled={isSearching || !searchQuery.trim()}
            className="px-4"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleSearch(e);
            }}
          >
            {isSearching ? (
              <div className="w-4 h-4 border-2 border-forest border-t-transparent rounded-full animate-spin" />
            ) : (
              "Sök"
            )}
          </Button>
        </div>

        {/* Marker Mode Toggle and Map Type Toggle */}
        <div className="flex gap-2 p-3 bg-gray-50 rounded-lg">
          {/* Marker Mode Toggle - moved to left */}
          <div className="flex gap-2 flex-1 mr-4">
            <Button
              type="button"
              variant={activeMarkerMode === 'shot' ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setActiveMarkerMode('shot');
              }}
              className={`flex-1 flex items-center gap-2 ${
                activeMarkerMode === 'shot' 
                  ? 'bg-red-600 hover:bg-red-700 text-white border-red-600' 
                  : 'border-red-300 text-red-700 hover:bg-red-50'
              }`}
            >
              <div className="w-3 h-3 rounded-full bg-red-600 border border-white shadow-sm"></div>
              Skottplats
            </Button>
            <Button
              type="button"
              variant={activeMarkerMode === 'hunt' ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setActiveMarkerMode('hunt');
              }}
              className={`flex-1 flex items-center gap-2 ${
                activeMarkerMode === 'hunt' 
                  ? 'bg-green-600 hover:bg-green-700 text-white border-green-600' 
                  : 'border-green-300 text-green-700 hover:bg-green-50'
              }`}
            >
              <div className="w-3 h-3 rounded-full bg-green-600 border border-white shadow-sm"></div>
              Vilt
            </Button>
          </div>

          {/* Map Type Toggle - moved to right */}
          <div className="flex gap-1">
            <Button
              type="button"
              variant={mapType === 'terrain' ? 'default' : 'outline'}
              size="sm"
              onClick={() => switchMapType('terrain')}
              className="text-xs px-3"
            >
              Terräng
            </Button>
            <Button
              type="button"
              variant={mapType === 'satellite' ? 'default' : 'outline'}
              size="sm"
              onClick={() => switchMapType('satellite')}
              className="text-xs px-3"
            >
              Satellit
            </Button>
          </div>
        </div>

        {/* Map Container */}
        <div className="relative">
          <div 
            ref={mapRef} 
            className="w-full h-96 rounded-lg border border-gray-300"
            style={{ minHeight: '384px' }}
          />
          
          {/* Distance Display - Top Left Corner */}
          {distance !== null && (
            <div className="absolute top-2 left-2 z-[1001] bg-white/95 backdrop-blur-sm p-3 rounded-lg border border-yellow-300 shadow-lg">
              <p className="text-sm font-semibold text-yellow-800">
                <strong>Skjutavstånd:</strong> {distance >= 1000 
                  ? `${(distance / 1000).toFixed(1)} km`
                  : `${Math.round(distance)} m`}
              </p>
            </div>
          )}

          {/* Zoom Controls - Top Right Corner */}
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

        {/* Position Display - Hidden as requested */}
        {false && position && (
          <div className="text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              <span>Position: {position.lat.toFixed(6)}, {position.lng.toFixed(6)}</span>
            </div>
            {address && (
              <p className="mt-1 text-xs text-gray-500">{address}</p>
            )}
          </div>
        )}

        {/* Confirm Button */}
        <Button
          type="button"
          onClick={async () => {
            if (!position || !shotPosition) return;
            
            console.log('Confirming positions - Hunt:', position, 'Shot:', shotPosition);
            
            // Always get fresh address from shot position (blue marker)
            try {
              const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${shotPosition.lat}&lon=${shotPosition.lng}&addressdetails=1`;
              console.log('Fetching shot position address from:', url);
              
              const response = await fetch(url);
              const data = await response.json();
              console.log('Shot position address response:', data);
              
              const shotAddress = data.display_name || `Lat: ${shotPosition.lat.toFixed(6)}, Lng: ${shotPosition.lng.toFixed(6)}`;
              console.log('Using shot address:', shotAddress);
              
              // Send hunt location (red marker) and shot location (blue marker)
              onLocationSelect(
                shotPosition.lat,  // Hunt location (where animal was found)
                shotPosition.lng,  
                shotAddress,       // Address from shot position
                position.lat,      // Shot location (where hunter shot from)
                position.lng
              );
              setHasMovedMarker(false); // Reset after confirming
              
              // Trigger the positions confirmed callback
              if (onPositionsConfirmed) {
                onPositionsConfirmed();
              }
            } catch (error) {
              console.error('Error getting shot position address:', error);
              // Use coordinates as fallback
              const fallbackAddress = `Lat: ${shotPosition.lat.toFixed(6)}, Lng: ${shotPosition.lng.toFixed(6)}`;
              onLocationSelect(
                shotPosition.lat,  // Hunt location (where animal was found)
                shotPosition.lng,  
                fallbackAddress,
                position.lat,      // Shot location (where hunter shot from)
                position.lng
              );
              setHasMovedMarker(false); // Reset after confirming
              
              // Trigger the positions confirmed callback
              if (onPositionsConfirmed) {
                onPositionsConfirmed();
              }
            }
          }}
          disabled={!position}
          className={`w-full ${hasMovedMarker 
            ? 'bg-black text-white hover:bg-gray-800 border-black' 
            : 'bg-white text-black border-black border hover:bg-gray-50'
          }`}
        >
          Bekräfta mina positioner
        </Button>
      </CardContent>
    </Card>
  );
}