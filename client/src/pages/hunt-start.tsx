import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Target, CheckCircle, AlertCircle, Users, Clock, MapPin, Crosshair, Navigation, Map as MapIcon, Compass, Route } from "lucide-react";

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
  const [showMap, setShowMap] = useState(true);
  const [selectedStand, setSelectedStand] = useState<any>(null);
  const [huntingStands, setHuntingStands] = useState<any[]>([]);
  const [currentPosition, setCurrentPosition] = useState<{lat: number, lng: number} | null>(null);
  const [navigation, setNavigation] = useState<{distance: number, bearing: number, instructions: string} | null>(null);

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

  // Calculate distance between two GPS coordinates
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Calculate bearing between two GPS coordinates
  const calculateBearing = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const y = Math.sin(dLng) * Math.cos(lat2 * Math.PI / 180);
    const x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) -
              Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos(dLng);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  };

  // Get compass direction from bearing
  const getCompassDirection = (bearing: number): string => {
    const directions = ['N', 'NNÖ', 'NÖ', 'ÖNÖ', 'Ö', 'ÖSÖ', 'SÖ', 'SSÖ', 'S', 'SSV', 'SV', 'VSV', 'V', 'VNV', 'NV', 'NNV'];
    return directions[Math.round(bearing / 22.5) % 16];
  };

  // Handle stand selection and navigation
  const handleStandSelection = async (stand: any) => {
    setSelectedStand(stand);
    
    if (currentPosition) {
      const distance = calculateDistance(
        currentPosition.lat, currentPosition.lng,
        stand.latitude, stand.longitude
      );
      const bearing = calculateBearing(
        currentPosition.lat, currentPosition.lng,
        stand.latitude, stand.longitude
      );
      const direction = getCompassDirection(bearing);
      
      setNavigation({
        distance: distance * 1000, // Convert to meters
        bearing,
        instructions: `Gå ${direction} (${Math.round(bearing)}°) i ${distance > 1 ? `${distance.toFixed(1)} km` : `${Math.round(distance * 1000)} m`}`
      });
    }

    toast({
      title: "Pass valt",
      description: `Du har valt ${stand.name}. Navigation aktiverad.`,
    });
  };

  // Start navigation to selected stand
  const startNavigation = () => {
    if (!selectedStand || !currentPosition) return;
    
    // Update current position continuously for navigation
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const newPos = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setCurrentPosition(newPos);
        
        // Recalculate navigation
        const distance = calculateDistance(
          newPos.lat, newPos.lng,
          selectedStand.latitude, selectedStand.longitude
        );
        const bearing = calculateBearing(
          newPos.lat, newPos.lng,
          selectedStand.latitude, selectedStand.longitude
        );
        const direction = getCompassDirection(bearing);
        
        setNavigation({
          distance: distance * 1000,
          bearing,
          instructions: `Gå ${direction} (${Math.round(bearing)}°) i ${distance > 1 ? `${distance.toFixed(1)} km` : `${Math.round(distance * 1000)} m`}`
        });
      },
      (error) => console.error('Navigation error:', error),
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 1000 }
    );

    // Store watch ID for cleanup
    (window as any).navigationWatchId = watchId;
  };

  // Stop navigation
  const stopNavigation = () => {
    if ((window as any).navigationWatchId) {
      navigator.geolocation.clearWatch((window as any).navigationWatchId);
      delete (window as any).navigationWatchId;
    }
    setNavigation(null);
    setSelectedStand(null);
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
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-md mx-auto">
        {/* Simple Header */}
        <div className="bg-orange-500 p-3 flex items-center justify-between">
          <h1 className="text-lg font-bold text-white">{activeHunt.title}</h1>
          <button
            onClick={() => window.location.href = `/hunt-invitations/${activeHunt.id}/edit`}
            className="bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded text-sm flex items-center gap-1"
          >
            <AlertCircle className="h-4 w-4" />
            Redigera
          </button>
        </div>

        {/* Full-Width Interactive Map */}
        <div className="relative">
          {locationError && (
            <div className="absolute top-4 left-4 right-4 z-10 p-3 bg-red-500 rounded-lg">
              <p className="text-sm text-white flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                {locationError}
              </p>
            </div>
          )}
          
          {/* Map View */}
          <div className="bg-gradient-to-br from-green-700 via-green-800 to-green-900 h-64 flex items-center justify-center relative overflow-hidden">
            {/* Map background pattern */}
            <div className="absolute inset-0 opacity-20">
              <div className="grid grid-cols-8 grid-rows-8 h-full">
                {Array.from({ length: 64 }).map((_, i) => (
                  <div key={i} className="border border-green-600/30"></div>
                ))}
              </div>
            </div>
            

            
            {/* Current Position Marker */}
            {currentPosition && (
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20">
                <div className="relative">
                  <div className="w-3 h-3 bg-blue-500 rounded-full border-2 border-white animate-pulse"></div>
                  <div className="absolute -top-1 -left-1 w-5 h-5 border-2 border-blue-400 rounded-full animate-ping"></div>
                </div>
              </div>
            )}
            
            {/* Stand Markers */}
            {huntingStands.map((stand, index) => (
              <div
                key={stand.id}
                className="absolute w-6 h-6 transform -translate-x-1/2 -translate-y-1/2 cursor-pointer z-15"
                style={{
                  left: `${20 + (index % 3) * 30}%`,
                  top: `${25 + Math.floor(index / 3) * 25}%`
                }}
                onClick={() => handleStandSelection(stand)}
              >
                <div className={`w-full h-full rounded-full border-2 flex items-center justify-center text-xs font-bold ${
                  selectedStand?.id === stand.id
                    ? 'bg-orange-500 border-white text-white'
                    : 'bg-blue-600 border-white text-white hover:bg-blue-500'
                }`}>
                  {index + 1}
                </div>
              </div>
            ))}
            
            {currentPosition && (
              <div className="absolute bottom-2 left-2 bg-black/50 rounded px-2 py-1">
                <p className="text-xs text-white">
                  {currentPosition.lat.toFixed(4)}, {currentPosition.lng.toFixed(4)}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Stand Selection */}
        <div className="p-4 bg-gray-800">
          <p className="text-white font-medium mb-3">Välj ditt pass:</p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 1, name: "Pass A", standType: "Torn", latitude: 59.3293, longitude: 18.0686 },
              { id: 2, name: "Pass B", standType: "Markpass", latitude: 59.3395, longitude: 18.0785 },
              { id: 3, name: "Pass C", standType: "Drivpass", latitude: 59.3195, longitude: 18.0586 },
              { id: 4, name: "Pass D", standType: "Torn", latitude: 59.3495, longitude: 18.0486 }
            ].map((stand) => (
              <button
                key={stand.id}
                onClick={() => handleStandSelection(stand)}
                className={`p-4 rounded-lg border-2 text-left transition-all ${
                  selectedStand?.id === stand.id
                    ? 'border-orange-500 bg-orange-500/20 text-white shadow-lg'
                    : 'border-gray-600 bg-gray-700 text-gray-300 hover:border-gray-500'
                }`}
              >
                <div className="font-bold text-base">{stand.name}</div>
                <div className="text-sm opacity-75 mt-1">{stand.standType}</div>
                {currentPosition && (
                  <div className="text-sm text-orange-400 mt-2 font-medium">
                    {Math.round(calculateDistance(
                      currentPosition.lat, currentPosition.lng,
                      stand.latitude, stand.longitude
                    ) * 1000)}m bort
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Active Navigation */}
        {selectedStand && navigation && (
          <div className="bg-blue-600 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Navigation className="h-5 w-5 text-white" />
              <span className="font-bold text-white">Navigation till {selectedStand.name}</span>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-white">
                  {navigation.distance > 1000 
                    ? `${(navigation.distance / 1000).toFixed(1)} km`
                    : `${Math.round(navigation.distance)} m`
                  }
                </div>
                <div className="text-blue-200 text-xs">Avstånd</div>
              </div>
              
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 text-white">
                  <Compass className="h-5 w-5" />
                  <span className="text-2xl font-bold">{getCompassDirection(navigation.bearing)}</span>
                </div>
                <div className="text-blue-200 text-xs">Riktning</div>
              </div>
            </div>
            
            <div className="bg-white/10 rounded-lg p-3 mb-4 text-center">
              <p className="text-sm font-medium text-white">{navigation.instructions}</p>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={startNavigation}
                className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg font-medium flex items-center justify-center gap-2"
              >
                <Route className="h-4 w-4" />
                Starta navigation
              </button>
              <button
                onClick={stopNavigation}
                className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg font-medium"
              >
                Avsluta
              </button>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="p-4 bg-gray-800">
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleMarkShotPosition}
              disabled={!isLocationEnabled}
              className="bg-red-500 hover:bg-red-600 disabled:bg-gray-600 text-white py-3 px-4 rounded-lg font-medium flex items-center justify-center gap-2"
            >
              <Crosshair className="h-5 w-5" />
              Skottplats
            </button>
            
            <button
              onClick={handleMarkGamePosition}
              disabled={!isLocationEnabled}
              className="bg-green-500 hover:bg-green-600 disabled:bg-gray-600 text-white py-3 px-4 rounded-lg font-medium flex items-center justify-center gap-2"
            >
              <Target className="h-5 w-5" />
              Viltplats
            </button>
          </div>
          
          {shotSessions.length > 0 && (
            <div className="mt-4">
              <p className="text-white font-medium mb-2">Sparade positioner:</p>
              <div className="space-y-2">
                {shotSessions.map((session) => (
                  <div key={session.id} className="bg-gray-700 p-2 rounded border border-gray-600">
                    <div className="flex justify-between items-center">
                      <span className="text-white font-medium text-sm">Session {session.sessionNumber}</span>
                      <span className="text-gray-400 text-xs">
                        {new Date(session.timestamp).toLocaleTimeString('sv-SE')}
                      </span>
                    </div>
                    <div className="flex gap-4 mt-1">
                      {session.shotPosition && (
                        <span className="text-red-400 text-xs">✓ Skott</span>
                      )}
                      {session.gamePosition && (
                        <span className="text-green-400 text-xs">✓ Vilt</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>



        {/* Allowed Animals */}
        <div className="p-4 bg-gray-800">
          <h3 className="text-white font-bold mb-3 flex items-center gap-2">
            <Target className="h-5 w-5 text-orange-500" />
            Tillåtna djur
          </h3>
          
          {activeHunt.allowedAnimals?.length > 0 ? (
            <div className="space-y-2">
              {activeHunt.allowedAnimals.map((animal: AllowedAnimal) => {
                const isChecked = checkedAnimals.has(animal.species);
                const isQuotaFull = animal.taken >= animal.quota;
                
                return (
                  <div
                    key={animal.species}
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      isChecked || isQuotaFull 
                        ? 'bg-gray-600 border-gray-500' 
                        : 'bg-gray-700 border-gray-600'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isChecked || isQuotaFull}
                        onChange={(e) => handleAnimalCheck(animal.species, e.target.checked)}
                        disabled={updateAnimalStatusMutation.isPending}
                        className="w-4 h-4 text-orange-500 bg-gray-100 border-gray-300 rounded focus:ring-orange-500"
                      />
                      <div>
                        <p className={`font-medium text-white ${
                          isChecked || isQuotaFull ? 'line-through opacity-50' : ''
                        }`}>
                          {getAnimalDisplayName(animal.species)}
                        </p>
                        {animal.details && (
                          <p className={`text-xs text-gray-300 ${
                            isChecked || isQuotaFull ? 'opacity-50' : ''
                          }`}>
                            {animal.details}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className={`px-2 py-1 rounded text-xs font-medium ${
                      isQuotaFull ? 'bg-red-500 text-white' : 'bg-gray-600 text-gray-300'
                    }`}>
                      {animal.taken}/{animal.quota}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-6 text-gray-400">
              <AlertCircle className="h-8 w-8 mx-auto mb-2" />
              <p>Inga djur specificerade för denna jakt</p>
            </div>
          )}
        </div>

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