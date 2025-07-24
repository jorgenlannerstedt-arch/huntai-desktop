import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Eye, Battery, Signal, AlertTriangle, Target, Volume2 } from 'lucide-react';
import DogTrackingOverlay from '@/components/mobile/DogTrackingOverlay';
import DogIcon from '@assets/Figma/dogResurs 3.svg';

export default function DemoActiveHunt() {
  const [userLocation, setUserLocation] = useState<{lat: number; lng: number}>({
    lat: 59.290707, 
    lng: 18.388554
  });
  const [showDogTracking, setShowDogTracking] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update time every second for realistic demo
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-100 to-green-200 relative">
      
      {/* Header */}
      <div className="bg-green-800 text-white p-4">
        <h1 className="text-xl font-bold">🏹 Aktiv Jakt - Demo</h1>
        <p className="text-green-200">Morgonjakten vid Bergvik • Pass S1</p>
      </div>

      {/* Mock Mobile Hunt Interface */}
      <div className="relative h-[400px] bg-green-300 m-4 rounded-lg overflow-hidden">
        
        {/* Simulated Map */}
        <div className="absolute inset-0 bg-green-400 flex items-center justify-center">
          <div className="text-green-700 text-center">
            <MapPin className="h-12 w-12 mx-auto mb-2" />
            <p className="font-semibold">GPS Karta</p>
            <p className="text-sm">Bergvik Jaktområde</p>
          </div>
        </div>

        {/* User Position Marker */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div className="w-4 h-4 bg-blue-500 border-2 border-white rounded-full shadow-lg"></div>
          <div className="text-xs text-center mt-1 bg-white px-2 py-1 rounded shadow">
            Magnus
          </div>
        </div>

        {/* Dog Markers */}
        <div className="absolute top-1/3 left-1/3">
          <img src={DogIcon} alt="Bella" className="w-6 h-6" />
          <div className="text-xs text-center mt-1 text-orange-700">Bella</div>
        </div>
        
        <div className="absolute top-2/3 left-2/3">
          <img src={DogIcon} alt="Rex" className="w-6 h-6" />
          <div className="text-xs text-center mt-1 text-purple-700">Rex</div>
        </div>

        <div className="absolute bottom-1/3 right-1/3">
          <img src={DogIcon} alt="Thor" className="w-6 h-6" />
          <div className="text-xs text-center mt-1 text-red-700">Thor</div>
        </div>

        {/* Dog Tracking Button - positioned like in real app */}
        {!showDogTracking && (
          <div className="absolute bottom-4 right-4">
            <Button 
              onClick={() => setShowDogTracking(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
              size="sm"
            >
              <Eye className="h-4 w-4 mr-1" />
              Hundar (3)
            </Button>
          </div>
        )}
      </div>

      {/* Current Hunt Status */}
      <div className="mx-4 mb-4 space-y-3">
        
        <Card className="border-green-300 bg-green-50">
          <CardHeader className="pb-3">
            <CardTitle className="text-green-800 flex items-center gap-2">
              <Target className="h-5 w-5" />
              Jaktstatus
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-green-600">Jägare:</span>
                <div className="font-semibold">Magnus Svensson</div>
              </div>
              <div>
                <span className="text-green-600">Pass:</span>
                <div className="font-semibold">S1 (Såt 1 av 2)</div>
              </div>
              <div>
                <span className="text-green-600">Tid:</span>
                <div className="font-semibold">{currentTime.toLocaleTimeString('sv-SE')}</div>
              </div>
              <div>
                <span className="text-green-600">Status:</span>
                <Badge className="bg-green-600 text-white ml-1">Aktiv jakt</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-300 bg-blue-50">
          <CardHeader className="pb-3">
            <CardTitle className="text-blue-800 flex items-center gap-2">
              <img src={DogIcon} alt="Hund" className="h-5 w-5" />
              Hundspårningssystem
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span>Aktiva hundar:</span>
                <Badge variant="outline">3 hundar</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span>GPS-precision:</span>
                <div className="flex items-center gap-1 text-green-600">
                  <Signal className="h-3 w-3" />
                  <span>Hög</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span>Säkerhetslarm:</span>
                <div className="flex items-center gap-1 text-red-600">
                  <AlertTriangle className="h-3 w-3" />
                  <span>1 aktiv</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span>AI-viltstöt:</span>
                <div className="flex items-center gap-1 text-orange-600">
                  <Target className="h-3 w-3" />
                  <span>89% säkerhet</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Demo Instructions */}
      <div className="mx-4 mb-6">
        <Card className="border-orange-300 bg-orange-50">
          <CardHeader className="pb-3">
            <CardTitle className="text-orange-800 flex items-center gap-2">
              <img src={DogIcon} alt="Hund" className="h-5 w-5" />
              Demo av Avancerat Hundspårningssystem
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm text-orange-700">
              <strong>Tryck på "Hundar (3)" knappen</strong> för att se:
            </div>
            <ul className="text-sm text-orange-700 space-y-1 ml-4">
              <li>• ✅ Universell hundsynlighet (alla jägare ser alla hundar)</li>
              <li>• 🚨 Säkerhetslarm när hundar {'<'}50m från skyttar</li>
              <li>• 🎯 AI-viltstötsdetektering med confidence scoring</li>
              <li>• 📡 Realtids GPS-spårning</li>
              <li>• 🔋 Batteristatus för GPS-halsband</li>
              <li>• 🗣️ Signal-/lokaliseringsfunktioner</li>
              <li>• 🔚 Jaktslut med "patron ur" bekräftelse</li>
            </ul>
            <div className="bg-orange-100 p-3 rounded text-sm text-orange-800">
              <strong>Stödda GPS-märken:</strong> Garmin Alpha, Tractive GPS, MiniFinder Rex, Tracker Artemis, EasyHunt eTrack Pro
            </div>
            
            <div className="bg-red-100 p-3 rounded text-sm text-red-800 border border-red-200">
              <strong>Testa jaktslut:</strong> Gå till <code>/mobile</code> och tryck på röda "[DEV] End Hunt" knappen för att se jaktslutsinterfacet med "Jakten är avslutad, patron ur" meddelandet.
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dog Tracking Overlay */}
      <DogTrackingOverlay
        huntId={1}
        userLat={userLocation.lat}
        userLng={userLocation.lng}
        isVisible={showDogTracking}
        onToggleVisibility={() => setShowDogTracking(!showDogTracking)}
      />
    </div>
  );
}