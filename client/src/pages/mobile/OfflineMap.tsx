import { useState, useEffect } from 'react';
import { ChevronLeft, Download, MapPin, Wifi, WifiOff, Trash2, CheckCircle } from 'lucide-react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';

interface MapArea {
  id: string;
  name: string;
  size: string;
  downloadProgress?: number;
  isDownloaded: boolean;
  lastUpdated?: string;
}

export default function OfflineMap() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  const [availableAreas] = useState<MapArea[]>([
    {
      id: 'bergvik',
      name: 'Bergvik Skogsområde',
      size: '124 MB',
      isDownloaded: true,
      lastUpdated: '2025-01-24'
    },
    {
      id: 'osthammar',
      name: 'Östhammar Kommun',
      size: '89 MB',
      isDownloaded: false
    },
    {
      id: 'uppsala',
      name: 'Uppsala Län',
      size: '312 MB',
      isDownloaded: false
    },
    {
      id: 'gaevle',
      name: 'Gävle Skogstrakt',
      size: '156 MB',
      isDownloaded: false
    }
  ]);

  const [downloadingAreas, setDownloadingAreas] = useState<Set<string>>(new Set());

  useEffect(() => {
    const handleOnlineStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', handleOnlineStatus);
    window.addEventListener('offline', handleOnlineStatus);
    return () => {
      window.removeEventListener('online', handleOnlineStatus);
      window.removeEventListener('offline', handleOnlineStatus);
    };
  }, []);

  const handleDownload = (area: MapArea) => {
    if (!isOnline) {
      toast({
        title: "Ingen internetanslutning",
        description: "Anslut till internet för att ladda ned kartor.",
        variant: "destructive"
      });
      return;
    }

    setDownloadingAreas(prev => new Set(prev).add(area.id));
    
    // Simulate download progress
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 15;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        setDownloadingAreas(prev => {
          const newSet = new Set(prev);
          newSet.delete(area.id);
          return newSet;
        });
        toast({
          title: "Nedladdning klar",
          description: `${area.name} är nu tillgänglig offline.`,
        });
      }
    }, 500);
  };

  const handleDelete = (area: MapArea) => {
    toast({
      title: "Karta borttagen",
      description: `${area.name} har tagits bort från enheten.`,
    });
  };

  const totalDownloaded = availableAreas.filter(a => a.isDownloaded).length;
  const totalSize = availableAreas
    .filter(a => a.isDownloaded)
    .reduce((sum, a) => sum + parseInt(a.size), 0);

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-900 to-blue-700">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-sm px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setLocation('/navigate-to-stand')}
          className="flex items-center space-x-2 text-white hover:text-gray-200 transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
          <span style={{ fontFamily: 'Rockwell, serif' }}>Tillbaka</span>
        </button>
        <h1 className="text-lg font-bold text-white" style={{ fontFamily: 'Rockwell, serif' }}>
          Off-line kartor
        </h1>
        <div className="w-16"></div>
      </div>

      {/* Status */}
      <div className="p-4">
        <Card className="bg-white/95 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {isOnline ? (
                  <Wifi className="w-6 h-6 text-green-600" />
                ) : (
                  <WifiOff className="w-6 h-6 text-red-600" />
                )}
                <div>
                  <p className="font-medium" style={{ fontFamily: 'Rockwell, serif' }}>
                    {isOnline ? 'Online' : 'Offline'}
                  </p>
                  <p className="text-sm text-gray-600">
                    {totalDownloaded} kartor nedladdade • {totalSize} MB
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Available Maps */}
      <div className="p-4 space-y-4">
        <h2 className="text-lg font-bold text-white mb-4" style={{ fontFamily: 'Rockwell, serif' }}>
          Tillgängliga kartområden
        </h2>

        {availableAreas.map((area) => (
          <Card key={area.id} className="bg-white/95 backdrop-blur-sm">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 flex-1">
                  <MapPin className="w-6 h-6 text-blue-600" />
                  <div className="flex-1">
                    <h3 className="font-medium" style={{ fontFamily: 'Rockwell, serif' }}>
                      {area.name}
                    </h3>
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <span>{area.size}</span>
                      {area.isDownloaded && (
                        <>
                          <span>•</span>
                          <span className="text-green-600 flex items-center space-x-1">
                            <CheckCircle className="w-4 h-4" />
                            <span>Nedladdat {area.lastUpdated}</span>
                          </span>
                        </>
                      )}
                    </div>
                    
                    {downloadingAreas.has(area.id) && (
                      <div className="mt-2">
                        <Progress value={Math.random() * 100} className="h-2" />
                        <p className="text-xs text-gray-500 mt-1">Laddar ned...</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {area.isDownloaded ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(area)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handleDownload(area)}
                      disabled={!isOnline || downloadingAreas.has(area.id)}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Download className="w-4 h-4 mr-1" />
                      Ladda ned
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Info */}
      <div className="p-4">
        <Card className="bg-white/90 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="space-y-2 text-sm text-gray-700">
              <p className="font-medium">ℹ️ Information om offline-kartor:</p>
              <ul className="space-y-1 ml-4">
                <li>• Kartor uppdateras automatiskt när du är online</li>
                <li>• GPS-navigation fungerar även offline</li>
                <li>• Satellitbilder inkluderas i nedladdningen</li>
                <li>• Jaktpass och områden finns tillgängliga offline</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}