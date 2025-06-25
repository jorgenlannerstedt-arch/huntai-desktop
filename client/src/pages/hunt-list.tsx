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
import type { HuntWithPrimaryImage } from "@shared/schema";
import BackButton from "@/components/back-button";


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

  const { data: hunts, isLoading: isHuntsLoading } = useQuery<HuntWithPrimaryImage[]>({
    queryKey: [`/api/hunts/species/${species}`],
    enabled: isAuthenticated && !!species,
  });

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
    species.charAt(0).toUpperCase() + species.slice(1).replace(/([A-Z])/g, ' $1') : '';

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
          <BackButton text="Tillbaka till Jaktminnen" />
          <h1 className="text-3xl font-bold text-charcoal mb-2">{speciesDisplayName}</h1>
          <p className="text-gray-600">Alla registrerade jakter för denna art</p>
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
                  onClick={() => window.location.href = `/hunt/${hunt.id}`}
                >
                  {/* Image Section */}
                  {hunt.primaryImageUrl || hunt.huntImageUrl ? (
                    <div className="relative h-32 bg-gradient-to-br from-sage to-forest">
                      <img 
                        src={(hunt.primaryImageUrl || hunt.huntImageUrl) ?? ''} 
                        alt="Jaktbild" 
                        className="w-full h-full object-cover"
                      />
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
                  ) : (
                    /* No image - show satellite map with hunting location */
                    <div className="relative h-32 bg-gray-100">
                      {hunt.latitude && hunt.longitude ? (
                        <div className="w-full h-full relative overflow-hidden">
                          {/* Static map image with exact center positioning */}
                          {(() => {
                            const lat = hunt.latitude;
                            const lng = hunt.longitude;
                            const zoom = 16;
                            const size = 256;
                            
                            // Use static map service for guaranteed accuracy
                            // This will show the exact coordinate at the center of the image
                            const staticMapUrl = `https://api.mapbox.com/styles/v1/mapbox/satellite-v9/static/pin-s-circle+ff0000(${lng},${lat})/${lng},${lat},${zoom}/${size}x${size}@2x?access_token=pk.eyJ1IjoibWFwYm94IiwiYSI6ImNpejY4NXVycTA2emYycXBndHRqcmZ3N3gifQ.rJcFIG214AriISLbB6B5aw`;
                            
                            // Fallback to tile-based approach if static map fails
                            const fallbackUrl = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/16/${(() => {
                              const latRad = lat * Math.PI / 180;
                              const n = Math.pow(2, 16);
                              return Math.floor((1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2 * n);
                            })()}/${(() => {
                              const n = Math.pow(2, 16);
                              return Math.floor((lng + 180) / 360 * n);
                            })()}`;
                            
                            return (
                              <div 
                                className="w-full h-full relative overflow-hidden"
                                style={{
                                  backgroundImage: `url(${fallbackUrl}?v=${hunt.id}_${lat.toFixed(6)}_${lng.toFixed(6)})`,
                                  backgroundSize: 'cover',
                                  backgroundPosition: 'center',
                                  backgroundRepeat: 'no-repeat'
                                }}
                              >
                                {/* Subtle overlay for visibility */}
                                <div className="absolute inset-0 bg-black/10"></div>
                                {/* Center marker - position based on precise calculation */}
                                <div 
                                  className="absolute z-10"
                                  style={{
                                    left: `${(() => {
                                      const latRad = lat * Math.PI / 180;
                                      const n = Math.pow(2, 16);
                                      const exactX = (lng + 180) / 360 * n;
                                      const tileX = Math.floor(exactX);
                                      const offsetX = (exactX - tileX) * 100;
                                      return offsetX;
                                    })()}%`,
                                    top: `${(() => {
                                      const latRad = lat * Math.PI / 180;
                                      const n = Math.pow(2, 16);
                                      const exactY = (1 - Math.asinh(Math.tan(latRad)) / Math.PI) / 2 * n;
                                      const tileY = Math.floor(exactY);
                                      const offsetY = (exactY - tileY) * 100;
                                      return offsetY;
                                    })()}%`,
                                    transform: 'translate(-50%, -50%)'
                                  }}
                                >
                                  <div className="w-4 h-4 bg-red-500 rounded-full border-2 border-white shadow-lg flex items-center justify-center animate-pulse">
                                    <div className="w-2 h-2 bg-white rounded-full"></div>
                                  </div>
                                  {/* Coordinates tooltip */}
                                  <div className="absolute top-6 left-1/2 transform -translate-x-1/2 bg-black/80 text-white px-2 py-1 rounded text-xs whitespace-nowrap">
                                    {lat.toFixed(4)}, {lng.toFixed(4)}
                                  </div>
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      ) : (
                        <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                          <div className="text-center">
                            <MapPin className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                            <span className="text-xs text-gray-500">Ingen position</span>
                          </div>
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
                  )}
                  
                  {/* Content */}
                  <CardContent className="p-3">
                    <div className="mb-2">
                      <h3 className="font-bold text-sm text-charcoal mb-1 truncate">
                        {hunt.location || 'Okänd plats'}
                      </h3>
                      <p className="text-xs text-gray-600">
                        {(() => {
                          const date = new Date(hunt.huntDate);
                          return `${date.getFullYear()}`;
                        })()}
                      </p>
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
    </div>
  );
}
