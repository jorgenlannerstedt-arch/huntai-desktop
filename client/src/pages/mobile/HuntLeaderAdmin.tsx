import { ChevronLeft, Users, Settings, Bell, MapPin, Zap, ChevronDown, ChevronUp } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';

export default function HuntLeaderAdmin() {
  const [huntStatus, setHuntStatus] = useState<'waiting' | 'active' | 'paused' | 'ended'>('waiting');
  const [wildlifeStatus, setWildlifeStatus] = useState<{[key: string]: boolean}>({});
  const [showHunterDetails, setShowHunterDetails] = useState(false);
  
  // Mock data for hunter readiness status - in production this would come from API
  const huntersReady = 3; // Number of hunters who have reported ready at their pass
  const totalHunters = 5; // Total number of hunters in the hunt
  const allHuntersReady = huntersReady === totalHunters;
  
  // Mock hunter data with status
  const hunterData = [
    { name: 'Magnus Svensson', pass: 'S2', distance: 0, isReady: true },
    { name: 'Lars Andersson', pass: 'S12', distance: 0, isReady: true },
    { name: 'Erik Johansson', pass: 'T5', distance: 0, isReady: true },
    { name: 'Anna Lindström', pass: 'S8', distance: 250, isReady: false },
    { name: 'Per Nilsson', pass: 'S15', distance: 180, isReady: false }
  ];

  // Fetch allowed wildlife data
  const { data: allowedWildlife, isLoading } = useQuery({
    queryKey: ['/api/mobile-hunt/18/allowed-wildlife'],
    staleTime: 30000,
  });

  // Initialize wildlife status from fetched data
  useEffect(() => {
    const animalQuotas = (allowedWildlife as any)?.animalQuotas;
    if (animalQuotas) {
      const initialStatus: {[key: string]: boolean} = {};
      Object.keys(animalQuotas).forEach((species: string) => {
        // Capitalize species name for consistency
        const displaySpecies = species.charAt(0).toUpperCase() + species.slice(1);
        initialStatus[displaySpecies] = true; // Default to available
      });
      setWildlifeStatus(initialStatus);
    }
  }, [allowedWildlife]);

  const handleHuntStatusChange = (newStatus: 'waiting' | 'active' | 'paused' | 'ended') => {
    setHuntStatus(newStatus);
    // Here we would send API request to update hunt status for all participants
    console.log(`Hunt status changed to: ${newStatus}`);
  };

  const handleBackClick = () => {
    // Navigate back to fold-up menu
    window.location.href = '/navigate-to-stand?menu=open';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'waiting': return 'bg-yellow-500';
      case 'active': return 'bg-green-500';
      case 'paused': return 'bg-orange-500';
      case 'ended': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'waiting': return 'Inväntar start';
      case 'active': return 'Aktiv jakt';
      case 'paused': return 'Pausad';
      case 'ended': return 'Avslutad';
      default: return 'Okänd status';
    }
  };

  return (
    <div 
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: '#8a8a8a' }}
    >
      {/* Header */}
      <div className="flex items-center p-4 space-x-4">
        <button 
          onClick={handleBackClick}
          className="p-2 hover:bg-gray-600 rounded-lg transition-colors"
        >
          <ChevronLeft className="w-6 h-6 text-white" />
        </button>
        
        <h1 
          className="text-lg font-medium text-white"
          style={{ fontFamily: 'Rockwell, serif' }}
        >
          Jaktledare admin
        </h1>
      </div>

      {/* Content */}
      <div className="flex-1 px-4 pb-8 space-y-6">
        
        {/* Hunt Status Control */}
        <div className="bg-white bg-opacity-90 rounded-lg p-4">
          <h2 
            className="text-lg font-semibold text-gray-800 mb-4 flex items-center"
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            <Settings className="w-5 h-5 mr-2" />
            Jaktstatus
          </h2>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
              <span className="text-sm font-medium text-gray-700">Nuvarande status:</span>
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${getStatusColor(huntStatus)}`} />
                <span className="text-sm font-medium text-gray-800">
                  {getStatusText(huntStatus)}
                </span>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleHuntStatusChange('waiting')}
                className={`p-3 rounded-lg text-sm font-medium transition-colors ${
                  huntStatus === 'waiting' 
                    ? 'bg-yellow-500 text-white' 
                    : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                }`}
              >
                Inväntar start
              </button>
              
              <button
                onClick={() => handleHuntStatusChange('active')}
                className={`p-3 rounded-lg text-sm font-medium transition-colors ${
                  huntStatus === 'active' 
                    ? 'bg-green-500 text-white' 
                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                }`}
              >
                Starta jakt
              </button>
              
              <button
                onClick={() => handleHuntStatusChange('paused')}
                className={`p-3 rounded-lg text-sm font-medium transition-colors ${
                  huntStatus === 'paused' 
                    ? 'bg-orange-500 text-white' 
                    : 'bg-orange-100 text-orange-700 hover:bg-orange-200'
                }`}
              >
                Pausa jakt
              </button>
              
              <button
                onClick={() => handleHuntStatusChange('ended')}
                className={`p-3 rounded-lg text-sm font-medium transition-colors ${
                  huntStatus === 'ended' 
                    ? 'bg-red-500 text-white' 
                    : 'bg-red-100 text-red-700 hover:bg-red-200'
                }`}
              >
                Avsluta jakt
              </button>
            </div>
          </div>
        </div>

        {/* Participant Management */}
        <div className="bg-white bg-opacity-90 rounded-lg p-4">
          <h2 
            className="text-lg font-semibold text-gray-800 mb-4 flex items-center"
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            <Users className="w-5 h-5 mr-2" />
            Deltagarhantering
          </h2>
          
          {/* Hunter Readiness Status - Top Priority */}
          <div className="mb-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center space-x-3 flex-1">
                <div className={`w-3 h-3 rounded-full flex-shrink-0 ${
                  allHuntersReady ? 'bg-green-500' : 'bg-red-500'
                }`} />
                <span className="text-sm font-medium text-gray-800">
                  Jägare på plats vid pass och redo:
                </span>
                <span className="text-xl font-bold text-gray-800 ml-2">
                  {huntersReady}/{totalHunters}
                </span>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ml-3 ${
                  allHuntersReady 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-red-100 text-red-700'
                }`}>
                  {allHuntersReady ? 'Alla redo' : 'Väntar'}
                </span>
              </div>
              <button
                onClick={() => setShowHunterDetails(!showHunterDetails)}
                className="ml-3 flex items-center text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                Visa status
                {showHunterDetails ? (
                  <ChevronUp className="w-4 h-4 ml-1" />
                ) : (
                  <ChevronDown className="w-4 h-4 ml-1" />
                )}
              </button>
            </div>
            
            {/* Collapsible Hunter Details */}
            {showHunterDetails && (
              <div className="mt-4 pt-3 border-t border-gray-200">
                <div className="space-y-2">
                  {hunterData.map((hunter, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-white rounded border">
                      <div className="flex items-center space-x-3">
                        <div className={`w-3 h-3 rounded-full ${
                          hunter.isReady ? 'bg-green-500' : 'bg-red-500'
                        }`} />
                        <span className="text-sm font-medium text-gray-800">
                          {hunter.name}
                        </span>
                        <span className="text-sm text-gray-600 bg-gray-100 px-2 py-1 rounded">
                          {hunter.pass}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600">
                        {hunter.distance === 0 ? (
                          <span className="text-green-600 font-medium">På plats</span>
                        ) : (
                          <span>{hunter.distance}m</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <div className="space-y-3">
            <button 
              className="w-full p-3 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors text-left flex items-center justify-between"
            >
              <span className="text-sm font-medium">Visa alla deltagare</span>
              <Users className="w-4 h-4" />
            </button>
            
            <button 
              className="w-full p-3 bg-green-100 hover:bg-green-200 text-green-700 rounded-lg transition-colors text-left flex items-center justify-between"
            >
              <span className="text-sm font-medium">Hantera passfördelning</span>
              <MapPin className="w-4 h-4" />
            </button>
            
            <button 
              className="w-full p-3 bg-purple-100 hover:bg-purple-200 text-purple-700 rounded-lg transition-colors text-left flex items-center justify-between"
            >
              <span className="text-sm font-medium">Skicka meddelande till alla</span>
              <Bell className="w-4 h-4" />
            </button>
          </div>
        </div>



        {/* Wildlife Status Control */}
        <div className="bg-white bg-opacity-90 rounded-lg p-4">
          <h2 
            className="text-lg font-semibold text-gray-800 mb-4 flex items-center"
            style={{ fontFamily: 'Rockwell, serif' }}
          >
            <Zap className="w-5 h-5 mr-2" />
            Tillåtet vilt
          </h2>
          
          {isLoading ? (
            <div className="flex items-center justify-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-gray-600 mb-3">
                Kontrollera vilka djur som fortfarande får jagas under denna jakt
              </p>
              
              {(allowedWildlife as any)?.animalQuotas && Object.keys((allowedWildlife as any).animalQuotas).map((species: string) => {
                const quotaData = (allowedWildlife as any).animalQuotas[species];
                const displaySpecies = species.charAt(0).toUpperCase() + species.slice(1);
                const isAvailable = wildlifeStatus[displaySpecies] !== false;
                
                return (
                  <div key={species} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-gray-800">{displaySpecies}</span>
                        <span className="text-sm text-gray-600">Kvot: {quotaData?.count || 1}</span>
                      </div>
                      <div className="flex items-center mt-1">
                        <div className={`w-2 h-2 rounded-full mr-2 ${
                          isAvailable ? 'bg-green-500' : 'bg-red-500'
                        }`} />
                        <span className="text-xs text-gray-500">
                          {isAvailable ? 'Tillgänglig' : 'Ej tillgänglig längre'}
                        </span>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => setWildlifeStatus(prev => ({
                        ...prev,
                        [displaySpecies]: !prev[displaySpecies]
                      }))}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ml-4 ${
                        isAvailable ? 'bg-green-500' : 'bg-red-500'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          isAvailable ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                );
              }) || (
                <div className="text-center py-4 text-gray-500">
                  <p className="text-sm">Inga tillåtna djur hittades</p>
                </div>
              )}
              

            </div>
          )}
        </div>


      </div>
    </div>
  );
}