import { useState, useRef, useEffect } from 'react';
import { ChevronLeft, Search, MapPin, Target, ChevronDown, ChevronUp } from 'lucide-react';
import { useLocation } from 'wouter';
import { Input } from '@/components/ui/input';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface Pass {
  id: number;
  name: string;
  description?: string;
}

interface Participant {
  id: number;
  name: string;
  email: string;
  role: string;
  assignedStands: Array<{
    standName: string;
    description?: string;
    day: number;
  }>;
}

// Set Mapbox access token
mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

export default function NewPassForm() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPassId, setSelectedPassId] = useState<number | null>(null);
  const [selectedPass, setSelectedPass] = useState<Pass | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const markersRef = useRef<{ [key: string]: mapboxgl.Marker }>({});

  // Get hunt ID from URL or context (for now using 18, but should be dynamic)
  // TODO: Make this dynamic - extract from URL params, localStorage, or hunt context
  // Different hunt invitations will have different properties and hunting stands
  const huntId = 18;

  // Fetch hunt invitation details to get property info
  const { data: huntInvitation } = useQuery({
    queryKey: ['/api/mobile-hunt', huntId, 'invitation-details'],
    enabled: true
  });

  // Fetch hunting stands for the specific property from the hunt invitation
  const { data: huntingStands } = useQuery({
    queryKey: ['/api/mobile-hunt', huntId, 'hunting-stands'],
    enabled: true
  });

  // Fetch hunt participants to check assigned passes
  const { data: participants } = useQuery({
    queryKey: ['/api/mobile-hunt', huntId, 'participants'],
    enabled: true
  });

  // Convert hunting stands to pass format and sort alphabetically
  const allPasses: Pass[] = Array.isArray(huntingStands) ? huntingStands
    .map((stand: any) => ({
      id: stand.id,
      name: stand.name,
      description: stand.description
    }))
    .sort((a: Pass, b: Pass) => a.name.localeCompare(b.name, 'sv')) : [];

  // Get set of passes already taken by other hunters
  const takenPasses = new Set<string>();
  if (Array.isArray(participants)) {
    participants.forEach((participant: Participant) => {
      if (participant.assignedStands && Array.isArray(participant.assignedStands)) {
        participant.assignedStands.forEach(stand => {
          if (stand.standName) {
            takenPasses.add(stand.standName);
          }
        });
      }
    });
  }

  // Check if a pass is taken by another hunter
  const isPassTaken = (passName: string): boolean => {
    return takenPasses.has(passName);
  };

  // Filter passes based on search term
  const filteredPasses = allPasses.filter(pass =>
    pass.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handlePassSelection = (passId: number) => {
    // Don't allow selection of taken passes
    const pass = allPasses.find(p => p.id === passId);
    if (pass && isPassTaken(pass.name)) {
      return;
    }

    if (selectedPassId === passId) {
      // Deselect if clicking the same pass
      setSelectedPassId(null);
      setSelectedPass(null);
    } else {
      setSelectedPassId(passId);
      setSelectedPass(pass || null);
    }
  };

  // Initialize Mapbox map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Default center - will be updated when hunting stands load
    mapRef.current = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/outdoors-v12',
      center: [17.1511, 60.7282], // Default center, will be adjusted to property
      zoom: 12
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Calculate map center from hunting stands
  const calculateMapCenter = (stands: any[]) => {
    if (!stands || stands.length === 0) return [17.1511, 60.7282]; // Default fallback
    
    const avgLng = stands.reduce((sum, stand) => sum + stand.longitude, 0) / stands.length;
    const avgLat = stands.reduce((sum, stand) => sum + stand.latitude, 0) / stands.length;
    
    return [avgLng, avgLat];
  };

  // Update map center and bounds when hunting stands load
  useEffect(() => {
    if (!mapRef.current || !huntingStands || !Array.isArray(huntingStands) || huntingStands.length === 0) return;

    // Calculate center point from all hunting stands
    const center = calculateMapCenter(huntingStands);
    
    // Create bounds that include all hunting stands
    const bounds = new mapboxgl.LngLatBounds();
    huntingStands.forEach((stand: any) => {
      bounds.extend([stand.longitude, stand.latitude]);
    });

    // Fit map to bounds with padding
    mapRef.current.fitBounds(bounds, {
      padding: 50,
      maxZoom: 14
    });
  }, [huntingStands]);

  // Update markers when data changes
  useEffect(() => {
    if (!mapRef.current || !huntingStands || !Array.isArray(huntingStands)) return;

    // Clear existing markers
    Object.values(markersRef.current).forEach(marker => marker.remove());
    markersRef.current = {};

    // Add markers for all hunting stands from the current hunt invitation property
    huntingStands.forEach((stand: any) => {
      const isTaken = isPassTaken(stand.name);
      const isSelected = selectedPassId === stand.id;
      
      // Create marker element
      const el = document.createElement('div');
      el.className = 'custom-mapbox-marker';
      el.style.width = isSelected ? '22px' : '16px';
      el.style.height = isSelected ? '22px' : '16px';
      el.style.borderRadius = '50%';
      el.style.border = isSelected ? '3px solid white' : '2px solid white';
      el.style.boxShadow = '0 2px 6px rgba(0,0,0,0.4)';
      el.style.cursor = 'pointer';
      
      if (isSelected) {
        el.style.backgroundColor = '#2563eb';
      } else if (isTaken) {
        el.style.backgroundColor = '#dc2626';
      } else {
        el.style.backgroundColor = '#16a34a';
      }

      // Add click handler
      el.addEventListener('click', () => {
        handlePassSelection(stand.id);
        centerMapOnPass({ id: stand.id, name: stand.name, description: stand.description });
      });

      // Create marker
      const marker = new mapboxgl.Marker(el)
        .setLngLat([stand.longitude, stand.latitude])
        .setPopup(new mapboxgl.Popup({ offset: 25 })
          .setHTML(`
            <div style="text-align: center;">
              <h4 style="font-weight: 600; color: black; margin-bottom: 4px;">${stand.name}</h4>
              ${stand.description ? `<p style="color: #666; font-size: 14px; margin-bottom: 4px;">${stand.description}</p>` : ''}
              ${isTaken ? '<p style="color: #dc2626; font-size: 12px; font-weight: 600;">(Upptaget)</p>' : ''}
            </div>
          `));
      
      if (mapRef.current) {
        marker.addTo(mapRef.current);
      }

      markersRef.current[stand.id] = marker;
    });
  }, [huntingStands, selectedPassId, participants]);

  // Center map on a specific pass
  const centerMapOnPass = (pass: Pass) => {
    if (mapRef.current && huntingStands && Array.isArray(huntingStands)) {
      const stand = huntingStands.find((s: any) => s.name === pass.name);
      if (stand) {
        mapRef.current.flyTo({
          center: [stand.longitude, stand.latitude],
          zoom: 16,
          speed: 1.2
        });
      }
    }
  };

  // Handle "Visa pass" - center map on selected pass
  const handleShowOnMap = () => {
    if (selectedPass) {
      centerMapOnPass(selectedPass);
      
      toast({
        title: "Pass centrerat på kartan",
        description: `${selectedPass.name} visas nu på kartan`,
      });
    }
  };

  // Handle "Gör till mitt pass" - make selected pass the active navigation target
  const handleMakeMyPass = () => {
    if (selectedPass) {
      // Check if the pass is already taken by another hunter
      if (isPassTaken(selectedPass.name)) {
        toast({
          title: "Pass upptaget",
          description: `${selectedPass.name} är redan tilldelat en annan jägare`,
          variant: "destructive"
        });
        return;
      }
      
      // Store the selected pass as the user's active pass
      localStorage.setItem('selectedPass', JSON.stringify({
        name: selectedPass.name,
        id: selectedPass.id
      }));
      
      toast({
        title: "Pass tilldelat",
        description: `${selectedPass.name} är nu ditt aktiva pass`,
      });
      
      // Navigate back to main interface which will start navigation to this pass
      setLocation('/navigate-to-stand');
    }
  };



  return (
    <div className="min-h-screen" style={{ backgroundColor: '#8a8a8a' }}>
      {/* Header with chevron left and title */}
      <div className="px-4 pt-6 pb-4 flex items-center">
        <button
          onClick={() => setLocation('/navigate-to-stand?menu=open')}
          className="text-white hover:text-gray-200 transition-colors mr-3"
        >
          <ChevronLeft className="w-7 h-7" />
        </button>
        <h1 className="text-white text-lg font-medium">Sök pass</h1>
      </div>

      {/* Search Bar with Dropdown */}
      <div className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 z-10" />
          <Input
            type="text"
            placeholder="Sök pass..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsDropdownOpen(e.target.value.length > 0);
            }}
            onFocus={() => setIsDropdownOpen(searchTerm.length > 0)}
            className="pl-10 pr-10 bg-white text-black"
          />
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            {isDropdownOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
        </div>

        {/* Search Results Dropdown */}
        {isDropdownOpen && (
          <div className="mt-2 bg-white rounded-lg shadow-lg border border-gray-200 max-h-80 overflow-y-auto">
            {filteredPasses.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                Inga pass hittades
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredPasses.map((pass) => (
                  <button
                    key={pass.id}
                    onClick={() => {
                      handlePassSelection(pass.id);
                      setIsDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between p-3 hover:bg-gray-50 transition-colors text-left ${
                      isPassTaken(pass.name) ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="flex-1">
                      <div className={`font-medium text-black text-sm ${
                        isPassTaken(pass.name) ? 'line-through text-gray-500' : ''
                      }`}>
                        {pass.name}
                        {isPassTaken(pass.name) && (
                          <span className="text-red-500 text-xs ml-2 no-underline">(upptaget)</span>
                        )}
                      </div>
                      {pass.description && (
                        <div className={`text-xs mt-1 ${
                          isPassTaken(pass.name) ? 'line-through text-gray-400' : 'text-gray-600'
                        }`}>
                          {pass.description}
                        </div>
                      )}
                    </div>
                    <div className="ml-3">
                      <div 
                        className={`w-5 h-5 rounded-full border-2 transition-colors ${
                          isPassTaken(pass.name) 
                            ? 'border-gray-300 bg-gray-200' 
                            : selectedPassId === pass.id 
                              ? 'bg-green-600 border-green-600' 
                              : 'border-gray-300'
                        }`}
                      >
                        {selectedPassId === pass.id && !isPassTaken(pass.name) && (
                          <div className="w-full h-full flex items-center justify-center">
                            <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                          </div>
                        )}
                        {isPassTaken(pass.name) && (
                          <div className="w-full h-full flex items-center justify-center">
                            <div className="w-2.5 h-0.5 bg-gray-500 rounded"></div>
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mapbox map showing all passes */}
      <div className="px-4 pb-4">
        <div className="bg-white rounded-lg overflow-hidden" style={{ height: '400px' }}>
          <div 
            ref={mapContainerRef}
            style={{ height: '100%', width: '100%' }}
          />
        </div>
      </div>

      {/* Two-Button Action Interface - appears when a pass is selected */}
      {selectedPass && (
        <div className="px-4 pb-4">
          <div className="bg-white rounded-lg p-4 mb-4">
            <div className="text-center mb-3">
              <h3 className="font-medium text-black text-lg">{selectedPass.name}</h3>
              {selectedPass.description && (
                <p className="text-gray-600 text-sm mt-1">{selectedPass.description}</p>
              )}
            </div>
            
            <div className="flex space-x-2">
              {/* Visa pass button */}
              <button
                onClick={handleShowOnMap}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-3 rounded-lg transition-colors flex items-center justify-center space-x-1.5 text-sm"
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                <MapPin className="w-4 h-4" />
                <span>Visa pass</span>
              </button>
              
              {/* Välj pass button - disabled if pass is taken */}
              <button
                onClick={handleMakeMyPass}
                disabled={isPassTaken(selectedPass.name)}
                className={`flex-1 font-medium py-2 px-3 rounded-lg transition-colors flex items-center justify-center space-x-1.5 text-sm ${
                  isPassTaken(selectedPass.name)
                    ? 'bg-gray-400 cursor-not-allowed text-gray-600'
                    : 'bg-green-600 hover:bg-green-700 text-white'
                }`}
                style={{ fontFamily: 'Rockwell, serif' }}
              >
                <Target className="w-4 h-4" />
                <span>
                  {isPassTaken(selectedPass.name) ? 'Pass upptaget' : 'Välj pass'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}


    </div>
  );
}