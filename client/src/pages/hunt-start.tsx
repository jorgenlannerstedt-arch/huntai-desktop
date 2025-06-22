import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Target, CheckCircle, AlertCircle, Users, Clock, MapPin, Crosshair } from "lucide-react";

interface AllowedAnimal {
  species: string;
  quota: number;
  taken: number;
  details?: string;
}

interface ActiveHunt {
  id: number;
  title: string;
  propertyName: string;
  allowedAnimals: AllowedAnimal[];
  huntDate: string;
  huntTime: string;
  endTime?: string;
  participants: number;
  isActive: boolean;
}

export default function HuntStart() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [checkedAnimals, setCheckedAnimals] = useState<Set<string>>(new Set());
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isLocationEnabled, setIsLocationEnabled] = useState(false);
  const [shotSessions, setShotSessions] = useState<any[]>([]);

  const isAdmin = user?.email === "jorgen.lannerstedt@gmail.com";
  const isMobile = window.innerWidth < 768;
  const shouldShowPage = isMobile || isAdmin;

  // Check location permissions on mount
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        () => {
          setIsLocationEnabled(true);
          setLocationError(null);
        },
        (error) => {
          setIsLocationEnabled(false);
          switch (error.code) {
            case error.PERMISSION_DENIED:
              setLocationError("Platåtkomst nekad. Aktivera platsdelning för att använda GPS-funktioner.");
              break;
            case error.POSITION_UNAVAILABLE:
              setLocationError("GPS-position ej tillgänglig.");
              break;
            case error.TIMEOUT:
              setLocationError("GPS-begäran timeout.");
              break;
            default:
              setLocationError("Okänt GPS-fel.");
              break;
          }
        },
        { timeout: 10000 }
      );
    } else {
      setLocationError("GPS stöds inte av denna enhet.");
    }
  }, []);

  // Fetch active hunt data
  const { data: activeHunt, isLoading } = useQuery({
    queryKey: ["/api/active-hunt"],
    retry: false,
    enabled: shouldShowPage,
  });

  // Update animal status mutation
  const updateAnimalStatusMutation = useMutation({
    mutationFn: async ({ species, taken }: { species: string; taken: boolean }) => {
      return await apiRequest(`/api/active-hunt/animal-status`, "PUT", {
        species,
        taken,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/active-hunt"] });
      toast({
        title: "Status uppdaterad",
        description: "Djurstatus har uppdaterats",
      });
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: "Kunde inte uppdatera djurstatus",
        variant: "destructive",
      });
    },
  });

  // Get current GPS position
  const getCurrentPosition = (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      });
    });
  };

  // Handle shot position marking
  const handleMarkShotPosition = async () => {
    if (!isLocationEnabled) {
      toast({
        title: "GPS krävs",
        description: "Aktivera platsdelning för att markera skottplats",
        variant: "destructive",
      });
      return;
    }

    try {
      const position = await getCurrentPosition();
      const sessionId = `shot_${Date.now()}`;
      const newSession = {
        id: sessionId,
        sessionNumber: shotSessions.length + 1,
        shotPosition: {
          id: `shot_${Date.now()}`,
          type: 'shot' as const,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          timestamp: new Date(),
          accuracy: position.coords.accuracy,
        },
        timestamp: new Date(),
      };
      
      setShotSessions(prev => [...prev, newSession]);
      
      toast({
        title: "Skottplats markerad",
        description: `GPS-position sparad (${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)})`,
      });
    } catch (error) {
      toast({
        title: "Fel",
        description: "Kunde inte hämta GPS-position för skottplats",
        variant: "destructive",
      });
    }
  };

  // Handle game position marking
  const handleMarkGamePosition = async () => {
    if (!isLocationEnabled) {
      toast({
        title: "GPS krävs",
        description: "Aktivera platsdelning för att markera viltplats",
        variant: "destructive",
      });
      return;
    }

    try {
      const position = await getCurrentPosition();
      const latestSession = shotSessions[shotSessions.length - 1];
      
      if (latestSession && !latestSession.gamePosition) {
        // Add to existing session
        const updatedSession = {
          ...latestSession,
          gamePosition: {
            id: `game_${Date.now()}`,
            type: 'game' as const,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            timestamp: new Date(),
            accuracy: position.coords.accuracy,
          }
        };
        
        setShotSessions(prev => 
          prev.map(session => 
            session.id === latestSession.id ? updatedSession : session
          )
        );
      } else {
        // Create new session with just game position
        const sessionId = `game_${Date.now()}`;
        const newSession = {
          id: sessionId,
          sessionNumber: shotSessions.length + 1,
          gamePosition: {
            id: `game_${Date.now()}`,
            type: 'game' as const,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            timestamp: new Date(),
            accuracy: position.coords.accuracy,
          },
          timestamp: new Date(),
        };
        
        setShotSessions(prev => [...prev, newSession]);
      }
      
      toast({
        title: "Viltplats markerad",
        description: `GPS-position sparad (${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)})`,
      });
    } catch (error) {
      toast({
        title: "Fel",
        description: "Kunde inte hämta GPS-position för viltplats",
        variant: "destructive",
      });
    }
  };

  const handleAnimalCheck = (species: string, isChecked: boolean) => {
    const newChecked = new Set(checkedAnimals);
    if (isChecked) {
      newChecked.add(species);
    } else {
      newChecked.delete(species);
    }
    setCheckedAnimals(newChecked);
    updateAnimalStatusMutation.mutate({ species, taken: isChecked });
  };

  // Initialize checked animals from hunt data
  useEffect(() => {
    if (activeHunt?.allowedAnimals) {
      const takenAnimals = new Set(
        activeHunt.allowedAnimals
          .filter((animal: AllowedAnimal) => animal.taken >= animal.quota)
          .map((animal: AllowedAnimal) => animal.species)
      );
      setCheckedAnimals(takenAnimals);
    }
  }, [activeHunt]);

  if (!shouldShowPage) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardContent className="p-6 text-center">
            <AlertCircle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Endast för mobila enheter</h2>
            <p className="text-gray-600">
              Denna sida är optimerad för mobila enheter under jakt. 
              Använd din telefon för att komma åt jaktfunktionerna.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Target className="h-8 w-8 animate-spin text-orange-500 mx-auto mb-2" />
          <p className="text-gray-600">Laddar jaktinformation...</p>
        </div>
      </div>
    );
  }

  if (!activeHunt) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <Card className="max-w-md mx-auto mt-8">
          <CardContent className="p-6 text-center">
            <AlertCircle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Ingen aktiv jakt</h2>
            <p className="text-gray-600 mb-4">
              Det finns ingen pågående jakt för tillfället.
            </p>
            <Button 
              onClick={() => window.location.href = "/hunt-invitations"}
              className="w-full"
            >
              Skapa ny jakt
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getAnimalDisplayName = (species: string) => {
    const animalNames: Record<string, string> = {
      "älg": "Älg",
      "rådjur": "Rådjur", 
      "vildsvin": "Vildsvin",
      "älgtjur": "Älgtjur",
      "älgko": "Älgko",
      "älgkalv": "Älgkalv",
      "råbock": "Råbock",
      "råget": "Råget",
      "rådkött": "Rådkött",
      "vildsvingalt": "Vildsvingalt",
      "vildsvinsugga": "Vildsvinsugga",
      "kultingar": "Kultingar",
      "björn": "Björn",
      "varg": "Varg",
      "lo": "Lo",
      "järv": "Järv",
      "utter": "Utter",
      "bäver": "Bäver",
      "hare": "Hare",
      "kanin": "Kanin",
      "ekorre": "Ekorre",
      "igelkott": "Igelkott",
      "räv": "Räv",
      "grävling": "Grävling",
      "mård": "Mård",
      "hermelin": "Hermelin",
      "vessla": "Vessla",
      "iller": "Iller",
      "mink": "Mink"
    };
    return animalNames[species] || species.charAt(0).toUpperCase() + species.slice(1);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-md mx-auto space-y-4">
        {/* Hunt Header */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="h-5 w-5 text-orange-500" />
              {activeHunt.title}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Clock className="h-4 w-4" />
              {activeHunt.huntDate} {activeHunt.huntTime}
              {activeHunt.endTime && ` - ${activeHunt.endTime}`}
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Users className="h-4 w-4" />
              {activeHunt.participants} deltagare
            </div>
            <p className="text-sm font-medium">{activeHunt.propertyName}</p>
            {activeHunt.isActive && (
              <Badge className="bg-green-100 text-green-800 border-green-200">
                <CheckCircle className="h-3 w-3 mr-1" />
                Aktiv jakt
              </Badge>
            )}
          </CardContent>
        </Card>

        {/* GPS Location Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-orange-500" />
              GPS-positioner
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {locationError && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm text-amber-800 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  {locationError}
                </p>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={handleMarkShotPosition}
                disabled={!isLocationEnabled}
                className="bg-red-500 hover:bg-red-600 text-white flex items-center gap-2"
              >
                <Crosshair className="h-4 w-4" />
                Skottplats
              </Button>
              
              <Button
                onClick={handleMarkGamePosition}
                disabled={!isLocationEnabled}
                className="bg-green-500 hover:bg-green-600 text-white flex items-center gap-2"
              >
                <Target className="h-4 w-4" />
                Viltplats
              </Button>
            </div>
            
            {shotSessions.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-medium mb-2">Sparade positioner:</p>
                <div className="space-y-2">
                  {shotSessions.map((session) => (
                    <div key={session.id} className="text-xs bg-gray-50 p-2 rounded border">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">Session {session.sessionNumber}</span>
                        <span className="text-gray-500">
                          {new Date(session.timestamp).toLocaleTimeString('sv-SE')}
                        </span>
                      </div>
                      <div className="flex gap-4 mt-1">
                        {session.shotPosition && (
                          <span className="text-red-600">✓ Skott</span>
                        )}
                        {session.gamePosition && (
                          <span className="text-green-600">✓ Vilt</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Allowed Animals */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Tillåtna djur</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeHunt.allowedAnimals?.length > 0 ? (
              activeHunt.allowedAnimals.map((animal: AllowedAnimal) => {
                const isChecked = checkedAnimals.has(animal.species);
                const isQuotaFull = animal.taken >= animal.quota;
                
                return (
                  <div
                    key={animal.species}
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      isChecked || isQuotaFull 
                        ? 'bg-gray-50 border-gray-200' 
                        : 'bg-white border-gray-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={isChecked || isQuotaFull}
                        onCheckedChange={(checked) => 
                          handleAnimalCheck(animal.species, checked as boolean)
                        }
                        disabled={updateAnimalStatusMutation.isPending}
                      />
                      <div>
                        <p className={`font-medium ${
                          isChecked || isQuotaFull ? 'line-through text-gray-500' : ''
                        }`}>
                          {getAnimalDisplayName(animal.species)}
                        </p>
                        {animal.details && (
                          <p className={`text-xs ${
                            isChecked || isQuotaFull ? 'text-gray-400' : 'text-gray-600'
                          }`}>
                            {animal.details}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge 
                        variant={isQuotaFull ? "secondary" : "outline"}
                        className={isQuotaFull ? "bg-red-100 text-red-800" : ""}
                      >
                        {animal.taken}/{animal.quota}
                      </Badge>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6 text-gray-500">
                <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                <p>Inga djur specificerade för denna jakt</p>
              </div>
            )}
          </CardContent>
        </Card>

        {isAdmin && (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-sm text-amber-800">
                <AlertCircle className="h-4 w-4" />
                <span className="font-medium">Admin-vy</span>
              </div>
              <p className="text-xs text-amber-700 mt-1">
                Du ser denna sida som administratör. Vanliga användare ser endast denna vy på mobila enheter.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}