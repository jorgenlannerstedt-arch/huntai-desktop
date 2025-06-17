import { useState } from 'react';
import { useHuntingMode } from '@/contexts/HuntingModeContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Target, MapPin, X, Clock, Crosshair, Eye } from 'lucide-react';

export default function HuntingModeOverlay() {
  const { 
    isHuntingMode, 
    toggleHuntingMode, 
    positions, 
    addPosition, 
    clearPositions, 
    removePosition,
    isLocationEnabled,
    locationError 
  } = useHuntingMode();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState<'shot' | 'game' | null>(null);

  const handleMarkPosition = async (type: 'shot' | 'game') => {
    if (!isLocationEnabled) {
      toast({
        title: "GPS ej tillgänglig",
        description: locationError || "Aktivera GPS för att markera position",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(type);
    try {
      await addPosition(type);
      toast({
        title: `${type === 'shot' ? 'Skottplats' : 'Viltplats'} markerad`,
        description: `Position ${positions.length + 1} sparad med GPS-koordinater`,
      });
    } catch (error) {
      toast({
        title: "GPS-fel",
        description: "Kunde inte hämta position. Försök igen.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(null);
    }
  };

  if (!isHuntingMode) return null;

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      {/* Orange border frame */}
      <div className="absolute inset-0 border-4 border-orange-500 pointer-events-none" />
      
      {/* Hunting mode indicator */}
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 pointer-events-auto">
        <Badge className="bg-orange-500 text-white px-4 py-2 text-lg font-bold">
          <Target className="h-5 w-5 mr-2" />
          JAKTLÄGE AKTIVT
        </Badge>
      </div>

      {/* Main control panel */}
      <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 pointer-events-auto">
        <Card className="bg-white/95 backdrop-blur-sm shadow-2xl border-2 border-orange-500">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg text-orange-600">Snabbmarkering</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleHuntingMode}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isLocationEnabled && (
              <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                {locationError}
              </div>
            )}
            
            {/* Action buttons */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={() => handleMarkPosition('shot')}
                disabled={!isLocationEnabled || isLoading === 'shot'}
                className="bg-red-600 hover:bg-red-700 text-white h-12 text-sm font-medium"
              >
                <Crosshair className="h-5 w-5 mr-2" />
                {isLoading === 'shot' ? 'Markerar...' : 'Markera skottplats'}
              </Button>
              
              <Button
                onClick={() => handleMarkPosition('game')}
                disabled={!isLocationEnabled || isLoading === 'game'}
                className="bg-green-600 hover:bg-green-700 text-white h-12 text-sm font-medium"
              >
                <Eye className="h-5 w-5 mr-2" />
                {isLoading === 'game' ? 'Markerar...' : 'Markera vilt'}
              </Button>
            </div>

            {/* Position summary */}
            {positions.length > 0 && (
              <div className="border-t pt-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">
                    Sparade positioner ({positions.length})
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearPositions}
                    className="text-red-600 hover:text-red-700 text-xs"
                  >
                    Rensa alla
                  </Button>
                </div>
                
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {positions.map((position) => (
                    <div
                      key={position.id}
                      className="flex items-center justify-between bg-gray-50 p-2 rounded text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          #{position.sequenceNumber}
                        </Badge>
                        <span className={position.type === 'shot' ? 'text-red-600' : 'text-green-600'}>
                          {position.type === 'shot' ? 'Skott' : 'Vilt'}
                        </span>
                        <span className="text-gray-500">
                          {position.timestamp.toLocaleTimeString('sv-SE', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removePosition(position.id)}
                        className="text-red-500 hover:text-red-700 h-6 w-6 p-0"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}