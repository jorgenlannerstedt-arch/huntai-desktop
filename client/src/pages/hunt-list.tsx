import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import Navigation from "@/components/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, Calendar, Target, Crosshair } from "lucide-react";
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
            Tillbaka till Jaktminnen
          </Button>
          <h1 className="text-3xl font-bold text-charcoal mb-2">{speciesDisplayName}</h1>
          <p className="text-gray-600">Alla registrerade jakter för denna art</p>
        </div>
        
        {isHuntsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="h-48 w-full" />
                <CardContent className="p-4">
                  <Skeleton className="h-6 w-32 mb-2" />
                  <Skeleton className="h-4 w-48 mb-4" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(() => {
              // Sort hunts by date (newest first)
              const sortedHunts = hunts?.slice().sort((a, b) => 
                new Date(b.huntDate).getTime() - new Date(a.huntDate).getTime()
              ) || [];
              
              return sortedHunts.map((hunt) => (
                <Card 
                  key={hunt.id}
                  className="cursor-pointer hover:shadow-xl hover:scale-[1.02] transition-all duration-300 overflow-hidden"
                  onClick={() => window.location.href = `/hunt/${hunt.id}`}
                >
                  {/* Image or Map Section */}
                  <div className="relative h-48 bg-gradient-to-br from-sage to-forest">
                    {hunt.huntImageUrl ? (
                      <img 
                        src={hunt.huntImageUrl} 
                        alt="Jaktbild" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      /* Simple map visualization when no image */
                      <div className="w-full h-full bg-gradient-to-br from-green-100 to-green-200 flex items-center justify-center relative overflow-hidden">
                        {/* Map background pattern */}
                        <div className="absolute inset-0 opacity-20">
                          <svg width="100%" height="100%" viewBox="0 0 200 200">
                            <defs>
                              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#10b981" strokeWidth="0.5"/>
                              </pattern>
                            </defs>
                            <rect width="100%" height="100%" fill="url(#grid)" />
                          </svg>
                        </div>
                        {/* Location marker */}
                        <div className="relative z-10 flex flex-col items-center">
                          <MapPin className="w-8 h-8 text-forest mb-2" />
                          <div className="bg-white/80 backdrop-blur-sm px-3 py-1 rounded-full">
                            <span className="text-xs font-medium text-forest">Skottplats</span>
                          </div>
                        </div>
                        {/* Coordinates overlay */}
                        {hunt.latitude && hunt.longitude && (
                          <div className="absolute bottom-2 left-2 bg-black/60 text-white px-2 py-1 rounded text-xs">
                            {hunt.latitude.toFixed(4)}, {hunt.longitude.toFixed(4)}
                          </div>
                        )}
                      </div>
                    )}
                    {/* Date overlay */}
                    <div className="absolute top-2 right-2 bg-black/60 text-white px-2 py-1 rounded-full text-xs font-medium">
                      {(() => {
                        const date = new Date(hunt.huntDate);
                        const months = [
                          'jan', 'feb', 'mar', 'apr', 'maj', 'jun',
                          'jul', 'aug', 'sep', 'okt', 'nov', 'dec'
                        ];
                        return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
                      })()}
                    </div>
                  </div>
                  
                  {/* Content */}
                  <CardContent className="p-4">
                    <div className="mb-3">
                      <h3 className="font-bold text-lg text-charcoal mb-1">
                        {hunt.location || 'Okänd plats'}
                      </h3>
                      <p className="text-sm text-gray-600 flex items-center">
                        <Calendar className="w-4 h-4 mr-1" />
                        {(() => {
                          const date = new Date(hunt.huntDate);
                          const months = [
                            'januari', 'februari', 'mars', 'april', 'maj', 'juni',
                            'juli', 'augusti', 'september', 'oktober', 'november', 'december'
                          ];
                          return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
                        })()}
                      </p>
                    </div>
                    
                    {/* Hunt details */}
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center">
                        <Target className="w-4 h-4 mr-1 text-forest" />
                        <span className="text-gray-600">Avstånd:</span>
                        <span className="ml-1 font-medium">
                          {hunt.shootingDistance ? `${hunt.shootingDistance}m` : '—'}
                        </span>
                      </div>
                      <div className="flex items-center">
                        <Crosshair className="w-4 h-4 mr-1 text-forest" />
                        <span className="text-gray-600">Skott:</span>
                        <span className="ml-1 font-medium">{hunt.shotsFired || 1}</span>
                      </div>
                    </div>
                    
                    {hunt.weapon && (
                      <div className="mt-2 pt-2 border-t border-gray-100">
                        <span className="text-xs text-gray-500">Vapen: </span>
                        <span className="text-xs font-medium">{hunt.weapon}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ));
            })()}
            {(!hunts || hunts.length === 0) && (
              <div className="col-span-full text-center py-12">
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
