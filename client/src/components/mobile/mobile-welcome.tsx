import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Users, Clock } from "lucide-react";
import { useLocation } from "wouter";
import welcomeSvg from "@assets/Welcome.svg";

interface MobileWelcomeProps {
  huntId?: string;
}

export default function MobileWelcome({ huntId }: MobileWelcomeProps) {
  const [, setLocation] = useLocation();
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Check if user is logged in
  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  // Check hunt eligibility if user is logged in and huntId exists
  const { data: huntEligibility } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}/eligibility`],
    enabled: !!huntId && !!user,
  });

  // Get hunt details if available
  const { data: huntData } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}`],
    enabled: !!huntId && !!user,
  });

  // Get user's current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          setLocationError("Kunde inte hämta din position");
          console.error("Location error:", error);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  }, []);

  // Handle login - redirect to auth with return URL (browser-based like Figma)
  const handleLogin = () => {
    const returnUrl = huntId ? `/mobile-hunt/${huntId}` : '/mobile-hunt';
    window.location.href = `/api/login?returnTo=${encodeURIComponent(returnUrl)}`;
  };

  // Handle account creation
  const handleCreateAccount = () => {
    const returnUrl = huntId ? `/mobile-hunt/${huntId}` : '/mobile-hunt';
    window.location.href = `/api/login?returnTo=${encodeURIComponent(returnUrl)}`;
  };

  // If user is logged in and eligible for hunt, redirect to hunt app
  if (user && huntEligibility?.canJoin) {
    setLocation(`/mobile-hunt/${huntId}/dashboard`);
    return null;
  }

  return (
    <div className="min-h-screen bg-white relative overflow-hidden">
      {/* Background SVG from Figma */}
      <div 
        className="absolute inset-0 w-full h-full bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url(${welcomeSvg})`,
          backgroundSize: '390px 844px',
          backgroundPosition: 'center top'
        }}
      />
      
      {/* Content overlay */}
      <div className="relative z-10 min-h-screen flex flex-col">
        
        {/* Hunt Status Card (if hunt invitation exists and user is on location) */}
        {huntData && userLocation && (
          <div className="absolute top-20 left-4 right-4 z-20">
            <Card className="border-orange-200 bg-orange-50/95 backdrop-blur-sm">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-orange-200 rounded-full flex items-center justify-center">
                    <Users className="h-5 w-5 text-orange-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Du är inbjuden!</h3>
                    <p className="text-sm text-gray-600">{huntData.title}</p>
                  </div>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-gray-500" />
                    <span className="text-gray-700">
                      {new Date(huntData.huntDate).toLocaleDateString('sv-SE')} kl {huntData.huntTime}
                    </span>
                  </div>
                  
                  {huntData.property && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-gray-500" />
                      <span className="text-gray-700">{huntData.property.name}</span>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-green-500" />
                    <span className="text-green-700 font-medium">På plats - redo för jakt!</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Main action buttons positioned exactly like in Figma */}
        <div className="absolute bottom-0 left-0 right-0 p-8 space-y-4">
          {!user ? (
            <>
              {/* Login button - matches the black button in Figma */}
              <Button
                onClick={handleLogin}
                className="w-full bg-black hover:bg-gray-800 text-white py-4 text-lg font-medium rounded-lg h-auto"
                disabled={userLoading}
              >
                Logga in på Huntbase
              </Button>
              
              {/* Create account button - matches the white button in Figma */}
              <Button
                onClick={handleCreateAccount}
                variant="outline"
                className="w-full bg-white hover:bg-gray-50 text-black border-2 border-gray-300 py-4 text-lg font-medium rounded-lg h-auto"
              >
                Skapa konto
              </Button>
            </>
          ) : (
            <div className="text-center">
              {huntEligibility?.canJoin === false && (
                <div className="bg-red-100/95 backdrop-blur-sm border border-red-200 rounded-lg p-4 mb-4">
                  <p className="text-sm text-red-800">
                    {huntEligibility.reason || "Du har inte tillgång till denna jakt"}
                  </p>
                </div>
              )}
              
              <p className="text-lg text-gray-700 mb-4 font-medium">
                Välkommen {user.username || user.email}!
              </p>
              
              <Button
                onClick={() => setLocation('/dashboard')}
                className="w-full bg-black hover:bg-gray-800 text-white py-4 text-lg font-medium rounded-lg h-auto"
              >
                Gå till Dashboard
              </Button>
            </div>
          )}
        </div>

        {/* Location error overlay */}
        {locationError && (
          <div className="absolute top-4 left-4 right-4 z-20">
            <div className="bg-yellow-100/95 backdrop-blur-sm border border-yellow-200 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-yellow-600" />
                <span className="text-sm text-yellow-800 font-medium">
                  {locationError}
                </span>
              </div>
              <p className="text-xs text-yellow-700 mt-1">
                Aktivera platsdelning för bästa upplevelse
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}