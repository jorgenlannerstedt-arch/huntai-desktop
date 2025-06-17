import { useState } from 'react';
import { useHuntingMode } from '@/contexts/HuntingModeContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Target, MapPin, X, Clock, Crosshair, Eye, Trash2 } from 'lucide-react';

interface ShotDialogProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId?: string;
}

export default function ShotDialog({ isOpen, onClose, sessionId }: ShotDialogProps) {
  const { 
    shotSessions, 
    addPositionToSession, 
    clearAllSessions, 
    removeSession,
    isLocationEnabled,
    locationError 
  } = useHuntingMode();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState<'shot' | 'game' | null>(null);

  const currentSession = sessionId ? shotSessions.find(s => s.id === sessionId) : null;

  const handleMarkPosition = async (type: 'shot' | 'game') => {
    if (!sessionId) return;
    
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
      await addPositionToSession(sessionId, type);
      toast({
        title: `${type === 'shot' ? 'Skottplats' : 'Viltplats'} markerad`,
        description: `Position sparad med GPS-koordinater för Skott ${currentSession?.sessionNumber}`,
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

  const handleDeleteSession = (sessionToDelete: string) => {
    removeSession(sessionToDelete);
    toast({
      title: "Skott borttaget",
      description: "Skott-sessionen har tagits bort",
    });
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-orange-600" />
            {currentSession ? `Skott ${currentSession.sessionNumber}` : 'Skottmarkering'}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {!isLocationEnabled && (
            <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
              {locationError}
            </div>
          )}
          
          {currentSession && (
            <div className="space-y-4">
              {/* Action buttons */}
              <div className="grid grid-cols-2 gap-3">
                <Button
                  onClick={() => handleMarkPosition('shot')}
                  disabled={!isLocationEnabled || isLoading === 'shot' || !!currentSession.shotPosition}
                  className="bg-red-600 hover:bg-red-700 text-white h-12 text-sm font-medium"
                >
                  <Crosshair className="h-5 w-5 mr-2" />
                  {isLoading === 'shot' ? 'Markerar...' : 
                   currentSession.shotPosition ? 'Skottplats markerad' : 'Markera skottplats'}
                </Button>
                
                <Button
                  onClick={() => handleMarkPosition('game')}
                  disabled={!isLocationEnabled || isLoading === 'game' || !!currentSession.gamePosition}
                  className="bg-green-600 hover:bg-green-700 text-white h-12 text-sm font-medium"
                >
                  <Eye className="h-5 w-5 mr-2" />
                  {isLoading === 'game' ? 'Markerar...' : 
                   currentSession.gamePosition ? 'Viltplats markerad' : 'Markera vilt'}
                </Button>
              </div>

              {/* Position status */}
              <div className="space-y-2">
                {currentSession.shotPosition && (
                  <div className="flex items-center gap-2 text-sm bg-red-50 p-2 rounded">
                    <Crosshair className="h-4 w-4 text-red-600" />
                    <span className="text-red-700">Skottplats markerad</span>
                    <span className="text-gray-500 ml-auto">
                      {currentSession.shotPosition.timestamp.toLocaleTimeString('sv-SE', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </span>
                  </div>
                )}
                
                {currentSession.gamePosition && (
                  <div className="flex items-center gap-2 text-sm bg-green-50 p-2 rounded">
                    <Eye className="h-4 w-4 text-green-600" />
                    <span className="text-green-700">Viltplats markerad</span>
                    <span className="text-gray-500 ml-auto">
                      {currentSession.gamePosition.timestamp.toLocaleTimeString('sv-SE', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* All sessions summary */}
          {shotSessions.length > 0 && (
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-700">
                  Alla skott ({shotSessions.length})
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearAllSessions}
                  className="text-red-600 hover:text-red-700 text-xs"
                >
                  Rensa alla
                </Button>
              </div>
              
              <div className="max-h-32 overflow-y-auto space-y-1">
                {shotSessions.map((session) => (
                  <div
                    key={session.id}
                    className="flex items-center justify-between bg-gray-50 p-2 rounded text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        Skott {session.sessionNumber}
                      </Badge>
                      <span className="text-gray-600">
                        {session.timestamp.toLocaleTimeString('sv-SE', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>
                      <div className="flex gap-1">
                        {session.shotPosition && (
                          <Badge className="bg-red-100 text-red-700 text-xs">S</Badge>
                        )}
                        {session.gamePosition && (
                          <Badge className="bg-green-100 text-green-700 text-xs">V</Badge>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteSession(session.id)}
                      className="text-red-500 hover:text-red-700 h-6 w-6 p-0"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button
            onClick={onClose}
            variant="outline"
            className="w-full"
          >
            Stäng
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}