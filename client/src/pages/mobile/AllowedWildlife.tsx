import { useState, useEffect } from 'react';
import { ChevronLeft, Calendar, AlertTriangle } from 'lucide-react';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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



  // Fetch hunt invitation data to get allowed animals
  const { data: huntData, isLoading: huntDataLoading } = useQuery({
    queryKey: ['/api/mobile-hunt/18/allowed-wildlife'],
    enabled: true
  });

  // Convert hunt invitation data to simplified format
  const wildlifeData = huntData?.allowedAnimals?.map((species: string) => {
    const quota = huntData.animalQuotas?.[species];
    // Capitalize species name for display
    const displaySpecies = species.charAt(0).toUpperCase() + species.slice(1);
    return {
      species: displaySpecies,
      quota: quota?.count || undefined,
      // Status will be determined by hunt leader in future implementation
      isAvailable: true // Default to available for now
    };
  }) || [];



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



      {/* Wildlife List */}
      <div className="p-4 space-y-3">
        {huntDataLoading ? (
          <div className="text-center py-8">
            <p className="text-white text-lg" style={{ fontFamily: 'Rockwell, serif' }}>
              Laddar tillåtna djur...
            </p>
          </div>
        ) : wildlifeData.length === 0 ? (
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
          wildlifeData.map((animal) => (
          <Card key={animal.species} className="bg-white/95 backdrop-blur-sm">
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-lg font-bold" style={{ fontFamily: 'Rockwell, serif' }}>
                    {animal.species}
                  </h3>
                  <Badge 
                    variant="secondary" 
                    className={animal.isAvailable ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}
                  >
                    {animal.isAvailable ? 'Tillgänglig' : 'Ej tillgänglig längre'}
                  </Badge>
                </div>
                {animal.quota && (
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Kvot</p>
                    <p className="font-bold text-lg">{animal.quota}</p>
                  </div>
                )}
              </div>

              {animal.quota && (
                <div className="text-sm">
                  <span className="font-medium">Dagkvot:</span>
                  <span className="ml-2">Max {animal.quota} djur enligt licens</span>
                </div>
              )}
            </CardContent>
          </Card>
          ))
        )}
      </div>


    </div>
  );
}