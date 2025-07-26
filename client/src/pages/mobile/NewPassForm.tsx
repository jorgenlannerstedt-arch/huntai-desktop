import { useState } from 'react';
import { ChevronLeft, Search } from 'lucide-react';
import { useLocation } from 'wouter';
import { Input } from '@/components/ui/input';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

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
    setSelectedPassId(passId);
    const selectedPass = allPasses.find(p => p.id === passId);
    if (selectedPass) {
      // Store selected pass in localStorage for persistence
      localStorage.setItem('selectedPass', JSON.stringify({
        id: selectedPass.id,
        name: selectedPass.name,
        description: selectedPass.description
      }));
      
      toast({
        title: "Pass valt",
        description: `Du har valt pass: ${selectedPass.name}`,
      });
      setLocation('/navigate-to-stand');
    }
  };

  const handleClearSelection = () => {
    // Remove selected pass from localStorage
    localStorage.removeItem('selectedPass');
    setSelectedPassId(null);
    
    toast({
      title: "Pass borttaget",
      description: "Ditt tilldelade pass har tagits bort.",
    });
    
    // Navigate back to main interface
    setLocation('/navigate-to-stand');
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
        <h1 className="text-white text-lg font-medium">Ange ett nytt pass</h1>
      </div>

      {/* Search Bar */}
      <div className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input
            type="text"
            placeholder="Sök pass..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-white text-black"
          />
        </div>
      </div>

      {/* Pass List */}
      <div className="px-4 pb-4">
        <div className="bg-white rounded-lg overflow-hidden">
          {filteredPasses.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              Inga pass hittades
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredPasses.map((pass) => (
                <button
                  key={pass.id}
                  onClick={() => handlePassSelection(pass.id)}
                  className={`w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors text-left ${
                    isPassTaken(pass.name) ? 'opacity-60' : ''
                  }`}
                  disabled={isPassTaken(pass.name)}
                >
                  <div className="flex-1">
                    <div className={`font-medium text-black ${
                      isPassTaken(pass.name) ? 'line-through text-gray-500' : ''
                    }`}>
                      {pass.name}
                      {isPassTaken(pass.name) && (
                        <span className="text-red-500 text-xs ml-2 no-underline">(upptaget)</span>
                      )}
                    </div>
                    {pass.description && (
                      <div className={`text-sm mt-1 ${
                        isPassTaken(pass.name) ? 'line-through text-gray-400' : 'text-gray-600'
                      }`}>
                        {pass.description}
                      </div>
                    )}
                  </div>
                  <div className="ml-4">
                    <div 
                      className={`w-6 h-6 rounded-full border-2 transition-colors ${
                        isPassTaken(pass.name) 
                          ? 'border-gray-300 bg-gray-200' 
                          : selectedPassId === pass.id 
                            ? 'bg-green-600 border-green-600' 
                            : 'border-gray-300'
                      }`}
                    >
                      {selectedPassId === pass.id && !isPassTaken(pass.name) && (
                        <div className="w-full h-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        </div>
                      )}
                      {isPassTaken(pass.name) && (
                        <div className="w-full h-full flex items-center justify-center">
                          <div className="w-3 h-0.5 bg-gray-500 rounded"></div>
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Clear Selection Button */}
      <div className="px-4 pb-6">
        <button
          onClick={handleClearSelection}
          className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          Ångra tilldelat pass
        </button>
      </div>
    </div>
  );
}