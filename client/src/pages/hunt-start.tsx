import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Clock, Users, Phone, Car, CheckCircle, ArrowLeft } from 'lucide-react';
import { useLocation } from 'wouter';
import MobileHuntingInterface from '@/components/MobileHuntingInterface';

interface ActiveHunt {
  id: number;
  title: string;
  huntDate: string;
  startTime: string;
  endTime?: string;
  meetingPoint?: string;
  huntLeaderName?: string;
  huntLeaderPhone?: string;
  currentSat: number;
  totalSats: number;
  isActive: boolean;
  propertyName?: string;
}

const HuntStart: React.FC = () => {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [activeHuntId, setActiveHuntId] = useState<number | null>(null);

  // Fetch mobile logo
  const { data: logo } = useQuery({
    queryKey: ['/api/logo-mobile'],
  });

  // Check for eligible hunts
  const { data: eligibility, isLoading: isEligibilityLoading } = useQuery({
    queryKey: ['/api/check-hunt-eligibility', userLocation],
    enabled: isAuthenticated && userLocation !== null,
    refetchInterval: 10000,
    queryFn: async () => {
      const response = await fetch('/api/check-hunt-eligibility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: userLocation!.lat,
          longitude: userLocation!.lng,
        }),
      });
      return response.json();
    },
  });

  // Get user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error('Geolocation error:', error);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  }, []);

  // Check if user is authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#16221a' }}>
        <Card className="border-gray-700 max-w-md" style={{ backgroundColor: '#27332a' }}>
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-bold text-white mb-4">Inloggning krävs</h2>
            <p className="text-gray-400 mb-4">
              Du måste logga in för att ansluta till jakter.
            </p>
            <Button 
              onClick={() => window.location.href = '/api/login'}
              className="bg-green-600 hover:bg-green-700"
            >
              Logga in
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // If user is in active hunt, show mobile interface
  if (activeHuntId) {
    return <MobileHuntingInterface activeHuntId={activeHuntId} />;
  }

  // Show hunt eligibility check
  if (isEligibilityLoading || !userLocation) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#16221a' }}>
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Letar efter aktiva jakter...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-white" style={{ backgroundColor: '#16221a' }}>
      {/* Header */}
      <div className="p-4 border-b border-gray-700" style={{ backgroundColor: '#27332a' }}>
        <div className="flex items-center justify-between">
          <button
            onClick={() => setLocation('/')}
            className="text-white hover:bg-green-600 p-2 rounded-md"
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          
          {/* Hunt Title */}
          <div className="flex-1 flex justify-center">
            <div className="text-center">
              <h1 className="text-white font-semibold text-lg">
                {eligibility?.nearbyHunt?.title || 'Morgonjakten'}
              </h1>
              <p className="text-gray-400 text-sm">
                Såt {eligibility?.nearbyHunt?.currentSat || 1} av {eligibility?.nearbyHunt?.totalSats || 3}
              </p>
            </div>
          </div>
          
          {/* Empty space for balance */}
          <div className="w-12"></div>
        </div>
      </div>

      <div className="p-4">
        {eligibility?.canConnect && eligibility?.nearbyHunt ? (
          <HuntConnectionCard 
            hunt={eligibility.nearbyHunt} 
            onConnect={() => setActiveHuntId(eligibility.nearbyHunt.id)}
          />
        ) : (
          <NoHuntAvailable 
            invitationCount={eligibility?.invitationCount || 0}
            userLocation={userLocation}
          />
        )}
      </div>
    </div>
  );
};

interface HuntConnectionCardProps {
  hunt: ActiveHunt;
  onConnect: () => void;
}

const HuntConnectionCard: React.FC<HuntConnectionCardProps> = ({ hunt, onConnect }) => {
  return (
    <Card className="border-gray-700" style={{ backgroundColor: '#27332a' }}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-white">
          <div>
            <h2 className="text-xl">{hunt.title}</h2>
            <p className="text-gray-400 text-sm">{hunt.propertyName}</p>
          </div>
          <Badge variant="outline" className="bg-green-600 text-white">
            Aktiv
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2 text-gray-300">
            <Clock className="h-4 w-4" />
            <span>{hunt.startTime}</span>
            {hunt.endTime && <span>- {hunt.endTime}</span>}
          </div>
          <div className="flex items-center gap-2 text-gray-300">
            <MapPin className="h-4 w-4" />
            <span>Såt {hunt.currentSat} av {hunt.totalSats}</span>
          </div>
        </div>

        {hunt.meetingPoint && (
          <div className="flex items-start gap-2 text-gray-300">
            <MapPin className="h-4 w-4 mt-0.5" />
            <div>
              <p className="text-sm text-gray-400">Mötesplats:</p>
              <p>{hunt.meetingPoint}</p>
            </div>
          </div>
        )}

        {hunt.huntLeaderName && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-gray-300">
              <Users className="h-4 w-4" />
              <span>Jaktledare: {hunt.huntLeaderName}</span>
            </div>
            {hunt.huntLeaderPhone && (
              <a 
                href={`tel:${hunt.huntLeaderPhone}`}
                className="text-blue-400 hover:text-blue-300"
              >
                <Phone className="h-4 w-4" />
              </a>
            )}
          </div>
        )}

        <div className="pt-4 border-t border-gray-700">
          <Button 
            onClick={onConnect}
            className="w-full bg-green-600 hover:bg-green-700"
            size="lg"
          >
            <CheckCircle className="h-5 w-5 mr-2" />
            Anslut till jakt
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

interface NoHuntAvailableProps {
  invitationCount: number;
  userLocation: { lat: number; lng: number } | null;
}

const NoHuntAvailable: React.FC<NoHuntAvailableProps> = ({ invitationCount, userLocation }) => {
  return (
    <div className="space-y-6">
      <Card className="border-gray-700" style={{ backgroundColor: '#27332a' }}>
        <CardContent className="p-6 text-center">
          <div className="mb-4">
            <MapPin className="h-12 w-12 text-gray-500 mx-auto mb-2" />
            <h2 className="text-xl font-bold text-white mb-2">
              Ingen aktiv jakt hittad
            </h2>
            <p className="text-gray-400">
              Du befinner dig inte inom räckhåll för någon aktiv jakt just nu.
            </p>
          </div>

          {invitationCount > 0 && (
            <div className="bg-gray-700 rounded-lg p-4 mb-4">
              <p className="text-white">
                Du har {invitationCount} aktiv{invitationCount === 1 ? '' : 'a'} jaktinbjudning
                {invitationCount === 1 ? '' : 'ar'}.
              </p>
              <p className="text-gray-400 text-sm mt-1">
                Var på plats inom jaktmarken för att ansluta.
              </p>
            </div>
          )}

          <div className="text-left space-y-2">
            <h3 className="text-white font-medium">För att ansluta till en jakt:</h3>
            <ul className="text-gray-400 text-sm space-y-1">
              <li>• Var inbjuden till jakten</li>
              <li>• Befinn dig inom jaktmarkens gränser</li>
              <li>• Jakten måste vara aktiv</li>
              <li>• Ha GPS-läge aktiverat</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {userLocation && (
        <Card className="border-gray-700" style={{ backgroundColor: '#27332a' }}>
          <CardHeader>
            <CardTitle className="text-white">Din position</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-gray-300">
              <MapPin className="h-4 w-4" />
              <span className="font-mono text-sm">
                {userLocation.lat.toFixed(6)}, {userLocation.lng.toFixed(6)}
              </span>
            </div>
            <p className="text-gray-400 text-sm mt-2">
              GPS-position uppdaterad
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default HuntStart;