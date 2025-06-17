import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import Navigation from "@/components/navigation";
import TrophyCard from "@/components/trophy-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { COUNTRIES } from "@shared/schema";
import forestBackground from "@assets/forest_1749141956319.jpg";

interface TrophySummary {
  species: string;
  count: number;
  lastHuntDate: string | null;
  bestDistance: number | null;
  lastAmmunitionType: string | null;
  lastAnimalAge: number | null;
  lastAnimalWeight: number | null;
}

interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  country?: string;
}

export default function FriendTrophies() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [, params] = useRoute("/friend/:friendId/trophies");
  const friendId = params?.friendId;

  // Helper function to get country flag
  const getCountryFlag = (countryCode: string | null | undefined) => {
    if (!countryCode) return null;
    const country = COUNTRIES.find(c => c.code === countryCode);
    return country ? country.flag : null;
  };

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Obehörig",
        description: "Du är utloggad. Loggar in igen...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: friendInfo, isLoading: isFriendLoading } = useQuery<User>({
    queryKey: [`/api/users/${friendId}`],
    enabled: isAuthenticated && !!friendId,
  });

  const { data: trophySummary, isLoading: isTrophyLoading } = useQuery<TrophySummary[]>({
    queryKey: [`/api/users/${friendId}/trophy-summary`],
    enabled: isAuthenticated && !!friendId,
  });

  const { data: hunts, isLoading: isHuntsLoading } = useQuery({
    queryKey: [`/api/users/${friendId}/hunts`],
    enabled: isAuthenticated && !!friendId,
  });

  if (isLoading || !isAuthenticated || !friendId) {
    return null;
  }

  const totalHunts = hunts?.length || 0;
  const totalSpecies = trophySummary?.length || 0;
  const yearsActive = hunts?.length > 0 ? 
    new Date().getFullYear() - new Date(hunts[hunts.length - 1].huntDate).getFullYear() + 1 : 0;

  const friendName = friendInfo?.firstName && friendInfo?.lastName 
    ? `${friendInfo.firstName} ${friendInfo.lastName}` 
    : friendInfo?.email || 'Okänd användare';

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundImage: `url(${forestBackground})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Overlay for better readability */}
      <div className="absolute inset-0 bg-sage/90"></div>
      <div className="relative z-10">
        <Navigation />
      
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <div className="flex items-center mb-4">
              <Button 
                variant="ghost" 
                onClick={() => window.history.back()}
                className="mr-4 text-charcoal hover:text-hunter"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Tillbaka
              </Button>
            </div>

            {isFriendLoading ? (
              <div className="flex items-center mb-4">
                <Skeleton className="w-16 h-16 rounded-full mr-4" />
                <div>
                  <Skeleton className="h-8 w-48 mb-2" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
            ) : (
              <div className="flex items-center mb-4">
                {friendInfo?.profileImageUrl ? (
                  <img 
                    src={friendInfo.profileImageUrl} 
                    alt={friendName}
                    className="w-16 h-16 rounded-full object-cover mr-4 border-4 border-warm-brown"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-hunter flex items-center justify-center text-white font-medium text-xl mr-4 border-4 border-warm-brown">
                    {friendInfo?.firstName?.[0] || friendInfo?.email?.[0] || '?'}
                  </div>
                )}
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-charcoal mb-2 flex items-center">
                    {friendName}s Jaktminnen
                    {getCountryFlag(friendInfo?.country) && (
                      <span className="ml-3 text-2xl">
                        {getCountryFlag(friendInfo?.country)}
                      </span>
                    )}
                  </h1>
                  <p className="text-gray-600">Jaktprestationer och rekord</p>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-6 text-sm text-gray-500">
              <span>
                <svg className="inline w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
                </svg>
                Totalt Jakter: <strong className="text-charcoal">{totalHunts}</strong>
              </span>
              <span>
                <svg className="inline w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M5 16L3 14v-4l2-2v1.5L7 12l2-2.5V8l2 2v4l-2 2v-1.5L7 12l-2 2.5V16z"/>
                </svg>
                Arter: <strong className="text-charcoal">{totalSpecies}</strong>
              </span>
              <span>
                <svg className="inline w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19 3h-1V1h-2v2H8V1H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM5 19V8h14v11H5z"/>
                </svg>
                År Aktiv: <strong className="text-charcoal">{yearsActive}</strong>
              </span>
            </div>
          </div>

          {isTrophyLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="bg-white rounded-xl shadow-lg p-6">
                  <Skeleton className="w-20 h-20 mx-auto mb-4 rounded-full" />
                  <Skeleton className="h-6 w-24 mx-auto mb-2" />
                  <Skeleton className="h-8 w-8 mx-auto mb-3" />
                  <Skeleton className="h-4 w-full mb-1" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {trophySummary?.map((trophy) => (
                <TrophyCard
                  key={trophy.species}
                  species={trophy.species}
                  count={trophy.count}
                  lastHuntDate={trophy.lastHuntDate}
                  bestDistance={trophy.bestDistance}
                  lastAmmunitionType={trophy.lastAmmunitionType}
                  lastAnimalAge={trophy.lastAnimalAge}
                  lastAnimalWeight={trophy.lastAnimalWeight}
                />
              ))}
              {(!trophySummary || trophySummary.length === 0) && (
                <div className="col-span-full text-center py-12">
                  <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
                  </svg>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Inga jakter registrerade än</h3>
                  <p className="text-gray-500">Den här användaren har inte lagt till några jakter än</p>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}