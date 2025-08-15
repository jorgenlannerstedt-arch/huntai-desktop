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

  // Fetch shot counts to check quota status
  const { data: shotCounts, isLoading: shotCountsLoading } = useQuery({
    queryKey: ['/api/mobile-hunt/18/shot-counts'],
    enabled: true,
    refetchInterval: 5000 // Update every 5 seconds
  });

  // Convert hunt invitation data to simplified format with quota status
  const wildlifeData = huntData?.animalQuotas ? Object.keys(huntData.animalQuotas).map((species: string) => {
    const quotaData = huntData.animalQuotas[species];
    const displaySpecies = species.charAt(0).toUpperCase() + species.slice(1);
    const quota = quotaData?.count || 1;
    // Normalize species name to lowercase for shot count lookup (API returns lowercase)
    const shotCount = shotCounts?.shotCounts?.[species.toLowerCase()] || 0;
    const quotaReached = shotCount >= quota;
    
    // Check if manually disabled by hunt leader
    const isManuallyDisabled = quotaData?.isManuallyDisabled === true;
    
    return {
      species: displaySpecies,
      quota: quota,
      shotCount: shotCount,
      isAvailable: !quotaReached && !isManuallyDisabled,
      quotaReached: quotaReached,
      isManuallyDisabled: isManuallyDisabled
    };
  }) : [];



  return (
    <div className="min-h-screen" style={{ backgroundColor: '#8a8a8a' }}>
      {/* Header with chevron left and title */}
      <div className="px-4 pt-5 pb-4">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setLocation('/navigate-to-stand?menu=open')}
            className="text-white hover:text-gray-200 transition-colors -mt-1"
          >
            <ChevronLeft className="w-7 h-7" />
          </button>
          <h1 className="text-xl font-bold text-white" style={{ fontFamily: 'Rockwell, serif' }}>
            Visa tillåtet vilt
          </h1>
        </div>
      </div>

      {/* Quota Fulfilled Warning Banner */}
      {huntData?.animalQuotas && shotCounts && Object.keys(huntData.animalQuotas).some((species: string) => {
        const quotaData = huntData.animalQuotas[species];
        const quota = quotaData?.count || 1;
        // Normalize species name to lowercase for shot count lookup (API returns lowercase)
        const shotCount = shotCounts?.shotCounts?.[species.toLowerCase()] || 0;
        return shotCount >= quota;
      }) && (
        <div className="p-4">
          <div className="bg-orange-100 border border-orange-400 text-orange-800 px-4 py-3 rounded-lg">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" />
              <div>
                <p className="font-bold">OBSERVERA: Kvot uppfylld!</p>
                <p className="text-sm">En eller flera djurarter har nått sin kvot. Kontrollera vilka som fortfarande får jagas.</p>
              </div>
            </div>
          </div>
        </div>
      )}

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
                  {huntData?.huntDate ? new Date(huntData.huntDate).toLocaleDateString('sv-SE') : ''}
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
                    {animal.isAvailable 
                      ? 'Tillgänglig för jakt' 
                      : animal.isManuallyDisabled 
                        ? 'Ej tillåten - jaktledarens beslut'
                        : 'Kvot uppfylld - ej tillgänglig längre'
                    }
                  </Badge>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Kvot</p>
                  <p className="font-bold text-lg">{animal.quota}</p>
                  {animal.quotaReached && (
                    <p className="text-xs text-red-600 mt-1">
                      {animal.shotCount}/{animal.quota} uppfylld
                    </p>
                  )}
                </div>
              </div>


            </CardContent>
          </Card>
          ))
        )}
      </div>


    </div>
  );
}