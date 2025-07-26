import { useState, useEffect } from 'react';
import { ChevronLeft, Download, MapPin, Wifi, WifiOff, Trash2, CheckCircle, Search, Navigation } from 'lucide-react';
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
  const [searchTerm, setSearchTerm] = useState('');
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  
  const [availableAreas] = useState<MapArea[]>([
    // Recommended based on current hunt location
    {
      id: 'bergvik',
      name: 'Bergvik Skogsområde',
      size: '124 MB',
      isDownloaded: true,
      lastUpdated: '2025-01-24'
    },
    // Nearby hunting areas
    {
      id: 'osthammar',
      name: 'Östhammar Kommun',
      size: '89 MB',
      isDownloaded: false
    },
    {
      id: 'forsmark',
      name: 'Forsmark Naturreservat',
      size: '67 MB',
      isDownloaded: false
    },
    {
      id: 'hargshamn',
      name: 'Hargshamn Skogstrakt',
      size: '43 MB',
      isDownloaded: false
    },
    // Regional areas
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
    },
    {
      id: 'sandviken',
      name: 'Sandviken Jaktområde',
      size: '78 MB',
      isDownloaded: false
    },
    {
      id: 'soederhamn',
      name: 'Söderhamn Skogsmark',
      size: '134 MB',
      isDownloaded: false
    }
  ]);

  const [downloadingAreas, setDownloadingAreas] = useState<Set<string>>(new Set());

  // Get user location for location-based suggestions
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.log('Location access denied or failed:', error);
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        }
      );
    }
  }, []);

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

  // Filter areas based on search term
  const filteredAreas = availableAreas.filter(area =>
    area.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Separate areas by distance/relevance (mock distance calculation for now)
  const getAreaDistance = (area: MapArea) => {
    // Mock distance calculation - in real app would use GPS coordinates
    const distances: {[key: string]: number} = {
      'bergvik': 0, // Current hunt location
      'osthammar': 12,
      'forsmark': 18,
      'hargshamn': 25,
      'uppsala': 45,
      'gaevle': 67,
      'sandviken': 89,
      'soederhamn': 102
    };
    return distances[area.id] || 999;
  };

  const nearbyAreas = filteredAreas
    .filter(area => getAreaDistance(area) <= 30)
    .sort((a, b) => getAreaDistance(a) - getAreaDistance(b));
  
  const regionalAreas = filteredAreas
    .filter(area => getAreaDistance(area) > 30)
    .sort((a, b) => getAreaDistance(a) - getAreaDistance(b));

  const totalDownloaded = availableAreas.filter(a => a.isDownloaded).length;
  const totalSize = availableAreas
    .filter(a => a.isDownloaded)
    .reduce((sum, a) => sum + parseInt(a.size), 0);

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#8a8a8a' }}>
      {/* Header with chevron left and title */}
      <div className="px-4 pt-6 pb-4 flex items-center">
        <button
          onClick={() => setLocation('/navigate-to-stand?menu=open')}
          className="text-white hover:text-gray-200 transition-colors mr-3"
        >
          <ChevronLeft className="w-7 h-7" />
        </button>
        <h1 className="text-white text-lg font-medium">Ladda ned Off-line karta</h1>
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
              {userLocation && (
                <Navigation className="w-5 h-5 text-blue-600" />
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="px-4 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Sök efter jaktområde..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-black"
          />
        </div>
      </div>

      {/* Available Maps */}
      <div className="p-4 space-y-6">
        {/* Current Hunt Area - Always at top */}
        {nearbyAreas.filter(area => area.id === 'bergvik').length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-white mb-3" style={{ fontFamily: 'Rockwell, serif' }}>
              Aktuellt jaktområde
            </h2>
            {nearbyAreas.filter(area => area.id === 'bergvik').map((area) => (
              <MapAreaCard 
                key={area.id} 
                area={area} 
                distance={getAreaDistance(area)}
                onDownload={handleDownload}
                onDelete={handleDelete}
                isDownloading={downloadingAreas.has(area.id)}
                isRecommended={true}
              />
            ))}
          </div>
        )}

        {/* Nearby Areas */}
        {nearbyAreas.filter(area => area.id !== 'bergvik').length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-white mb-3" style={{ fontFamily: 'Rockwell, serif' }}>
              Närliggande områden
            </h2>
            <div className="space-y-3">
              {nearbyAreas.filter(area => area.id !== 'bergvik').map((area) => (
                <MapAreaCard 
                  key={area.id} 
                  area={area} 
                  distance={getAreaDistance(area)}
                  onDownload={handleDownload}
                  onDelete={handleDelete}
                  isDownloading={downloadingAreas.has(area.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Regional Areas */}
        {regionalAreas.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-white mb-3" style={{ fontFamily: 'Rockwell, serif' }}>
              Regionala områden
            </h2>
            <div className="space-y-3">
              {regionalAreas.map((area) => (
                <MapAreaCard 
                  key={area.id} 
                  area={area} 
                  distance={getAreaDistance(area)}
                  onDownload={handleDownload}
                  onDelete={handleDelete}
                  isDownloading={downloadingAreas.has(area.id)}
                />
              ))}
            </div>
          </div>
        )}

        {/* No results */}
        {filteredAreas.length === 0 && (
          <div className="text-center py-8">
            <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-white text-lg" style={{ fontFamily: 'Rockwell, serif' }}>
              Inga områden hittades
            </p>
            <p className="text-gray-300 text-sm">Prova att söka efter ett annat område</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Map Area Card Component
interface MapAreaCardProps {
  area: MapArea;
  distance: number;
  onDownload: (area: MapArea) => void;
  onDelete: (area: MapArea) => void;
  isDownloading: boolean;
  isRecommended?: boolean;
}

function MapAreaCard({ area, distance, onDownload, onDelete, isDownloading, isRecommended }: MapAreaCardProps) {
  return (
    <Card className={`bg-white/95 backdrop-blur-sm ${isRecommended ? 'ring-2 ring-orange-400' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 flex-1">
            <MapPin className={`w-6 h-6 ${isRecommended ? 'text-orange-600' : 'text-blue-600'}`} />
            <div className="flex-1">
              <h3 className="font-medium" style={{ fontFamily: 'Rockwell, serif' }}>
                {area.name}
              </h3>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <span>{area.size}</span>
                {distance > 0 && (
                  <>
                    <span>•</span>
                    <span>{distance} km bort</span>
                  </>
                )}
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
              
              {isDownloading && (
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
                onClick={() => onDelete(area)}
                className="text-red-600 hover:text-red-700"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => onDownload(area)}
                disabled={isDownloading}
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
  );
}