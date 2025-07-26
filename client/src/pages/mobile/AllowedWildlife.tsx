import { useState, useEffect } from 'react';
import { ChevronLeft, Search, Calendar, MapPin, AlertTriangle } from 'lucide-react';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface WildlifeData {
  species: string;
  category: 'Klövvilt' | 'Småvilt' | 'Rovdjur' | 'Fågel';
  huntingSeason: string;
  quota?: number;
  specialRules?: string;
  huntingMethod: string[];
  bagLimit?: string;
}

export default function AllowedWildlife() {
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState('');

  // Species category mapping for proper categorization
  const getSpeciesCategory = (species: string): 'Klövvilt' | 'Småvilt' | 'Rovdjur' | 'Fågel' => {
    const categories = {
      'Klövvilt': ['Älg', 'Rådjur', 'Vildsvin', 'Dovhjort', 'Kronhjort', 'Rendjur'],
      'Småvilt': ['Hare', 'Kanin', 'Ekorre', 'Bäver', 'Grävling', 'Mård'],
      'Rovdjur': ['Räv', 'Varg', 'Björn', 'Lo', 'Järv', 'Katt'],
      'Fågel': ['Orrtupp', 'Tjäder', 'Ripa', 'Gråtrut', 'Kråka', 'Skata', 'Duva', 'Fasantupp', 'Rapphöna']
    };
    
    for (const [category, speciesList] of Object.entries(categories)) {
      if (speciesList.includes(species)) {
        return category as 'Klövvilt' | 'Småvilt' | 'Rovdjur' | 'Fågel';
      }
    }
    return 'Småvilt'; // Default fallback
  };

  // Get hunting season info for species
  const getHuntingSeason = (species: string): string => {
    const seasons: Record<string, string> = {
      'Älg': '1 sep - 31 jan',
      'Rådjur': '1 aug - 31 jan', 
      'Vildsvin': 'Helår',
      'Hare': '1 sep - 28 feb',
      'Räv': 'Helår',
      'Orrtupp': '25 aug - 30 nov',
      'Tjäder': '25 aug - 30 nov',
      'Gråtrut': '1 aug - 28 feb'
    };
    return seasons[species] || 'Kontrollera lokala bestämmelser';
  };

  // Get hunting methods for species
  const getHuntingMethods = (species: string): string[] => {
    const methods: Record<string, string[]> = {
      'Älg': ['Drev', 'Skylt', 'Lockjakt'],
      'Rådjur': ['Skylt', 'Smygjakt', 'Drev'],
      'Vildsvin': ['Drev', 'Skylt', 'Smygjakt'],
      'Hare': ['Drev', 'Skylt', 'Med hund'],
      'Räv': ['Skylt', 'Med hund', 'Fälla'],
      'Orrtupp': ['Skylt', 'Med hund'],
      'Tjäder': ['Skylt', 'Med hund'],
      'Gråtrut': ['Skylt']
    };
    return methods[species] || ['Skylt'];
  };

  // Fetch hunt invitation data to get allowed animals
  const { data: huntData, isLoading: huntDataLoading } = useQuery({
    queryKey: ['/api/mobile-hunt/18/allowed-wildlife'],
    enabled: true
  });

  // Convert hunt invitation data to wildlife data format
  const wildlifeData: WildlifeData[] = huntData?.allowedAnimals?.map((species: string) => {
    const quota = huntData.animalQuotas?.[species];
    return {
      species,
      category: getSpeciesCategory(species),
      huntingSeason: getHuntingSeason(species),
      quota: quota?.count || undefined,
      huntingMethod: getHuntingMethods(species),
      bagLimit: quota?.details || 'Enligt jaktinbjudan',
      specialRules: quota?.details?.includes('skydd') ? quota.details : undefined
    };
  }) || [];

  const filteredWildlife = wildlifeData.filter(animal =>
    animal.species.toLowerCase().includes(searchTerm.toLowerCase()) ||
    animal.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Klövvilt': return 'bg-green-100 text-green-800';
      case 'Småvilt': return 'bg-blue-100 text-blue-800';
      case 'Rovdjur': return 'bg-red-100 text-red-800';
      case 'Fågel': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCurrentSeason = () => {
    const now = new Date();
    const month = now.getMonth() + 1; // JavaScript months are 0-indexed
    
    if (month >= 9 || month <= 1) return 'Älgjakt pågår';
    if (month >= 8) return 'Småviltssäsong';
    if (month >= 3 && month <= 7) return 'Sommarsäsong';
    return 'Vintersäsong';
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#8a8a8a' }}>
      {/* Header with chevron left and title */}
      <div className="px-4 pt-5 pb-4">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setLocation('/navigate-to-stand?menu=open')}
            className="text-white hover:text-gray-200 transition-colors"
          >
            <ChevronLeft className="w-7 h-7" />
          </button>
          <h1 className="text-xl font-bold text-white" style={{ fontFamily: 'Rockwell, serif' }}>
            Visa tillåtet vilt
          </h1>
        </div>
      </div>

      {/* Season Status */}
      <div className="p-4">
        <Card className="bg-white/95 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <Calendar className="w-6 h-6 text-green-600" />
              <div>
                <p className="font-medium" style={{ fontFamily: 'Rockwell, serif' }}>
                  {huntData?.huntTitle || 'Jakttillfälle'}
                </p>
                <p className="text-sm text-gray-600">
                  {huntData?.propertyName || 'Bergvik Skogsområde'} • {huntData?.huntDate ? new Date(huntData.huntDate).toLocaleDateString('sv-SE') : 'Datum ej fastställt'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="px-4 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <Input
            placeholder="Sök efter viltart..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-white/95 backdrop-blur-sm"
          />
        </div>
      </div>

      {/* Wildlife List */}
      <div className="p-4 space-y-3">
        {huntDataLoading ? (
          <div className="text-center py-8">
            <p className="text-white text-lg" style={{ fontFamily: 'Rockwell, serif' }}>
              Laddar tillåtna djur...
            </p>
          </div>
        ) : filteredWildlife.length === 0 ? (
          <div className="text-center py-8">
            <AlertTriangle className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
            <p className="text-white text-lg" style={{ fontFamily: 'Rockwell, serif' }}>
              Inga djur tillåtna
            </p>
            <p className="text-gray-300 text-sm">
              Kontakta jaktledaren för mer information
            </p>
          </div>
        ) : (
          filteredWildlife.map((animal) => (
          <Card key={animal.species} className="bg-white/95 backdrop-blur-sm">
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-lg font-bold" style={{ fontFamily: 'Rockwell, serif' }}>
                    {animal.species}
                  </h3>
                  <Badge variant="secondary" className={getCategoryColor(animal.category)}>
                    {animal.category}
                  </Badge>
                </div>
                {animal.quota && (
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Kvot</p>
                    <p className="font-bold text-lg">{animal.quota}</p>
                  </div>
                )}
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <span className="font-medium">Jakttid:</span>
                  <span>{animal.huntingSeason}</span>
                </div>

                <div className="flex items-start space-x-2">
                  <MapPin className="w-4 h-4 text-gray-500 mt-0.5" />
                  <div>
                    <span className="font-medium">Jaktmetoder:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {animal.huntingMethod.map((method) => (
                        <Badge key={method} variant="outline" className="text-xs">
                          {method}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                {animal.bagLimit && (
                  <div className="flex items-center space-x-2">
                    <span className="font-medium">Dagkvot:</span>
                    <span>{animal.bagLimit}</span>
                  </div>
                )}

                {animal.specialRules && (
                  <div className="flex items-start space-x-2 bg-yellow-50 p-2 rounded border-l-4 border-yellow-400">
                    <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5" />
                    <div>
                      <span className="font-medium text-yellow-800">Observera:</span>
                      <p className="text-yellow-700 text-xs mt-1">{animal.specialRules}</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          ))
        )}
      </div>

      {/* Footer Info */}
      <div className="p-4 pb-8">
        <Card className="bg-white/90 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="space-y-2 text-sm text-gray-700">
              <p className="font-medium flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-blue-600" />
                <span>Viktigt att komma ihåg:</span>
              </p>
              <ul className="space-y-1 ml-6 text-xs">
                <li>• Kontrollera alltid aktuella jakttider och bestämmelser</li>
                <li>• Licens och tillstånd kan krävas för vissa viltarter</li>
                <li>• Följ lokala föreskrifter och markägarens regler</li>
                <li>• Rapportera skjutet vilt enligt gällande rutiner</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}