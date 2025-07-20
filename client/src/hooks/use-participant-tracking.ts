import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface ParticipantLocation {
  hunterId: string;
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  lastUpdateTime: string;
  participantName?: string;
  firstName?: string;
  lastName?: string;
}

export function useParticipantTracking(huntId: number, userId: string) {
  const [participantLocations, setParticipantLocations] = useState<Map<string, ParticipantLocation>>(new Map());
  const [isConnected, setIsConnected] = useState(false);
  const [useWebSocket, setUseWebSocket] = useState(true);
  const wsRef = useRef<WebSocket | null>(null);
  const queryClient = useQueryClient();

  // Mutation to send location updates
  const sendLocationMutation = useMutation({
    mutationFn: async (location: { latitude: number; longitude: number; accuracy?: number }) => {
      const response = await fetch(`/api/mobile-hunt/${huntId}/location`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...location,
          timestamp: new Date().toISOString(),
        }),
      });
      return response.json();
    },
  });

  // Query to get current participant locations - more frequent polling when WebSocket is disabled
  const { data: currentLocations } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}/locations`],
    refetchInterval: useWebSocket ? 10000 : 3000, // Faster polling when WebSocket disabled
  });

  // Initialize participant locations from API
  useEffect(() => {
    if (currentLocations && Array.isArray(currentLocations)) {
      const locationMap = new Map<string, ParticipantLocation>();
      currentLocations.forEach((location: ParticipantLocation) => {
        locationMap.set(location.hunterId, location);
      });
      setParticipantLocations(locationMap);
    }
  }, [currentLocations]);

  // WebSocket connection for real-time updates (with mobile fallback)
  useEffect(() => {
    if (!useWebSocket) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    try {
      wsRef.current = new WebSocket(wsUrl);
      
      wsRef.current.onopen = () => {
        setIsConnected(true);
        // Register for hunt-specific updates
        const message = JSON.stringify({
          type: 'register_hunt',
          huntId: huntId,
          userId: userId,
        });
        wsRef.current?.send(message);
      };
      
      wsRef.current.onclose = () => {
        setIsConnected(false);
      };

      wsRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
        setIsConnected(false);
        setUseWebSocket(false); // Fall back to HTTP polling
      };
      
      wsRef.current.onmessage = (event) => {
        const data = JSON.parse(event.data);
        
        if (data.type === 'participant_location_update' && data.huntId === huntId) {
          const { participantId, location } = data;
          
          setParticipantLocations(prev => {
            const newMap = new Map(prev);
          newMap.set(participantId, {
            hunterId: participantId,
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy,
            lastUpdateTime: location.timestamp,
          });
          return newMap;
        });
        
        // Invalidate cache to trigger re-fetch if needed
        queryClient.invalidateQueries({ 
          queryKey: [`/api/mobile-hunt/${huntId}/locations`],
          exact: false 
        });
        }
      };
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
      setIsConnected(false);
      setUseWebSocket(false);
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        setIsConnected(false);
      }
    };
  }, [huntId, userId, queryClient, useWebSocket]);

  // Function to send location update
  const sendLocationUpdate = (latitude: number, longitude: number, accuracy?: number) => {
    sendLocationMutation.mutate({ latitude, longitude, accuracy });
  };

  // Get location for specific participant by name (for hunter/Hundförare matching)
  const getParticipantLocation = (participantName: string): ParticipantLocation | null => {
    // First try direct lookup by participant ID
    const directMatch = participantLocations.get(participantName);
    if (directMatch) return directMatch;
    
    // Try to find by participant name if not found by ID
    for (const [key, location] of Array.from(participantLocations.entries())) {
      if (location.participantName === participantName) {
        return location;
      }
    }
    
    return null;
  };

  // Get all participant locations as array
  const getAllParticipantLocations = (): ParticipantLocation[] => {
    return Array.from(participantLocations.values());
  };

  return {
    participantLocations,
    sendLocationUpdate,
    getParticipantLocation,
    getAllParticipantLocations,
    isConnected,
    isSendingLocation: sendLocationMutation.isPending,
  };
}