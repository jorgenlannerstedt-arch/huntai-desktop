import { useState, useRef, useEffect } from 'react';
import { ChevronLeft, Search, MapPin, Target, ChevronDown, ChevronUp } from 'lucide-react';
import { useLocation } from 'wouter';
import { Input } from '@/components/ui/input';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import MapboxHuntingMap from '@/components/mobile/MapboxHuntingMap';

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

export default function NewPassForm() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPassId, setSelectedPassId] = useState<number | null>(null);
  const [selectedPass, setSelectedPass] = useState<Pass | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [mapInstance, setMapInstance] = useState<any>(null);
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number} | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isDropdownInteracting, setIsDropdownInteracting] = useState(false);
  const dropdownTimeoutRef = useRef<NodeJS.Timeout | null>(null);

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
  const { data: huntingStands, isLoading: huntingStandsLoading, error: huntingStandsError } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}/hunting-stands`],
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

  // Calculate distance between two GPS coordinates (Haversine formula)
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distance in kilometers
  };

  // Get distance to a pass from user's current location
  const getDistanceToPass = (passName: string): string => {
    if (!userLocation || !Array.isArray(huntingStands)) return '';
    
    const stand = huntingStands.find((s: any) => s.name === passName);
    if (!stand) return '';
    
    const distance = calculateDistance(
      userLocation.lat, userLocation.lng,
      stand.latitude, stand.longitude
    );
    
    if (distance < 1) {
      return `${Math.round(distance * 1000)}m`;
    } else {
      return `${distance.toFixed(1)}km`;
    }
  };

  // Filter passes based on search term - show all passes if no search term
  const filteredPasses = searchTerm.trim() === '' 
    ? allPasses 
    : allPasses.filter(pass =>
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
      
      // Center map on selected pass
      if (pass) {
        centerMapOnPass(pass);
        console.log('🗺️ Centering map on selected pass:', pass.name);
      }
    }
  };

  // Center map on a specific pass using the existing MapboxHuntingMap component
  const centerMapOnPass = (pass: Pass) => {
    if (mapInstance && huntingStands && Array.isArray(huntingStands)) {
      const stand = huntingStands.find((s: any) => s.name === pass.name);
      if (stand) {
        console.log('🗺️ Centering map via centerMapOnPass for:', pass.name, 'at', stand.latitude, stand.longitude);
        mapInstance.flyTo({
          center: [stand.longitude, stand.latitude],
          zoom: 16,
          duration: 1000
        });
      } else {
        console.log('❌ Stand not found in centerMapOnPass for:', pass.name);
      }
    } else {
      console.log('❌ centerMapOnPass failed - mapInstance:', !!mapInstance, 'huntingStands valid:', Array.isArray(huntingStands));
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

  // Get user's current location
  useEffect(() => {
    const getCurrentLocation = () => {
      if ('geolocation' in navigator) {
        console.log('🌍 Getting user location for pass search...');
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            console.log('🌍 Got user location:', latitude, longitude);
            setUserLocation({ lat: latitude, lng: longitude });
            setLocationError(null);
          },
          (error) => {
            console.error('🌍 Location error:', error);
            setLocationError('Location access denied');
            // Use fallback location (Bergvik center) if GPS fails
            setUserLocation({ lat: 59.290707, lng: 18.388554 });
          },
          {
            enableHighAccuracy: true,
            timeout: 20000,
            maximumAge: 300000 // 5 minutes cache
          }
        );
      } else {
        console.warn('🌍 Geolocation not supported');
        setLocationError('GPS not supported');
        // Use fallback location
        setUserLocation({ lat: 59.290707, lng: 18.388554 });
      }
    };

    getCurrentLocation();
  }, []);

  // Debug logging to help with troubleshooting
  useEffect(() => {
    console.log('🔍 NewPassForm Debug:');
    console.log('huntingStands type:', typeof huntingStands, 'isArray:', Array.isArray(huntingStands));
    console.log('huntingStands length:', Array.isArray(huntingStands) ? huntingStands.length : 'not array');
    console.log('huntingStandsLoading:', huntingStandsLoading);
    console.log('huntingStandsError:', huntingStandsError);
    console.log('allPasses length:', allPasses.length);
    console.log('filteredPasses length:', filteredPasses.length);
    console.log('searchTerm:', searchTerm);
    console.log('First 3 allPasses:', allPasses.slice(0, 3));
    console.log('First 3 filteredPasses:', filteredPasses.slice(0, 3));
    console.log('mapInstance:', !!mapInstance);
    console.log('userLocation:', userLocation);
    
    if (Array.isArray(huntingStands) && huntingStands.length > 0) {
      console.log('✅ NewPassForm: huntingStands loaded successfully with', huntingStands.length, 'stands');
      console.log('First hunting stand:', huntingStands[0]);
      const allAssignedPassesData = huntingStands.map((stand: any) => ({
        standName: stand.name,
        description: stand.description || '',
        lat: stand.latitude,
        lng: stand.longitude
      }));
      console.log('Mapped allAssignedPasses first 3:', allAssignedPassesData.slice(0, 3));
    } else {
      console.log('❌ NewPassForm: huntingStands is not valid array:', huntingStands);
    }
  }, [huntingStands, huntingStandsLoading, huntingStandsError, allPasses, filteredPasses, searchTerm, mapInstance, userLocation]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.search-dropdown-container')) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isDropdownOpen]);



  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#8a8a8a' }}>
      {/* Header with chevron left and title */}
      <div className="px-4 pt-6 pb-2 flex items-center flex-shrink-0">
        <button
          onClick={() => setLocation('/navigate-to-stand?menu=open')}
          className="text-white hover:text-gray-200 transition-colors mr-3"
        >
          <ChevronLeft className="w-7 h-7" />
        </button>
        <h1 className="text-white text-lg font-medium">Sök pass</h1>
      </div>

      {/* Search Bar with Dropdown - moved closer to title */}
      <div className="px-4 pb-4 flex-shrink-0">
        <div className="relative search-dropdown-container">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 z-10" />
          <Input
            type="text"
            placeholder="Sök pass..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsDropdownOpen(true); // Always show dropdown when typing
            }}
            onFocus={() => setIsDropdownOpen(true)} // Always show dropdown when focused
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
                    onMouseDown={() => {
                      console.log('🔥 BUTTON MOUSE DOWN:', pass.name);
                      setIsDropdownInteracting(true);
                      
                      // Safety timeout to restore map if click doesn't complete
                      if (dropdownTimeoutRef.current) {
                        clearTimeout(dropdownTimeoutRef.current);
                      }
                      dropdownTimeoutRef.current = setTimeout(() => {
                        console.log('⏰ DROPDOWN TIMEOUT: Restoring map after failed click');
                        setIsDropdownInteracting(false);
                      }, 2000);
                    }}
                    onTouchStart={() => {
                      console.log('🔥 BUTTON TOUCH START:', pass.name);
                      setIsDropdownInteracting(true);
                      
                      // Safety timeout to restore map if click doesn't complete  
                      if (dropdownTimeoutRef.current) {
                        clearTimeout(dropdownTimeoutRef.current);
                      }
                      dropdownTimeoutRef.current = setTimeout(() => {
                        console.log('⏰ DROPDOWN TIMEOUT: Restoring map after failed touch');
                        setIsDropdownInteracting(false);
                      }, 2000);
                    }}
                    onClick={(e) => {
                      console.log('🎯 DROPDOWN CLICK - Pass selected:', pass.name, 'ID:', pass.id);
                      console.log('🎯 DROPDOWN CLICK - Event:', e.type, 'Target:', e.target);
                      console.log('🎯 DROPDOWN CLICK - mapInstance available:', !!mapInstance);
                      console.log('🎯 DROPDOWN CLICK - huntingStands type:', typeof huntingStands, 'is array:', Array.isArray(huntingStands), 'length:', Array.isArray(huntingStands) ? huntingStands.length : 'not array');
                      
                      e.preventDefault();
                      e.stopPropagation();
                      
                      handlePassSelection(pass.id);
                      setIsDropdownOpen(false);
                      
                      // Clear timeout and reset interaction flag
                      if (dropdownTimeoutRef.current) {
                        clearTimeout(dropdownTimeoutRef.current);
                        dropdownTimeoutRef.current = null;
                      }
                      setIsDropdownInteracting(false);
                      
                      // Also center map on selected pass from dropdown
                      if (mapInstance && huntingStands && Array.isArray(huntingStands)) {
                        const huntingStand = huntingStands.find((s: any) => s.name === pass.name);
                        if (huntingStand) {
                          console.log('🗺️ DROPDOWN: Centering map on:', pass.name, 'at', huntingStand.latitude, huntingStand.longitude);
                          mapInstance.flyTo({
                            center: [huntingStand.longitude, huntingStand.latitude],
                            zoom: 16,
                            duration: 1000
                          });
                        } else {
                          console.log('❌ DROPDOWN: Could not find hunting stand for:', pass.name);
                        }
                      } else {
                        console.log('❌ DROPDOWN: Map centering failed - mapInstance:', !!mapInstance, 'huntingStands valid:', Array.isArray(huntingStands));
                      }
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
                        {userLocation && getDistanceToPass(pass.name) && (
                          <span className="text-blue-600 text-xs ml-2 font-normal">
                            {getDistanceToPass(pass.name)}
                          </span>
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

      {/* Map showing all passes - takes remaining space */}
      <div className="flex-1 px-4 pb-8">
        <div className="bg-white rounded-lg overflow-hidden h-full">
          {!isDropdownInteracting && (
            <MapboxHuntingMap 
              className="w-full h-full"
              onMapReady={setMapInstance}
              onPassClick={(passId: number, passName: string) => {
                console.log('🎯 Pass clicked on map:', passName, 'ID:', passId);
                handlePassSelection(passId);
                
                // Also center map on selected pass
                const pass = filteredPasses.find(p => p.id === passId);
                if (pass) {
                  centerMapOnPass(pass);
                }
              }}
              showLabels={true}
              mapStyle="outdoors"
              userLocation={userLocation} // Show user's current GPS position
              isNavigatingToPass={false}
              showCompassElements={false} // Hide compass elements for cleaner view
              allHuntingStands={Array.isArray(huntingStands) ? huntingStands : []}
              allAssignedPasses={huntingStands && Array.isArray(huntingStands) ? huntingStands.map((stand: any) => ({
                standName: stand.name,
                description: stand.description || '',
                lat: stand.latitude,
                lng: stand.longitude,
                isSelected: false // Don't trigger re-renders during dropdown interactions
              })) : []} // Convert all hunting stands to assigned passes format to force visibility
              hundforareData={[]} // No hundförare needed for selection view
              hideAllPasses={false}
              passName="" // No specific current pass - show all equally
              selectedPassName="" // Don't highlight during dropdown to prevent re-renders
            />
          )}
          {isDropdownInteracting && (
            <div className="w-full h-full bg-gray-100 flex items-center justify-center">
              <div className="text-gray-500">Selecting pass...</div>
            </div>
          )}
        </div>
      </div>

      {/* Two-Button Action Interface - appears when a pass is selected */}
      {selectedPass && (
        <div className="px-4 pb-4 flex-shrink-0">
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