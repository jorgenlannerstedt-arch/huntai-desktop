import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Compass, MapPin, Users, Navigation, Car, Clock, Phone, CheckCircle, Circle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface ActiveHunt {
  id: number;
  title: string;
  huntDate: string;
  startTime: string;
  endTime?: string;
  meetingPoint?: string;
  huntLeaderName?: string;
  huntLeaderPhone?: string;
  currentSat: number;
  totalSats: number;
  isActive: boolean;
}

interface HunterAssignment {
  id: number;
  hunterName: string;
  assignedStandName?: string;
  driverName?: string;
  driverPhone?: string;
  vehicleDescription?: string;
  status: 'assigned' | 'accepted' | 'in_transit' | 'arrived' | 'completed';
  allAssignments: Array<{ satNumber: number; standName: string }>;
}

interface HunterLocation {
  hunterId: string;
  hunterName: string;
  latitude: number;
  longitude: number;
  isAtAssignedStand: boolean;
  lastUpdateTime: string;
}

interface MobileHuntingInterfaceProps {
  activeHuntId: number;
}

const MobileHuntingInterface: React.FC<MobileHuntingInterfaceProps> = ({ activeHuntId }) => {
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [compassHeading, setCompassHeading] = useState<number>(0);
  const [isCompassMode, setIsCompassMode] = useState(false);
  const queryClient = useQueryClient();

  // Fetch mobile logo
  const { data: logo } = useQuery({
    queryKey: ['/api/logo-mobile'],
  });

  // Fetch active hunt data
  const { data: activeHunt, isLoading: isHuntLoading } = useQuery<ActiveHunt>({
    queryKey: ['/api/active-hunts', activeHuntId],
    refetchInterval: 10000, // Refresh every 10 seconds
  });

  // Fetch hunter assignments
  const { data: assignments, isLoading: isAssignmentsLoading } = useQuery<HunterAssignment[]>({
    queryKey: ['/api/active-hunts', activeHuntId, 'assignments'],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  // Fetch hunter locations
  const { data: locations, isLoading: isLocationsLoading } = useQuery<HunterLocation[]>({
    queryKey: ['/api/active-hunts', activeHuntId, 'locations'],
    refetchInterval: 3000, // Refresh every 3 seconds
  });

  // Update location mutation
  const updateLocationMutation = useMutation({
    mutationFn: (location: { latitude: number; longitude: number; accuracy?: number; batteryLevel?: number }) =>
      apiRequest(`/api/active-hunts/${activeHuntId}/locations`, {
        method: 'POST',
        body: JSON.stringify(location),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/active-hunts', activeHuntId, 'locations'] });
    },
  });

  // Accept assignment mutation
  const acceptAssignmentMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/api/active-hunts/${activeHuntId}/assignments/accept`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/active-hunts', activeHuntId, 'assignments'] });
    },
  });

  // Get user location and start tracking
  useEffect(() => {
    if (navigator.geolocation) {
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const newLocation = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setUserLocation(newLocation);
          
          // Update server with new location
          updateLocationMutation.mutate({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
            batteryLevel: navigator.getBattery ? 
              navigator.getBattery().then((battery: any) => Math.round(battery.level * 100)) : 
              undefined,
          });
        },
        (error) => console.error('Geolocation error:', error),
        { 
          enableHighAccuracy: true, 
          timeout: 10000, 
          maximumAge: 30000 
        }
      );

      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, [activeHuntId]);

  // Device orientation for compass
  useEffect(() => {
    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.alpha !== null) {
        setCompassHeading(event.alpha);
      }
    };

    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', handleOrientation);
      return () => window.removeEventListener('deviceorientation', handleOrientation);
    }
  }, []);

  // Calculate distance between two points
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lng2-lng1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  };

  // Calculate bearing between two points
  const calculateBearing = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δλ = (lng2-lng1) * Math.PI/180;

    const y = Math.sin(Δλ) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

    const θ = Math.atan2(y, x);

    return (θ * 180/Math.PI + 360) % 360;
  };

  // Format assignments for display
  const formatAssignments = (assignments: Array<{ satNumber: number; standName: string }>) => {
    return assignments
      .sort((a, b) => a.satNumber - b.satNumber)
      .map(a => `${a.standName}`)
      .join(' then ');
  };

  // Get user's assignment
  const userAssignment = assignments?.find(a => a.hunterName === 'Current User'); // Will be replaced with actual user matching

  if (isHuntLoading || isAssignmentsLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Laddar jaktinformation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white relative">
      {/* Header */}
      <div className="bg-gray-800 p-4 border-b border-gray-700">
        <div className="flex items-center justify-center mb-4">
          {logo?.logoUrl && (
            <img 
              src={logo.logoUrl} 
              alt="Huntbase Logo" 
              className="h-8 w-auto"
            />
          )}
        </div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">{activeHunt?.title}</h1>
            <p className="text-gray-400">{activeHunt?.huntDate}</p>
          </div>
          <div className="text-right">
            <Badge variant="outline" className="bg-green-600 text-white">
              Såt {activeHunt?.currentSat} av {activeHunt?.totalSats}
            </Badge>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4 space-y-4">
        {/* Your Assignment */}
        {userAssignment && (
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <MapPin className="h-5 w-5" />
                Din tilldelning
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-300">Pass:</span>
                  <span className="font-medium text-white">
                    {formatAssignments(userAssignment.allAssignments)}
                  </span>
                </div>
                
                {userAssignment.driverName && (
                  <div className="flex items-center gap-2 text-gray-300">
                    <Car className="h-4 w-4" />
                    <span>Skjuts av {userAssignment.driverName}</span>
                    {userAssignment.vehicleDescription && (
                      <span className="text-gray-400">({userAssignment.vehicleDescription})</span>
                    )}
                  </div>
                )}

                {userAssignment.driverPhone && (
                  <div className="flex items-center gap-2 text-gray-300">
                    <Phone className="h-4 w-4" />
                    <a href={`tel:${userAssignment.driverPhone}`} className="text-blue-400 hover:text-blue-300">
                      {userAssignment.driverPhone}
                    </a>
                  </div>
                )}

                <div className="flex gap-2 mt-4">
                  {userAssignment.status === 'assigned' && (
                    <Button 
                      onClick={() => acceptAssignmentMutation.mutate()}
                      className="bg-green-600 hover:bg-green-700"
                      disabled={acceptAssignmentMutation.isPending}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Acceptera
                    </Button>
                  )}
                  
                  <Button 
                    onClick={() => setIsCompassMode(!isCompassMode)}
                    variant="outline"
                    className="border-gray-600 text-white hover:bg-gray-700"
                  >
                    <Navigation className="h-4 w-4 mr-2" />
                    Tag mig dit
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Compass Mode */}
        {isCompassMode && userAssignment && (
          <Card className="bg-gray-800 border-gray-700">
            <CardContent className="p-6">
              <div className="text-center">
                <div className="relative w-48 h-48 mx-auto mb-4">
                  <div 
                    className="absolute inset-0 rounded-full border-4 border-gray-600 flex items-center justify-center"
                    style={{ transform: `rotate(${compassHeading}deg)` }}
                  >
                    <Compass className="h-16 w-16 text-green-400" />
                  </div>
                  <div className="absolute top-2 left-1/2 transform -translate-x-1/2 text-sm text-gray-400">
                    N
                  </div>
                </div>
                <div className="text-lg font-bold text-white mb-2">
                  {userAssignment.assignedStandName}
                </div>
                <div className="text-gray-400">
                  Avstånd: {userLocation ? '125m' : 'Beräknar...'} {/* Will be calculated with actual stand coordinates */}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Hunter Status */}
        <Card className="bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Users className="h-5 w-5" />
              Jägare ({locations?.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {locations?.map((location) => (
                <div key={location.hunterId} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${
                      location.isAtAssignedStand ? 'bg-green-500' : 'bg-gray-500'
                    }`}></div>
                    <span className="text-white">{location.hunterName}</span>
                  </div>
                  <div className="text-gray-400 text-sm">
                    {new Date(location.lastUpdateTime).toLocaleTimeString('sv-SE', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Hunt Leader Contact */}
        {activeHunt?.huntLeaderName && (
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <Phone className="h-5 w-5" />
                Jaktledare
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <span className="text-white">{activeHunt.huntLeaderName}</span>
                {activeHunt.huntLeaderPhone && (
                  <a 
                    href={`tel:${activeHunt.huntLeaderPhone}`}
                    className="text-blue-400 hover:text-blue-300"
                  >
                    {activeHunt.huntLeaderPhone}
                  </a>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default MobileHuntingInterface;