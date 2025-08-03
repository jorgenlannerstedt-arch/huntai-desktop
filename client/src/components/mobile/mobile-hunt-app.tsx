import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  MapPin, 
  Users, 
  MessageCircle, 
  Target, 
  Navigation,
  Wifi,
  WifiOff,
  Battery,
  Clock,
  Map
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface MobileHuntAppProps {
  huntId: string;
  userId: string;
}

export default function MobileHuntApp({ huntId, userId }: MobileHuntAppProps) {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [gpsStatus, setGpsStatus] = useState<'active' | 'searching' | 'inactive'>('searching');
  const [currentPosition, setCurrentPosition] = useState<{lat: number, lng: number} | null>(null);
  const { toast } = useToast();

  // Monitor online/offline status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // GPS tracking
  useEffect(() => {
    if (navigator.geolocation) {
      setGpsStatus('searching');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentPosition({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          setGpsStatus('active');
        },
        (error) => {
          console.error('GPS error:', error);
          setGpsStatus('inactive');
          toast({
            title: "GPS otillgänglig",
            description: "Kunde inte hämta din position",
            variant: "destructive"
          });
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  }, [toast]);

  const { data: huntData = {} } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}`],
    enabled: !!huntId,
  });

  const { data: myAssignments = {} } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}/my-assignments`],
    enabled: !!huntId,
  });

  const { data: activeHunters = [] } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}/active-hunters`],
    enabled: !!huntId,
    refetchInterval: 5000, // Update every 5 seconds
  });

  const { data: huntingDayStatus = {} } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}/hunting-day-status`],
    enabled: !!huntId,
  });

  return (
    <div className="min-h-screen bg-sage">
      {/* Offline Banner */}
      {!isOnline && (
        <div className="bg-yellow-100 border-b border-yellow-200 p-3">
          <div className="flex items-center justify-center gap-2 text-yellow-800">
            <WifiOff className="h-4 w-4" />
            <span className="text-sm font-medium">Offline-läge aktiv</span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                {huntData?.title || "Aktiv jakt"}
              </h1>
              <p className="text-sm text-gray-600">
                {huntData?.property?.name || "Jaktområde"}
                {huntingDayStatus?.totalDays > 1 && (
                  <span className="ml-2">
                    • Dag {huntingDayStatus.currentDay}/{huntingDayStatus.totalDays}
                    {huntingDayStatus.currentDayStatus === 'inactive' && (
                      <span className="text-orange-600 font-medium"> (Ej jaktdag)</span>
                    )}
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <GPSStatusIndicator status={gpsStatus} />
              <Badge variant={isOnline ? "default" : "secondary"}>
                {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4 space-y-4">
        {/* Current Assignment */}
        {myAssignments?.current && (
          <Card className="border-green-200 bg-green-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                  <Target className="h-6 w-6 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">Aktuellt pass</p>
                  <p className="text-lg font-bold text-green-700">
                    {myAssignments.current.standName}
                  </p>
                  <p className="text-sm text-gray-600">
                    {myAssignments.current.description}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Button className="h-16 bg-orange-500 hover:bg-orange-600">
            <div className="flex flex-col items-center gap-1">
              <Map className="h-5 w-5" />
              <span className="text-sm">Karta</span>
            </div>
          </Button>
          <Button variant="outline" className="h-16">
            <div className="flex flex-col items-center gap-1">
              <MessageCircle className="h-5 w-5" />
              <span className="text-sm">Chatt</span>
            </div>
          </Button>
        </div>

        {/* Active Hunters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900">Aktiva jägare</h3>
              <Badge variant="outline">
                <Users className="h-3 w-3 mr-1" />
                {activeHunters?.length || 0}
              </Badge>
            </div>
            <div className="space-y-2">
              {activeHunters?.map((hunter: any) => (
                <HunterStatusCard key={hunter.id} hunter={hunter} />
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Next Assignment */}
        {myAssignments?.next && (
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center">
                  <Navigation className="h-6 w-6 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">Nästa pass</p>
                  <p className="text-lg font-bold text-orange-700">
                    {myAssignments.next.standName}
                  </p>
                  <p className="text-sm text-gray-600">
                    {myAssignments.next.time}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
        <div className="grid grid-cols-3 gap-2">
          <Button variant="ghost" className="h-12">
            <div className="flex flex-col items-center gap-1">
              <MapPin className="h-5 w-5" />
              <span className="text-xs">Position</span>
            </div>
          </Button>
          <Button variant="ghost" className="h-12">
            <div className="flex flex-col items-center gap-1">
              <MessageCircle className="h-5 w-5" />
              <span className="text-xs">Chatt</span>
            </div>
          </Button>
          <Button variant="ghost" className="h-12">
            <div className="flex flex-col items-center gap-1">
              <Clock className="h-5 w-5" />
              <span className="text-xs">Tider</span>
            </div>
          </Button>
        </div>
      </div>
    </div>
  );
}

// GPS Status Indicator Component
function GPSStatusIndicator({ status }: { status: 'active' | 'searching' | 'inactive' }) {
  const statusConfig = {
    active: { color: 'bg-green-500', text: 'GPS Aktiv' },
    searching: { color: 'bg-yellow-500', text: 'Söker GPS' },
    inactive: { color: 'bg-red-500', text: 'GPS Inaktiv' }
  };

  const config = statusConfig[status];

  return (
    <div className="flex items-center gap-2">
      <div className={`w-2 h-2 rounded-full ${config.color}`} />
      <span className="text-xs text-gray-600">{config.text}</span>
    </div>
  );
}

// Hunter Status Card Component
function HunterStatusCard({ hunter }: { hunter: any }) {
  return (
    <div className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
      <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
        <span className="text-sm font-semibold text-gray-600">
          {hunter.name.charAt(0).toUpperCase()}
        </span>
      </div>
      <div className="flex-1">
        <p className="font-medium text-gray-900">{hunter.name}</p>
        <p className="text-sm text-gray-600">
          {hunter.currentStand || "Ingen position"}
        </p>
      </div>
      <div className="flex items-center gap-1">
        <div className={`w-2 h-2 rounded-full ${hunter.isOnline ? 'bg-green-500' : 'bg-gray-400'}`} />
        <span className="text-xs text-gray-500">
          {hunter.isOnline ? 'Online' : 'Offline'}
        </span>
      </div>
    </div>
  );
}