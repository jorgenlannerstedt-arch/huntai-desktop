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
import huntingBackground from "@assets/hunting_1749142021698.jpg";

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

  const { data: hunts = [], isLoading: isHuntsLoading } = useQuery<any[]>({
    queryKey: [`/api/users/${friendId}/hunts`],
    enabled: isAuthenticated && !!friendId,
  });

  const { data: backgroundImage } = useQuery<{ imageUrl?: string }>({
    queryKey: ["/api/admin/background-image"],
    enabled: isAuthenticated,
  });

  if (isLoading || !isAuthenticated || !friendId) {
    return null;
  }

  const friendName = friendInfo?.firstName && friendInfo?.lastName 
    ? `${friendInfo.firstName} ${friendInfo.lastName}` 
    : friendInfo?.email || 'Okänd användare';

  const totalHunts = Array.isArray(hunts) ? hunts.length : 0;
  const totalSpecies = Array.isArray(trophySummary) ? trophySummary.length : 0;
  const yearsActive = Array.isArray(hunts) && hunts.length > 0 ? 
    new Date().getFullYear() - new Date(hunts[hunts.length - 1]?.huntDate || new Date()).getFullYear() + 1 : 0;

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundImage: `url(${backgroundImage?.imageUrl || huntingBackground})`,
        backgroundSize: window.innerWidth < 768 ? 'contain' : 'cover',
        backgroundPosition: 'right bottom 20px',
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
                  <div className="mt-2 flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-6 text-sm text-gray-500">
                    <span>
                      <svg className="inline w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
                      </svg>
                      Totalt Jakter: <strong className="text-charcoal">{totalHunts}</strong>
                    </span>
                    <span>
                      <svg className="inline w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19z"/>
                      </svg>
                      Arter: <strong className="text-charcoal">{totalSpecies}</strong>
                    </span>
                    <span>
                      <svg className="inline w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                      Aktiva år: <strong className="text-charcoal">{yearsActive}</strong>
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Trophy Cards Section */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4 text-charcoal">Jaktminnen</h2>
            
            {isTrophyLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-48 w-full rounded-lg" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {trophySummary && trophySummary.length > 0 ? (
                  trophySummary.map((trophy) => (
                    <TrophyCard
                      key={trophy.species}
                      species={trophy.species}
                      count={trophy.count}
                      lastHuntDate={trophy.lastHuntDate}
                      bestDistance={trophy.bestDistance}
                      lastAmmunitionType={trophy.lastAmmunitionType}
                      lastAnimalAge={trophy.lastAnimalAge}
                      lastAnimalWeight={trophy.lastAnimalWeight}
                      onClick={() => {
                        // Navigate to friend's hunt list for this species
                        window.location.href = `/friend/${friendId}/hunts/species/${encodeURIComponent(trophy.species)}`;
                      }}
                    />
                  ))
                ) : (
                  <div className="col-span-full text-center py-8">
                    <p className="text-gray-500 text-lg">Inga jaktminnen registrerade än.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}