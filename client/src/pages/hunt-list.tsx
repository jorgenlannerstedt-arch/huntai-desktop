import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import Navigation from "@/components/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronRight } from "lucide-react";
import type { Hunt } from "@shared/schema";
import forestBackground from "@assets/forest_1749141956319.jpg";

export default function HuntList() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const { species } = useParams<{ species: string }>();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: hunts, isLoading: isHuntsLoading } = useQuery<Hunt[]>({
    queryKey: [`/api/hunts/species/${species}`],
    enabled: isAuthenticated && !!species,
  });

  // Get custom background for hunt list
  const { data: backgroundData } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/hunt-list-background'],
  });

  if (isLoading || !isAuthenticated) {
    return null;
  }

  const speciesDisplayName = species ? 
    species.charAt(0).toUpperCase() + species.slice(1).replace(/([A-Z])/g, ' $1') : '';

  // Use custom background if available, otherwise fallback to default
  const backgroundImage = backgroundData?.imageUrl || forestBackground;

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundImage: `url(${backgroundImage})`,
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
          <div className="mb-6">
          <Button 
            variant="ghost" 
            className="text-orange-600 hover:text-orange-700 flex items-center mb-4"
            onClick={() => window.history.back()}
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Tillbaka till Trofévägg
          </Button>
          <h1 className="text-3xl font-bold text-charcoal mb-2">{speciesDisplayName}</h1>
          <p className="text-gray-600">Alla registrerade jakter för denna art</p>
        </div>
        
        {isHuntsLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="space-y-2">
                      <Skeleton className="h-6 w-32" />
                      <Skeleton className="h-4 w-48" />
                    </div>
                    <div className="text-right space-y-2">
                      <Skeleton className="h-4 w-16" />
                      <Skeleton className="h-6 w-20" />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {(() => {
              // Sort hunts by date (newest first)
              const sortedHunts = hunts?.slice().sort((a, b) => 
                new Date(b.huntDate).getTime() - new Date(a.huntDate).getTime()
              ) || [];
              
              // Group hunts by year
              const huntsByYear = sortedHunts.reduce((acc, hunt) => {
                const year = new Date(hunt.huntDate).getFullYear();
                if (!acc[year]) acc[year] = [];
                acc[year].push(hunt);
                return acc;
              }, {} as Record<number, typeof sortedHunts>);
              
              // Get years in descending order
              const years = Object.keys(huntsByYear).map(Number).sort((a, b) => b - a);
              
              return years.map(year => (
                <div key={year}>
                  {/* Year Divider */}
                  <div className="flex items-center mb-4 mt-6 first:mt-0">
                    <div className="flex-grow h-px bg-gray-300"></div>
                    <span className="px-4 text-lg font-bold text-charcoal bg-white">{year}</span>
                    <div className="flex-grow h-px bg-gray-300"></div>
                  </div>
                  
                  {/* Hunts for this year */}
                  <div className="space-y-4">
                    {huntsByYear[year].map((hunt) => (
                      <Card 
                        key={hunt.id}
                        className="cursor-pointer hover:shadow-lg transition-shadow"
                        onClick={() => window.location.href = `/hunt/${hunt.id}`}
                      >
                        <CardContent className="p-0">
                          <div className="flex h-32">
                            {/* Full-height Hunt Image */}
                            {hunt.huntImageUrl && (
                              <div className="flex-shrink-0 w-32 h-32">
                                <img 
                                  src={hunt.huntImageUrl} 
                                  alt="Jaktbild" 
                                  className="w-full h-full object-cover rounded-l-lg"
                                />
                              </div>
                            )}
                            
                            {/* Content */}
                            <div className="flex-grow p-6 flex flex-col justify-between">
                              <div className="flex justify-between items-start mb-2">
                                <div className="flex-grow">
                                  <h3 className="font-bold text-lg text-charcoal">
                                    {(() => {
                                      const date = new Date(hunt.huntDate);
                                      const months = [
                                        'januari', 'februari', 'mars', 'april', 'maj', 'juni',
                                        'juli', 'augusti', 'september', 'oktober', 'november', 'december'
                                      ];
                                      return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
                                    })()}
                                  </h3>
                                  <p className="text-gray-600 text-sm">{hunt.location}</p>
                                </div>
                                <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                              </div>
                              <div className="flex gap-6 text-xs">
                                <div className="text-left">
                                  <p className="text-gray-500">Skott</p>
                                  <p className="font-medium">{hunt.shotsFired || 1}</p>
                                </div>
                                <div className="text-left">
                                  <p className="text-gray-500">Träff vital</p>
                                  <p className="font-medium">{hunt.hitLocation || 0}</p>
                                </div>
                                <div className="text-left">
                                  <p className="text-gray-500">Avstånd</p>
                                  <p className="font-medium">
                                    {hunt.shootingDistance ? `${hunt.shootingDistance} m` : 'Ej angivet'}
                                  </p>
                                </div>
                                <div className="text-left">
                                  <p className="text-gray-500">Vapen</p>
                                  <p className="font-medium">
                                    {hunt.weapon ? 
                                      (hunt.weapon.length > 10 ? hunt.weapon.substring(0, 10) + '...' : hunt.weapon) 
                                      : 'Ej angivet'
                                    }
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              ));
            })()}
            {(!hunts || hunts.length === 0) && (
              <div className="text-center py-12">
                <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Inga {speciesDisplayName.toLowerCase()} jakter registrerade</h3>
                <p className="text-gray-500">Börja genom att lägga till din första jakt för denna art</p>
              </div>
            )}
          </div>
        )}
      </main>
      </div>
    </div>
  );
}
