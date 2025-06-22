import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Play, Square, Battery, Activity, MapPin, Clock } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

interface DogTracker {
  id: number;
  dogName: string;
  breed?: string;
  trackerId: string;
  trackerModel?: string;
  batteryLevel: number;
  isActive: boolean;
  lastSeen?: string;
}

interface DogPosition {
  id: number;
  trackerId: number;
  latitude: number;
  longitude: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  accuracy?: number;
  batteryLevel?: number;
  temperature?: number;
  activity: string;
  timestamp: string;
}

interface DogActivityEvent {
  id: number;
  trackerId: number;
  eventType: string;
  latitude: number;
  longitude: number;
  duration?: number;
  intensity?: number;
  description?: string;
  timestamp: string;
}

// Custom dog marker icons
const createDogIcon = (activity: string, batteryLevel: number) => {
  const color = batteryLevel > 50 ? '#22c55e' : batteryLevel > 20 ? '#f59e0b' : '#ef4444';
  const emoji = activity === 'pointing' ? '🐕‍🦺' : activity === 'running' ? '🏃‍♂️' : activity === 'resting' ? '😴' : '🐕';
  
  return L.divIcon({
    className: 'custom-dog-marker',
    html: `<div class="w-8 h-8 rounded-full border-2 border-white shadow-lg flex items-center justify-center text-lg" style="background-color: ${color}20; border-color: ${color}">${emoji}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });
};

const createEventIcon = (eventType: string) => {
  const icons: Record<string, string> = {
    pointing: '🎯',
    barking: '🔊',
    fast_movement: '💨',
    low_battery: '🔋'
  };
  
  return L.divIcon({
    className: 'custom-event-marker',
    html: `<div class="w-6 h-6 rounded-full bg-orange-500 border-2 border-white shadow-lg flex items-center justify-center text-sm">${icons[eventType] || '📍'}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
};

interface DogTrackerMapProps {
  propertyBounds?: [number, number][];
  center?: [number, number];
}

export function DogTrackerMap({ propertyBounds, center = [59.3293, 18.0686] }: DogTrackerMapProps) {
  const [selectedTracker, setSelectedTracker] = useState<number | null>(null);
  const [showTrail, setShowTrail] = useState(true);
  const [showEvents, setShowEvents] = useState(true);
  const wsRef = useRef<WebSocket | null>(null);
  const [realTimePositions, setRealTimePositions] = useState<Map<number, DogPosition>>(new Map());
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch dog trackers
  const { data: trackers = [], isLoading: trackersLoading } = useQuery({
    queryKey: ['/api/dog-trackers'],
  });

  // Fetch positions for selected tracker
  const { data: positions = [] } = useQuery({
    queryKey: ['/api/dog-trackers', selectedTracker, 'positions'],
    enabled: !!selectedTracker,
  });

  // Fetch events for selected tracker
  const { data: events = [] } = useQuery({
    queryKey: ['/api/dog-trackers', selectedTracker, 'events'],
    enabled: !!selectedTracker,
  });

  // Simulation control
  const simulationMutation = useMutation({
    mutationFn: async ({ trackerId, action }: { trackerId: string, action: 'start' | 'stop' }) => {
      const response = await fetch(`/api/dog-trackers/${trackerId}/simulate`, {
        method: action === 'start' ? 'POST' : 'DELETE',
      });
      return response.json();
    },
    onSuccess: (data, variables) => {
      toast({
        title: variables.action === 'start' ? "Simulering startad" : "Simulering stoppad",
        description: `GPS-simulering ${variables.action === 'start' ? 'aktiverad' : 'inaktiverad'} för spårare ${variables.trackerId}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/dog-trackers'] });
    },
  });

  // WebSocket connection for real-time updates
  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/gps`;
    
    wsRef.current = new WebSocket(wsUrl);
    
    wsRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'position_update') {
        setRealTimePositions(prev => new Map(prev.set(data.trackerId, data.position)));
        queryClient.invalidateQueries({ queryKey: ['/api/dog-trackers', data.trackerId, 'positions'] });
      } else if (data.type === 'activity_event') {
        queryClient.invalidateQueries({ queryKey: ['/api/dog-trackers', data.trackerId, 'events'] });
        
        // Show toast for important events
        if (['pointing', 'barking', 'low_battery'].includes(data.event.eventType)) {
          toast({
            title: "Hundhändelse",
            description: `${data.event.eventType} upptäckt för spårare ${data.trackerId}`,
            variant: data.event.eventType === 'low_battery' ? 'destructive' : 'default',
          });
        }
      }
    };

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [queryClient, toast]);

  const getActivityColor = (activity: string) => {
    const colors: Record<string, string> = {
      running: 'bg-orange-500',
      walking: 'bg-blue-500',
      resting: 'bg-gray-500',
      pointing: 'bg-red-500',
      barking: 'bg-yellow-500',
      unknown: 'bg-gray-400'
    };
    return colors[activity] || colors.unknown;
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('sv-SE');
  };

  if (trackersLoading) {
    return <div className="flex items-center justify-center h-96">Laddar hundsändare...</div>;
  }

  return (
    <div className="space-y-4">
      {/* Tracker Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {trackers.map((tracker: DogTracker) => {
          const latestPosition = realTimePositions.get(tracker.id);
          
          return (
            <Card key={tracker.id} className={`cursor-pointer transition-colors ${selectedTracker === tracker.id ? 'border-blue-500 bg-blue-50' : ''}`} onClick={() => setSelectedTracker(tracker.id)}>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center justify-between">
                  {tracker.dogName}
                  <Badge variant={tracker.isActive ? 'default' : 'secondary'}>
                    {tracker.isActive ? 'Aktiv' : 'Inaktiv'}
                  </Badge>
                </CardTitle>
                {tracker.breed && <p className="text-sm text-gray-600">{tracker.breed}</p>}
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2">
                  <Battery className="h-4 w-4" />
                  <span className="text-sm">{tracker.batteryLevel}%</span>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${tracker.batteryLevel > 50 ? 'bg-green-500' : tracker.batteryLevel > 20 ? 'bg-yellow-500' : 'bg-red-500'}`}
                      style={{ width: `${tracker.batteryLevel}%` }}
                    />
                  </div>
                </div>
                
                {latestPosition && (
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4" />
                    <Badge className={getActivityColor(latestPosition.activity)}>
                      {latestPosition.activity}
                    </Badge>
                    {latestPosition.speed && (
                      <span className="text-sm">{latestPosition.speed.toFixed(1)} km/h</span>
                    )}
                  </div>
                )}
                
                {tracker.lastSeen && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Clock className="h-4 w-4" />
                    Senast sedd: {formatTimestamp(tracker.lastSeen)}
                  </div>
                )}
                
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      simulationMutation.mutate({ trackerId: tracker.trackerId, action: 'start' });
                    }}
                    disabled={simulationMutation.isPending}
                  >
                    <Play className="h-4 w-4 mr-1" />
                    Simulera
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation();
                      simulationMutation.mutate({ trackerId: tracker.trackerId, action: 'stop' });
                    }}
                    disabled={simulationMutation.isPending}
                  >
                    <Square className="h-4 w-4 mr-1" />
                    Stoppa
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Map View Options */}
      <div className="flex gap-2 items-center">
        <Button
          variant={showTrail ? "default" : "outline"}
          size="sm"
          onClick={() => setShowTrail(!showTrail)}
        >
          Visa spår
        </Button>
        <Button
          variant={showEvents ? "default" : "outline"}
          size="sm"
          onClick={() => setShowEvents(!showEvents)}
        >
          Visa händelser
        </Button>
      </div>

      {/* Map */}
      <div className="h-96 w-full rounded-lg overflow-hidden border">
        <MapContainer
          center={center}
          zoom={15}
          className="h-full w-full"
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {/* Property boundary */}
          {propertyBounds && (
            <Polyline
              positions={propertyBounds}
              color="#3b82f6"
              weight={2}
              opacity={0.7}
              fillOpacity={0.1}
            />
          )}
          
          {/* Dog positions */}
          {trackers.map((tracker: DogTracker) => {
            const latestPosition = realTimePositions.get(tracker.id) || positions.find((p: DogPosition) => p.trackerId === tracker.id);
            
            if (!latestPosition) return null;
            
            return (
              <Marker
                key={`dog-${tracker.id}`}
                position={[latestPosition.latitude, latestPosition.longitude]}
                icon={createDogIcon(latestPosition.activity, latestPosition.batteryLevel || tracker.batteryLevel)}
              >
                <Popup>
                  <div className="text-sm space-y-1">
                    <strong>{tracker.dogName}</strong><br />
                    Aktivitet: {latestPosition.activity}<br />
                    {latestPosition.speed && `Hastighet: ${latestPosition.speed.toFixed(1)} km/h`}<br />
                    {latestPosition.batteryLevel && `Batteri: ${latestPosition.batteryLevel}%`}<br />
                    {latestPosition.temperature && `Temperatur: ${latestPosition.temperature.toFixed(1)}°C`}<br />
                    Tid: {formatTimestamp(latestPosition.timestamp)}
                  </div>
                </Popup>
              </Marker>
            );
          })}
          
          {/* Position trail */}
          {showTrail && selectedTracker && positions.length > 0 && (
            <Polyline
              positions={positions.map((p: DogPosition) => [p.latitude, p.longitude])}
              color="#ef4444"
              weight={3}
              opacity={0.7}
            />
          )}
          
          {/* Activity events */}
          {showEvents && selectedTracker && events.map((event: DogActivityEvent) => (
            <Marker
              key={`event-${event.id}`}
              position={[event.latitude, event.longitude]}
              icon={createEventIcon(event.eventType)}
            >
              <Popup>
                <div className="text-sm space-y-1">
                  <strong>{event.eventType}</strong><br />
                  {event.description && `${event.description}`}<br />
                  {event.duration && `Varaktighet: ${event.duration}s`}<br />
                  {event.intensity && `Intensitet: ${event.intensity}/10`}<br />
                  Tid: {formatTimestamp(event.timestamp)}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}