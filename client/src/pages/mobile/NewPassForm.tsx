import { useState, useRef, useEffect } from 'react';
import { ChevronLeft, Search, MapPin, Target, ChevronDown, ChevronUp } from 'lucide-react';
import { useLocation } from 'wouter';
import { Input } from '@/components/ui/input';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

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

// Fix leaflet default icon paths
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Create custom icons for passes
const availablePassIcon = L.divIcon({
  className: 'custom-pass-marker',
  html: '<div style="background: #16a34a; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3);"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

const takenPassIcon = L.divIcon({
  className: 'custom-pass-marker',
  html: '<div style="background: #dc2626; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.3);"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8]
});

const selectedPassIcon = L.divIcon({
  className: 'custom-pass-marker',
  html: '<div style="background: #2563eb; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.4);"></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 11]
});

export default function NewPassForm() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPassId, setSelectedPassId] = useState<number | null>(null);
  const [selectedPass, setSelectedPass] = useState<Pass | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const mapRef = useRef<L.Map | null>(null);

  // Fetch all hunting stands from the system
  const { data: huntingStands } = useQuery({
    queryKey: ['/api/mobile-hunt/18/hunting-stands'],
    enabled: true
  });

  // Fetch hunt participants to check assigned passes
  const { data: participants } = useQuery({
    queryKey: ['/api/mobile-hunt/18/participants'],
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

  // Center map on a specific pass
  const centerMapOnPass = (pass: Pass) => {
    if (mapRef.current && huntingStands && Array.isArray(huntingStands)) {
      const stand = huntingStands.find((s: any) => s.name === pass.name);
      if (stand) {
        mapRef.current.setView([stand.latitude, stand.longitude], 16);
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

      {/* Map showing all passes */}
      <div className="px-4 pb-4">
        <div className="bg-white rounded-lg overflow-hidden" style={{ height: '400px' }}>
          {huntingStands && Array.isArray(huntingStands) && huntingStands.length > 0 ? (
            <MapContainer
              center={[60.7282, 17.1511]} // Bergvik area center
              zoom={12}
              style={{ height: '100%', width: '100%' }}
              ref={mapRef}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              {huntingStands.map((stand: any) => {
                const isTaken = isPassTaken(stand.name);
                const isSelected = selectedPassId === stand.id;
                
                let icon = availablePassIcon;
                if (isSelected) {
                  icon = selectedPassIcon;
                } else if (isTaken) {
                  icon = takenPassIcon;
                }
                
                return (
                  <Marker
                    key={stand.id}
                    position={[stand.latitude, stand.longitude]}
                    icon={icon}
                    eventHandlers={{
                      click: () => {
                        handlePassSelection(stand.id);
                        centerMapOnPass({ id: stand.id, name: stand.name, description: stand.description });
                      }
                    }}
                  >
                    <Popup>
                      <div className="text-center">
                        <h4 className="font-medium text-black">{stand.name}</h4>
                        {stand.description && (
                          <p className="text-gray-600 text-sm mt-1">{stand.description}</p>
                        )}
                        {isTaken && (
                          <p className="text-red-600 text-xs mt-1 font-medium">(Upptaget)</p>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500">
              Laddar karta...
            </div>
          )}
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