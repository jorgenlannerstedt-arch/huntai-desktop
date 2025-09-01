import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import Navigation from "@/components/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, Calendar, Target, Crosshair } from "lucide-react";
import type { HuntWithPrimaryImage } from "@shared/schema";
import BackButton from "@/components/back-button";


export default function HuntList() {
  const { toast } = useToast();
  const [showBadgeModal, setShowBadgeModal] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<{url: string, propertyName?: string} | null>(null);
  const { isAuthenticated, isLoading } = useAuth();
  const [location] = useLocation();
  
  // Get species from URL query parameters - use window.location.search for query params
  const urlParams = new URLSearchParams(window.location.search);
  const species = urlParams.get('art');
  
  // Debug logging
  console.log('Current location:', location);
  console.log('Window search:', window.location.search);
  console.log('URL params:', urlParams.toString());
  console.log('Species parameter:', species);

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

  // Fetch all hunts and filter client-side
  const { data: allHunts, isLoading: isHuntsLoading } = useQuery<HuntWithPrimaryImage[]>({
    queryKey: ["/api/hunts"],
    enabled: isAuthenticated,
  });

  // Filter hunts by species if specified
  const hunts = useMemo(() => {
    console.log('Filtering logic:', { allHunts: allHunts?.length, species });
    if (!allHunts || !species) {
      console.log('No filtering applied - returning all hunts:', allHunts?.length);
      return allHunts || [];
    }
    
    const searchSpecies = species.toLowerCase().trim();
    console.log('Search species (normalized):', searchSpecies);
    
    const filtered = allHunts.filter(hunt => {
      const huntSpecies = hunt.species?.toLowerCase().trim() || '';
      const huntAnimalType = hunt.animalType?.toLowerCase().trim() || '';
      
      const matches = huntSpecies === searchSpecies || 
                     huntAnimalType === searchSpecies ||
                     huntSpecies.includes(searchSpecies) ||
                     huntAnimalType.includes(searchSpecies);
      
      console.log(`Hunt ${hunt.id}: species="${hunt.species}" animalType="${hunt.animalType}" matches=${matches}`);
      
      return matches;
    });
    
    console.log('Filtered results:', filtered.length);
    return filtered;
  }, [allHunts, species]);

  // Get custom background for hunt list
  const { data: backgroundData } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/hunt-list-background'],
    staleTime: 0, // Always refetch to avoid cache issues
    refetchOnMount: true,
  });

  if (isLoading || !isAuthenticated) {
    return null;
  }

  const speciesDisplayName = species ? 
    species.charAt(0).toUpperCase() + species.slice(1) : '';

  // Use only uploaded background, no fallback
  const backgroundImage = backgroundData?.imageUrl || undefined;

  return (
    <div 
      className="min-h-screen relative"
      style={backgroundImage ? {
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      } : {
        backgroundColor: '#f8fafc'
      }}
    >
      {/* Overlay for better readability */}
      <div className="absolute inset-0 bg-sage/90"></div>
      <div className="relative z-10">
        <Navigation />
        
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
          <BackButton text="Tillbaka till Hem" forceHome={true} />
          <h1 className="text-3xl font-bold text-charcoal mb-2">
            {species ? `Jaktminnen – ${speciesDisplayName}` : "Jaktminnen"}
          </h1>
          <p className="text-gray-600">
            {species ? `Alla registrerade jakter för ${speciesDisplayName}` : "Alla dina registrerade jakter"}
          </p>
        </div>
        
        {isHuntsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="h-32 w-full" />
                <CardContent className="p-3">
                  <Skeleton className="h-5 w-24 mb-2" />
                  <Skeleton className="h-4 w-32 mb-3" />
                  <div className="space-y-1">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {(() => {
              // Sort hunts by date (newest first)
              const sortedHunts = hunts?.slice().sort((a, b) => 
                new Date(b.huntDate).getTime() - new Date(a.huntDate).getTime()
              ) || [];
              
              return sortedHunts.map((hunt) => (
                <Card 
                  key={hunt.id}
                  className="cursor-pointer hover:shadow-lg hover:scale-[1.02] transition-all duration-200 overflow-hidden"
                  onClick={() => window.location.href = `/hunt-list/${hunt.id}`}
                >
                  {/* Always show satellite map with hunting location */}
                  <div className="relative h-32 bg-gray-100">
                      {hunt.latitude && hunt.longitude ? (
                        <div className="w-full h-full relative overflow-hidden">
                          {/* Simple centered satellite view */}
                          <div 
                            className="w-full h-full relative overflow-hidden bg-gray-200"
                            style={{
                              backgroundImage: `url(https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${hunt.longitude - 0.005},${hunt.latitude - 0.005},${hunt.longitude + 0.005},${hunt.latitude + 0.005}&bboxSR=4326&imageSR=4326&size=256,256&format=png&f=image&cache=${hunt.id}_${hunt.latitude.toFixed(6)}_${hunt.longitude.toFixed(6)})`,
                              backgroundSize: 'cover',
                              backgroundPosition: 'center',
                              backgroundRepeat: 'no-repeat'
                            }}
                          >
                            {/* Subtle overlay for visibility */}
                            <div className="absolute inset-0 bg-black/10"></div>
                            {/* Center marker - always at exact center */}
                            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10">
                              <div className="w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center animate-pulse">
                                <div className="w-2 h-2 bg-white rounded-full"></div>
                              </div>
                              {/* Animal type tooltip */}
                              <div className="absolute top-6 left-1/2 transform -translate-x-1/2 bg-black/80 text-white px-2 py-1 rounded text-xs whitespace-nowrap">
                                {(hunt.animalType || hunt.species || 'Vilt').charAt(0).toUpperCase() + (hunt.animalType || hunt.species || 'Vilt').slice(1)}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                          <div className="text-center">
                            <MapPin className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                            <span className="text-xs text-gray-500">Ingen position</span>
                          </div>
                        </div>
                      )}
                      {/* Property badge overlay */}
                      {hunt.propertyBadgeUrl && (
                        <div className="absolute top-2 left-2">
                          <img
                            src={hunt.propertyBadgeUrl}
                            alt="Jaktmarksmärke"
                            className="w-8 h-8 object-cover rounded-full border-2 border-white shadow-md cursor-pointer hover:scale-110 transition-transform"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBadge({url: hunt.propertyBadgeUrl!, propertyName: hunt.propertyName});
                              setShowBadgeModal(true);
                            }}
                          />
                        </div>
                      )}

                      {/* Date overlay */}
                      <div className="absolute top-2 right-2 bg-black/60 text-white px-2 py-1 rounded text-xs font-medium">
                        {(() => {
                          const date = new Date(hunt.huntDate);
                          const months = [
                            'jan', 'feb', 'mar', 'apr', 'maj', 'jun',
                            'jul', 'aug', 'sep', 'okt', 'nov', 'dec'
                          ];
                          return `${date.getDate()} ${months[date.getMonth()]}`;
                        })()}
                      </div>
                  </div>
                  {/* Content */}
                  <CardContent className="p-3">
                    <div className="mb-2">
                      <div className="flex items-baseline gap-1 mb-1">
                        <h3 className="font-bold text-sm text-charcoal truncate">
                          {(() => {
                            const species = hunt.species; // Use main species, not animalType subtype
                            if (species) {
                              return `${species.charAt(0).toUpperCase() + species.slice(1)} –`;
                            }
                            const location = hunt.location || 'Okänd plats';
                            // Split address and take first part (before comma or space)
                            const firstPart = location.split(',')[0].split(' ')[0];
                            return `${firstPart} –`;
                          })()}
                        </h3>
                        <span className="font-bold text-sm text-charcoal flex-shrink-0">
                          {(() => {
                            const date = new Date(hunt.huntDate);
                            return `${date.getFullYear()}`;
                          })()}
                        </span>
                      </div>
                      <div className="text-xs text-gray-600">
                        {/* Show hunting ground name in rounded box */}
                        {hunt.propertyName && (
                          <div className="inline-block bg-gray-100 px-2 py-1 rounded-md border">
                            <span className="font-medium text-gray-700">{hunt.propertyName}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Hunt details */}
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Avstånd:</span>
                        <span className="font-medium">
                          {hunt.shootingDistance ? `${hunt.shootingDistance}m` : '—'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Skott:</span>
                        <span className="font-medium">{hunt.shotsFired || 1}</span>
                      </div>
                      {hunt.weapon && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Vapen:</span>
                          <span className="font-medium truncate ml-2" title={hunt.weapon}>
                            {hunt.weapon.length > 12 ? hunt.weapon.substring(0, 12) + '...' : hunt.weapon}
                          </span>
                        </div>
                      )}
                    </div>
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
      
      {/* Badge Detail Modal */}
      <Dialog open={showBadgeModal} onOpenChange={setShowBadgeModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Jaktmarksmärke</DialogTitle>
            <DialogDescription>
              {selectedBadge?.propertyName ? `Märke för ${selectedBadge.propertyName}` : 'Jaktmarksmärke'}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-4">
            {selectedBadge?.url && (
              <img
                src={selectedBadge.url}
                alt="Jaktmarksmärke"
                className="w-64 h-64 object-cover rounded-lg border border-gray-200 shadow-lg"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
