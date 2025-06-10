import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import Navigation from "@/components/navigation";
import TrophyDisplay from "@/components/trophy-display";
import { Skeleton } from "@/components/ui/skeleton";
import huntingBackground from "@assets/bkd_1749123871675.jpg";

interface TrophySummary {
  species: string;
  count: number;
  lastHuntDate: string | null;
  bestDistance: number | null;
  lastAmmunitionType: string | null;
  lastAnimalAge: number | null;
  lastAnimalWeight: number | null;
}

export default function Home() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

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

  const { data: trophySummary, isLoading: isTrophyLoading } = useQuery<TrophySummary[]>({
    queryKey: ["/api/trophy-summary"],
    enabled: isAuthenticated,
  });

  const { data: hunts, isLoading: isHuntsLoading } = useQuery<any[]>({
    queryKey: ["/api/hunts"],
    enabled: isAuthenticated,
  });

  const { data: backgroundImage } = useQuery<{ imageUrl?: string }>({
    queryKey: ["/api/admin/background-image"],
    enabled: isAuthenticated,
  });

  if (isLoading || !isAuthenticated) {
    return null;
  }

  const totalHunts = Array.isArray(hunts) ? hunts.length : 0;
  const totalSpecies = Array.isArray(trophySummary) ? trophySummary.length : 0;
  const yearsActive = Array.isArray(hunts) && hunts.length > 0 ? 
    new Date().getFullYear() - new Date(hunts[hunts.length - 1]?.huntDate || new Date()).getFullYear() + 1 : 0;

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundImage: `url(${backgroundImage?.imageUrl || huntingBackground})`,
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
          <h1 className="text-2xl sm:text-3xl font-bold text-charcoal mb-2">Min Trofévägg</h1>
          <div className="mt-2 flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-6 text-sm text-gray-500">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
            {trophySummary?.map((trophy, index) => (
              <div key={trophy.species} className="relative">
                <TrophyDisplay
                  species={trophy.species}
                  count={trophy.count}
                  lastHuntDate={trophy.lastHuntDate}
                  bestDistance={trophy.bestDistance}
                  lastAmmunitionType={trophy.lastAmmunitionType}
                  lastAnimalAge={trophy.lastAnimalAge}
                  lastAnimalWeight={trophy.lastAnimalWeight}
                />
                {/* Vertical divider on right except for last column */}
                {(index + 1) % 4 !== 0 && index !== (trophySummary?.length || 0) - 1 && (
                  <div className="absolute top-1/4 w-px h-1/2 bg-gray-400 hidden xl:block" style={{ right: '-5px', transform: 'translateX(0)' }} />
                )}
                {(index + 1) % 3 !== 0 && index !== (trophySummary?.length || 0) - 1 && (
                  <div className="absolute top-1/4 w-px h-1/2 bg-gray-400 hidden lg:block xl:hidden" style={{ right: '-5px', transform: 'translateX(0)' }} />
                )}
                {(index + 1) % 2 !== 0 && index !== (trophySummary?.length || 0) - 1 && (
                  <div className="absolute top-1/4 w-px h-1/2 bg-gray-400 hidden sm:block lg:hidden" style={{ right: '-5px', transform: 'translateX(0)' }} />
                )}
                {/* Horizontal divider at bottom except for last row */}
                {index < (trophySummary?.length || 0) - 4 && (
                  <div className="absolute left-1/4 w-1/2 h-px bg-gray-400 hidden xl:block" style={{ bottom: '-5px', transform: 'translateY(0)' }} />
                )}
                {index < (trophySummary?.length || 0) - 3 && (
                  <div className="absolute left-1/4 w-1/2 h-px bg-gray-400 hidden lg:block xl:hidden" style={{ bottom: '-5px', transform: 'translateY(0)' }} />
                )}
                {index < (trophySummary?.length || 0) - 2 && (
                  <div className="absolute left-1/4 w-1/2 h-px bg-gray-400 hidden sm:block lg:hidden" style={{ bottom: '-5px', transform: 'translateY(0)' }} />
                )}
                {index < (trophySummary?.length || 0) - 1 && (
                  <div className="absolute left-1/4 w-1/2 h-px bg-gray-400 block sm:hidden" style={{ bottom: '-5px', transform: 'translateY(0)' }} />
                )}
              </div>
            ))}
            {(!trophySummary || trophySummary.length === 0) && (
              <div className="col-span-full text-center py-12">
                <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Inga jakter registrerade än</h3>
                <p className="text-gray-500 mb-4">Börja bygga din trofévägg genom att lägga till din första jakt</p>
                <a 
                  href="/add-hunt"
                  className="inline-flex items-center px-4 py-2 bg-forest text-white rounded-lg hover:bg-hunter transition-colors"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Lägg till din första jakt
                </a>
              </div>
            )}
          </div>
        )}
      </main>
      </div>
    </div>
  );
}
