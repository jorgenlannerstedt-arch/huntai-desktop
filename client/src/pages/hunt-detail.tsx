import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import Navigation from "@/components/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Hunt } from "@shared/schema";

export default function HuntDetail() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const { id } = useParams<{ id: string }>();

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

  const { data: hunt, isLoading: isHuntLoading } = useQuery<Hunt>({
    queryKey: [`/api/hunts/${id}`],
    enabled: isAuthenticated && !!id,
  });

  const { data: mapsConfig } = useQuery({
    queryKey: ['/api/maps-config'],
    enabled: isAuthenticated,
  });

  if (isLoading || !isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-sage">
      <Navigation />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Button 
            variant="ghost" 
            className="text-hunter hover:text-forest flex items-center mb-4"
            onClick={() => window.history.back()}
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Tillbaka till Jaktlista
          </Button>
          <h1 className="text-3xl font-bold text-charcoal mb-2">
            Jaktdetaljer - {hunt ? (() => {
              const date = new Date(hunt.huntDate);
              const months = [
                'januari', 'februari', 'mars', 'april', 'maj', 'juni',
                'juli', 'augusti', 'september', 'oktober', 'november', 'december'
              ];
              return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
            })() : 'Laddar...'}
          </h1>
        </div>
        
        {isHuntLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card>
              <CardContent className="p-6">
                <Skeleton className="h-6 w-32 mb-4" />
                <div className="space-y-4">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="grid grid-cols-2 gap-4">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <Skeleton className="h-6 w-24 mb-4" />
                <Skeleton className="w-full h-64 rounded-lg" />
              </CardContent>
            </Card>
          </div>
        ) : hunt ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Hunt Information */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-bold text-xl text-charcoal mb-4">Jaktinformation</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Datum</p>
                    <p className="text-charcoal">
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
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Art</p>
                    <p className="text-charcoal capitalize">{hunt.species}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-sm text-gray-500 font-medium">Plats</p>
                    <p className="text-charcoal">{hunt.location}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Avstånd</p>
                    <p className="text-charcoal">
                      {hunt.shootingDistance ? `${hunt.shootingDistance} m` : 'Ej registrerat'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Antal skott</p>
                    <p className="text-charcoal">{hunt.shotsFired || 1}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Träffplats</p>
                    <p className="text-charcoal">{hunt.hitLocation || 'Ej registrerat'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-medium">Vapen</p>
                    <p className="text-charcoal">{hunt.weapon || 'Ej registrerat'}</p>
                  </div>
                </div>
                {hunt.notes && (
                  <div className="mt-6">
                    <p className="text-sm text-gray-500 font-medium mb-2">Anteckningar</p>
                    <p className="text-charcoal">{hunt.notes}</p>
                  </div>
                )}
                
                {/* Hunt Image */}
                {hunt.huntImageUrl && (
                  <div className="mt-6">
                    <p className="text-sm text-gray-500 font-medium mb-2">Jaktbild</p>
                    <img 
                      src={hunt.huntImageUrl} 
                      alt="Jaktbild" 
                      className="w-full max-w-md rounded-lg shadow-md"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Map Location */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-bold text-xl text-charcoal mb-4">Skottplats</h3>
                {hunt.latitude && hunt.longitude && mapsConfig?.apiKey ? (
                  <div className="w-full h-64 rounded-lg overflow-hidden">
                    <div 
                      id="hunt-detail-map"
                      className="w-full h-full"
                      style={{
                        background: `url('https://maps.googleapis.com/maps/api/staticmap?center=${hunt.latitude},${hunt.longitude}&zoom=15&size=600x400&markers=color:red%7C${hunt.latitude},${hunt.longitude}&maptype=terrain&key=${mapsConfig.apiKey}') center/cover`
                      }}
                    />
                  </div>
                ) : (
                  <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center">
                    <p className="text-gray-500">Ingen platsdata tillgänglig</p>
                  </div>
                )}
                <p className="text-sm text-gray-500 mt-2">
                  <svg className="inline w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                  </svg>
                  {hunt.location}
                </p>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="text-center py-12">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Jakt hittades inte</h3>
            <p className="text-gray-500">Jakten du letar efter finns inte eller så har du inte tillgång till den.</p>
          </div>
        )}
      </main>
    </div>
  );
}
