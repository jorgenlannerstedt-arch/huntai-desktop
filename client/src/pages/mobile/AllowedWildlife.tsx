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

  // Fetch hunt invitation data to get allowed animals
  const { data: huntData } = useQuery({
    queryKey: ['/api/mobile-hunt/18/my-assignments'],
    enabled: true
  });

  // Static wildlife data with Swedish hunting regulations
  const wildlifeData: WildlifeData[] = [
    {
      species: 'Älg',
      category: 'Klövvilt',
      huntingSeason: '1 sep - 31 jan',
      quota: 2,
      huntingMethod: ['Drev', 'Skylt', 'Lockjakt'],
      bagLimit: 'Max 2 djur enligt licens',
      specialRules: 'Kalvskydd gäller till 15 oktober'
    },
    {
      species: 'Rådjur',
      category: 'Klövvilt', 
      huntingSeason: '1 aug - 31 jan',
      huntingMethod: ['Skylt', 'Smygjakt', 'Drev'],
      bagLimit: 'Obegränsat enligt län'
    },
    {
      species: 'Vildsvin',
      category: 'Klövvilt',
      huntingSeason: 'Helår',
      huntingMethod: ['Drev', 'Skylt', 'Smygjakt'],
      bagLimit: 'Obegränsat - skadegörelse',
      specialRules: 'Suggskydd 1 mars - 31 aug'
    },
    {
      species: 'Hare',
      category: 'Småvilt',
      huntingSeason: '1 sep - 28 feb',
      huntingMethod: ['Drev', 'Skylt', 'Med hund'],
      bagLimit: '5 per dag'
    },
    {
      species: 'Räv',
      category: 'Rovdjur',
      huntingSeason: 'Helår',
      huntingMethod: ['Skylt', 'Med hund', 'Fälla'],
      bagLimit: 'Obegränsat',
      specialRules: 'Skyddstid för tikar med valpar'
    },
    {
      species: 'Orrtupp',
      category: 'Fågel',
      huntingSeason: '25 aug - 30 nov',
      huntingMethod: ['Skylt', 'Med hund'],
      bagLimit: '3 per dag'
    },
    {
      species: 'Tjäder',
      category: 'Fågel',
      huntingSeason: '25 aug - 30 nov', 
      huntingMethod: ['Skylt', 'Med hund'],
      bagLimit: '2 per dag'
    },
    {
      species: 'Gråtrut',
      category: 'Fågel',
      huntingSeason: '1 aug - 28 feb',
      huntingMethod: ['Skylt'],
      bagLimit: '10 per dag'
    }
  ];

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
    <div className="min-h-screen bg-gradient-to-b from-green-900 to-green-700">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-sm px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setLocation('/navigate-to-stand')}
          className="flex items-center space-x-2 text-white hover:text-gray-200 transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
          <span style={{ fontFamily: 'Rockwell, serif' }}>Tillbaka</span>
        </button>
        <h1 className="text-lg font-bold text-white" style={{ fontFamily: 'Rockwell, serif' }}>
          Tillåtet vilt
        </h1>
        <div className="w-16"></div>
      </div>

      {/* Season Status */}
      <div className="p-4">
        <Card className="bg-white/95 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <Calendar className="w-6 h-6 text-green-600" />
              <div>
                <p className="font-medium" style={{ fontFamily: 'Rockwell, serif' }}>
                  {getCurrentSeason()}
                </p>
                <p className="text-sm text-gray-600">
                  Aktuell jaktsäsong • Bergvik Skogsområde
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
        {filteredWildlife.map((animal) => (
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
        ))}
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