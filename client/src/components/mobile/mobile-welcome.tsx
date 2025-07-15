import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Target, Clock } from "lucide-react";
import welcomeImage from "@assets/Welcome.svg";

interface LocationAwareHunt {
  id: number;
  title: string;
  huntDate: string;
  huntTime: string;
  status: string;
  distance: number;
  propertyName: string;
}

export default function MobileWelcome() {
  const [currentLocation, setCurrentLocation] = useState<{lat: number, lng: number} | null>(null);
  const [isLocationLoading, setIsLocationLoading] = useState(true);

  // Get current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setIsLocationLoading(false);
        },
        (error) => {
          console.error('Location error:', error);
          setIsLocationLoading(false);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      setIsLocationLoading(false);
    }
  }, []);

  // Check for nearby hunt invitations
  const { data: nearbyHunts } = useQuery<LocationAwareHunt[]>({
    queryKey: ['/api/mobile/nearby-hunts', currentLocation],
    queryFn: async () => {
      if (!currentLocation) return [];
      const response = await fetch(`/api/mobile/nearby-hunts?lat=${currentLocation.lat}&lng=${currentLocation.lng}`);
      if (!response.ok) throw new Error('Failed to fetch nearby hunts');
      return response.json();
    },
    enabled: !!currentLocation,
    refetchInterval: 30000 // Check every 30 seconds
  });

  // Check authentication status
  const { data: user } = useQuery({
    queryKey: ["/api/auth/user"],
  });

  const handleLogin = () => {
    // Redirect to browser-based authentication
    window.location.href = '/auth/login?redirect=mobile';
  };

  const handleSignup = () => {
    // Redirect to browser-based account creation
    window.location.href = '/auth/signup?redirect=mobile';
  };

  const handleJoinHunt = (huntId: number) => {
    window.location.href = `/mobile-hunt/${huntId}`;
  };

  // If user is authenticated and has nearby hunts, show hunt options
  if (user && nearbyHunts && nearbyHunts.length > 0) {
    return (
      <div className="min-h-screen bg-[#efeddf] flex flex-col">
        {/* Header */}
        <div className="flex-none bg-white shadow-sm border-b border-gray-200">
          <div className="px-6 py-4">
            <div className="flex items-center justify-center mb-2">
              <div className="w-16 h-16 bg-orange-500 rounded-xl flex items-center justify-center">
                <Target className="w-8 h-8 text-white" />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-gray-800 text-center">Huntbase</h1>
            <p className="text-sm text-gray-600 text-center mt-1">
              Välkommen, {user.username || user.email}
            </p>
          </div>
        </div>

        {/* Location Status */}
        <div className="flex-none px-6 py-4 bg-green-50 border-b border-green-200">
          <div className="flex items-center justify-center gap-2">
            <MapPin className="w-4 h-4 text-green-600" />
            <span className="text-sm text-green-700 font-medium">
              Du är på jaktplats
            </span>
          </div>
        </div>

        {/* Available Hunts */}
        <div className="flex-1 px-6 py-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            Tillgängliga jakter i närheten
          </h2>
          
          {nearbyHunts.map((hunt) => (
            <Card key={hunt.id} className="bg-white border border-gray-200">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{hunt.title}</h3>
                    <p className="text-sm text-gray-600 mt-1">{hunt.propertyName}</p>
                    <div className="flex items-center gap-4 mt-2">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4 text-gray-500" />
                        <span className="text-sm text-gray-600">
                          {hunt.huntDate} {hunt.huntTime}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4 text-gray-500" />
                        <span className="text-sm text-gray-600">
                          {hunt.distance.toFixed(1)} km
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex-none ml-4">
                    <Button
                      onClick={() => handleJoinHunt(hunt.id)}
                      className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 text-sm"
                    >
                      Anslut
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Footer */}
        <div className="flex-none px-6 py-4 bg-gray-50 border-t border-gray-200">
          <p className="text-xs text-gray-500 text-center">
            Copyright Huntbase 2025 – Alla rättigheter förbehålls
          </p>
        </div>
      </div>
    );
  }

  // Default welcome screen for non-authenticated users
  return (
    <div className="min-h-screen bg-[#efeddf] flex flex-col relative">
      {/* Background SVG */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ 
          backgroundImage: `url(${welcomeImage}?v=${Date.now()})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      />
      
      {/* Content Overlay */}
      <div className="relative z-10 flex-1 flex flex-col">
        {/* Header */}
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
          {/* Logo */}
          <div className="mb-6">
            <div className="w-20 h-20 bg-orange-500 rounded-2xl flex items-center justify-center mb-4">
              <Target className="w-12 h-12 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 text-center">Huntbase</h1>
          </div>

          {/* Description */}
          <div className="text-center mb-12 max-w-sm">
            <p className="text-gray-700 leading-relaxed">
              Huntbase är det optimala jaktverktyget för jägare, jaktlag och markägare. Bjud in 
              jaktkamrater, dokumentera upplevelser och få överblick över din jaktmark med 
              statistik och analyser.
            </p>
          </div>

          {/* Location Status */}
          {isLocationLoading && (
            <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-sm text-blue-700">Kontrollerar din position...</span>
              </div>
            </div>
          )}

          {user && nearbyHunts && nearbyHunts.length > 0 && (
            <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-700 font-medium">
                  {nearbyHunts.length} jakt{nearbyHunts.length > 1 ? 'er' : ''} tillgänglig{nearbyHunts.length > 1 ? 'a' : ''} i närheten
                </span>
              </div>
            </div>
          )}

          {/* Login Button */}
          <Button
            onClick={handleLogin}
            className="w-full max-w-sm bg-black hover:bg-gray-800 text-white font-medium py-4 rounded-lg mb-6"
          >
            Logga in på Huntbase
          </Button>

          {/* Divider */}
          <div className="flex items-center w-full max-w-sm mb-6">
            <div className="flex-1 h-px bg-gray-300"></div>
            <span className="px-4 text-gray-500 text-sm">ELLER</span>
            <div className="flex-1 h-px bg-gray-300"></div>
          </div>

          {/* Signup Button */}
          <Button
            onClick={handleSignup}
            variant="ghost"
            className="w-full max-w-sm text-gray-700 hover:text-gray-900 font-medium py-4"
          >
            Skapa ett konto
          </Button>
        </div>

        {/* Footer */}
        <div className="flex-none px-6 py-4">
          <p className="text-xs text-gray-500 text-center">
            Copyright Huntbase 2025 – Alla rättigheter förbehålls
          </p>
        </div>
      </div>
    </div>
  );
}