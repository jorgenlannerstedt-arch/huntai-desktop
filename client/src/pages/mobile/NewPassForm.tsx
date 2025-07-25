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

  // Convert hunting stands to pass format and sort alphabetically
  const allPasses: Pass[] = Array.isArray(huntingStands) ? huntingStands
    .map((stand: any) => ({
      id: stand.id,
      name: stand.name,
      description: stand.description
    }))
    .sort((a: Pass, b: Pass) => a.name.localeCompare(b.name, 'sv')) : [];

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

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#8a8a8a' }}>
      {/* Header with chevron left and title */}
      <div className="px-4 pt-5 pb-4 flex items-center">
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
                  className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="flex-1">
                    <div className="font-medium text-black">{pass.name}</div>
                    {pass.description && (
                      <div className="text-sm text-gray-600 mt-1">{pass.description}</div>
                    )}
                  </div>
                  <div className="ml-4">
                    <div 
                      className={`w-6 h-6 rounded-full border-2 transition-colors ${
                        selectedPassId === pass.id 
                          ? 'bg-green-600 border-green-600' 
                          : 'border-gray-300'
                      }`}
                    >
                      {selectedPassId === pass.id && (
                        <div className="w-full h-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full"></div>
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
    </div>
  );
}