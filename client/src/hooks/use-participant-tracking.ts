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
  const wsRef = useRef<WebSocket | null>(null);
  const queryClient = useQueryClient();

  // Mutation to send location updates
  const sendLocationMutation = useMutation({
    mutationFn: async (location: { latitude: number; longitude: number; accuracy?: number }) => {
      return apiRequest(`/api/mobile-hunt/${huntId}/location`, {
        method: 'POST',
        body: JSON.stringify({
          ...location,
          timestamp: new Date().toISOString(),
        }),
      });
    },
  });

  // Query to get current participant locations
  const { data: currentLocations } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}/locations`],
    refetchInterval: 10000, // Fallback polling every 10 seconds
  });

  // Initialize participant locations from API
  useEffect(() => {
    if (currentLocations) {
      const locationMap = new Map<string, ParticipantLocation>();
      currentLocations.forEach((location: ParticipantLocation) => {
        locationMap.set(location.hunterId, location);
      });
      setParticipantLocations(locationMap);
    }
  }, [currentLocations]);

  // WebSocket connection for real-time updates
  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    wsRef.current = new WebSocket(wsUrl);
    
    wsRef.current.onopen = () => {
      // Register for hunt-specific updates
      const message = JSON.stringify({
        type: 'register_hunt',
        huntId: huntId,
        userId: userId,
      });
      wsRef.current?.send(message);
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

    wsRef.current.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [huntId, userId, queryClient]);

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
    for (const [key, location] of participantLocations.entries()) {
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
    isConnected: wsRef.current?.readyState === WebSocket.OPEN,
    isSendingLocation: sendLocationMutation.isPending,
  };
}