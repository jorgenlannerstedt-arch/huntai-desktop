import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, Download, MapPin, Wifi, WifiOff, Trash2, CheckCircle, Search, Navigation, Send } from 'lucide-react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

interface MapArea {
  id: string;
  name: string;
  size: string;
  downloadProgress?: number;
  isDownloaded: boolean;
  lastUpdated?: string;
}

interface HuntingProperty {
  id: number;
  name: string;
  description?: string;
  hasAccess: boolean;
  pendingRequest: boolean;
  centerLatitude?: number;
  centerLongitude?: number;
}

export default function OfflineMap() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [searchTerm, setSearchTerm] = useState('');
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [searchResults, setSearchResults] = useState<HuntingProperty[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');
  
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

  // Debounced search function
  const performSearch = useCallback(async (term: string) => {
    if (!term.trim() || term.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      console.log('Starting search for:', term.trim());
      
      const response = await fetch('/api/mobile-map-download/search', {
        method: 'POST',
        body: JSON.stringify({ searchTerm: term.trim() }),
        headers: { 
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)'
        }
      });

      console.log('API Response:', response);
      console.log('API Response status:', response?.status, response?.ok);
      
      if (response && response.ok) {
        const data = await response.json();
        console.log('Search response data:', data); // Debug log
        setSearchResults(data.properties || []);
      } else if (response) {
        const errorText = await response.text();
        console.error('Search failed:', response.status, response.statusText, errorText);
        setSearchResults([]);
      } else {
        console.error('No response object received');
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Search error details:', error);
      if (error instanceof Error) {
        console.error('Error message:', error.message);
        console.error('Error stack:', error.stack);
      }
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Search on input change with debounce
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      performSearch(searchTerm);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, performSearch]);

  const handleRequestAccess = async (property: HuntingProperty) => {
    try {
      const response = await apiRequest('/api/mobile-map-download/request', {
        method: 'POST',
        body: JSON.stringify({
          propertyId: property.id,
          message: requestMessage.trim() || `Hej! Jag skulle vilja ha tillgång till kartan för ${property.name} för jakt. Tack!`
        }),
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        toast({
          title: "Förfrågan skickad",
          description: `Din förfrågan för ${property.name} har skickats till jaktledaren.`,
          duration: 4000,
        });
        
        // Update the property in search results to show pending request
        setSearchResults(prev => prev.map(p => 
          p.id === property.id ? { ...p, pendingRequest: true } : p
        ));
        setRequestMessage('');
      } else {
        const errorData = await response.json();
        toast({
          title: "Fel",
          description: errorData.error || "Kunde inte skicka förfrågan.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Request error:', error);
      toast({
        title: "Fel",
        description: "Kunde inte skicka förfrågan. Kontrollera din internetanslutning.",
        variant: "destructive",
      });
    }
  };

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

  // Only show downloaded areas
  const downloadedAreas = filteredAreas.filter(area => area.isDownloaded);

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

      {/* Downloaded Maps - Only Show Bergvik for Now */}
      <div className="p-4 space-y-6">
        <div>
          <h2 className="text-lg font-bold text-white mb-3" style={{ fontFamily: 'Rockwell, serif' }}>
            Nedladdade kartor
          </h2>
          <div className="space-y-3">
            <Card className="bg-white/95 backdrop-blur-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 flex-1">
                    <MapPin className="w-6 h-6 text-blue-600" />
                    <div className="flex-1">
                      <h3 className="font-medium" style={{ fontFamily: 'Rockwell, serif' }}>
                        Bergvik Skogsområde
                      </h3>
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <span>124 MB</span>
                        <span>•</span>
                        <span className="text-green-600 flex items-center space-x-1">
                          <CheckCircle className="w-4 h-4" />
                          <span>Nedladdat 2025-01-24</span>
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      toast({
                        title: "Karta borttagen",
                        description: "Bergvik Skogsområde har tagits bort från enheten.",
                      });
                    }}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Search Results */}
        {searchTerm && (
          console.log('Search term:', searchTerm, 'Results count:', searchResults.length, 'Is searching:', isSearching),
          <div>
            <h2 className="text-lg font-bold text-white mb-3" style={{ fontFamily: 'Rockwell, serif' }}>
              Sökresultat
            </h2>
            {isSearching ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-4"></div>
                <p className="text-white" style={{ fontFamily: 'Rockwell, serif' }}>
                  Söker efter jaktområden...
                </p>
              </div>
            ) : searchResults.length > 0 ? (
              <div className="space-y-3">
                {searchResults.map((property) => {
                  console.log('Rendering property:', property); // Debug log
                  return (
                    <HuntingPropertyCard
                      key={property.id}
                      property={property}
                      onRequestAccess={handleRequestAccess}
                      requestMessage={requestMessage}
                      setRequestMessage={setRequestMessage}
                    />
                  );
                })}
              </div>
            ) : searchTerm.length >= 2 ? (
              <div className="text-center py-8">
                <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-white text-lg" style={{ fontFamily: 'Rockwell, serif' }}>
                  Inga jaktområden hittades
                </p>
                <p className="text-gray-300 text-sm">
                  Prova att söka med ett annat namn
                </p>
              </div>
            ) : null}
          </div>
        )}

        {!searchTerm && (
          <div className="text-center py-8">
            <Search className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-white text-lg" style={{ fontFamily: 'Rockwell, serif' }}>
              Sök efter jaktområden
            </p>
            <p className="text-gray-300 text-sm">
              Skriv namnet på ett jaktområde för att begära tillgång
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// Hunting Property Card Component
interface HuntingPropertyCardProps {
  property: HuntingProperty;
  onRequestAccess: (property: HuntingProperty) => void;
  requestMessage: string;
  setRequestMessage: (message: string) => void;
}

function HuntingPropertyCard({ property, onRequestAccess, requestMessage, setRequestMessage }: HuntingPropertyCardProps) {
  const [showMessageInput, setShowMessageInput] = useState(false);
  const { toast } = useToast();
  
  return (
    <Card className="bg-white/95 backdrop-blur-sm">
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3 flex-1">
              <MapPin className="w-6 h-6 text-blue-600 mt-0.5" />
              <div className="flex-1">
                <h3 className="font-medium" style={{ fontFamily: 'Rockwell, serif' }}>
                  {property.name}
                </h3>
                {property.description && (
                  <p className="text-sm text-gray-600 mt-1">
                    {property.description}
                  </p>
                )}
                <div className="flex items-center space-x-2 text-sm text-gray-500 mt-1">
                  {property.hasAccess ? (
                    <span className="text-green-600 flex items-center space-x-1">
                      <CheckCircle className="w-4 h-4" />
                      <span>Har tillgång</span>
                    </span>
                  ) : property.pendingRequest ? (
                    <span className="text-orange-600">
                      Förfrågan skickad
                    </span>
                  ) : (
                    <span className="text-gray-500">
                      Kräver godkännande
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {!property.hasAccess && !property.pendingRequest && (
            <div className="space-y-2">
              {!showMessageInput ? (
                <Button
                  size="sm"
                  onClick={() => setShowMessageInput(true)}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Skicka förfrågan
                </Button>
              ) : (
                <div className="space-y-2">
                  <textarea
                    placeholder={`Hej! Jag skulle vilja ha tillgång till kartan för ${property.name} för jakt. Tack!`}
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                    className="w-full p-2 text-sm border border-gray-300 rounded-md resize-none"
                    rows={3}
                  />
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      onClick={() => onRequestAccess(property)}
                      className="flex-1 bg-blue-600 hover:bg-blue-700"
                    >
                      <Send className="w-4 h-4 mr-1" />
                      Skicka
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setShowMessageInput(false);
                        setRequestMessage('');
                      }}
                    >
                      Avbryt
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {property.hasAccess && (
            <Button
              size="sm"
              className="w-full bg-green-600 hover:bg-green-700"
              onClick={() => {
                toast({
                  title: "Laddar ned karta",
                  description: `Startar nedladdning av ${property.name}...`,
                });
              }}
            >
              <Download className="w-4 h-4 mr-2" />
              Ladda ned karta
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}