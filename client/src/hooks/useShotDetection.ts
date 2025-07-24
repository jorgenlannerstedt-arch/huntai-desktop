import { useState, useCallback, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';

interface ShotEvent {
  id: string;
  timestamp: Date;
  audioLevel: number;
  hunterName?: string;
  location?: { lat: number; lng: number };
  saved: boolean;
}

interface ShotDetectionConfig {
  enableNotifications: boolean;
  enableAutoSave: boolean;
  notifyOtherHunters: boolean;
}

export function useShotDetection() {
  const [detectedShots, setDetectedShots] = useState<ShotEvent[]>([]);
  const [isActive, setIsActive] = useState(false);
  const [config, setConfig] = useState<ShotDetectionConfig>({
    enableNotifications: true,
    enableAutoSave: false,
    notifyOtherHunters: true,
  });
  
  const { toast } = useToast();
  const shotCounterRef = useRef(0);

  const generateShotId = useCallback(() => {
    shotCounterRef.current += 1;
    return `shot_${Date.now()}_${shotCounterRef.current}`;
  }, []);

  const handleShotDetected = useCallback(async (
    timestamp: Date, 
    audioLevel: number, 
    hunterName?: string,
    location?: { lat: number; lng: number }
  ) => {
    const shotEvent: ShotEvent = {
      id: generateShotId(),
      timestamp,
      audioLevel,
      hunterName,
      location,
      saved: false,
    };

    // Add to detected shots
    setDetectedShots(prev => [shotEvent, ...prev.slice(0, 9)]); // Keep last 10 shots

    // Show notification
    if (config.enableNotifications) {
      const message = hunterName 
        ? `Skott detekterat från ${hunterName}` 
        : 'Skott detekterat';
      
      toast({
        title: "🎯 Skottdetektor",
        description: `${message} kl. ${timestamp.toLocaleTimeString('sv-SE')}`,
        duration: 4000,
      });

      // Browser notification if permission granted
      if (Notification.permission === 'granted') {
        new Notification('Huntbase - Skott detekterat', {
          body: `${message} kl. ${timestamp.toLocaleTimeString('sv-SE')}`,
          icon: '/favicon.ico',
          tag: 'shot-detection'
        });
      }
    }

    // Notify other hunters via WebSocket/API if enabled
    if (config.notifyOtherHunters) {
      try {
        await fetch('/api/mobile-hunt/shot-detected', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            timestamp: timestamp.toISOString(),
            audioLevel,
            hunterName,
            location,
          }),
        });
      } catch (error) {
        console.error('Failed to notify other hunters:', error);
      }
    }

    // Auto-save as hunt memory if enabled
    if (config.enableAutoSave && location) {
      try {
        // This would integrate with existing hunt creation system
        console.log('Auto-saving shot as hunt memory...', shotEvent);
        // TODO: Integrate with hunt creation API
      } catch (error) {
        console.error('Failed to auto-save shot:', error);
      }
    }

  }, [config, generateShotId, toast]);

  const saveShotAsHunt = useCallback(async (shotId: string) => {
    const shot = detectedShots.find(s => s.id === shotId);
    if (!shot) return;

    try {
      // This would navigate to hunt creation with pre-filled data
      console.log('Saving shot as hunt:', shot);
      
      // Update shot as saved
      setDetectedShots(prev => 
        prev.map(s => s.id === shotId ? { ...s, saved: true } : s)
      );

      toast({
        title: "Skott sparat",
        description: "Skottet har sparats som jaktminne",
        duration: 3000,
      });

      // TODO: Navigate to hunt creation form with pre-filled data
      // navigate('/hunt-form', { 
      //   state: { 
      //     timestamp: shot.timestamp,
      //     location: shot.location 
      //   }
      // });

    } catch (error) {
      console.error('Failed to save shot as hunt:', error);
      toast({
        title: "Fel",
        description: "Kunde inte spara skottet som jaktminne",
        variant: "destructive",
        duration: 3000,
      });
    }
  }, [detectedShots, toast]);

  const clearShotHistory = useCallback(() => {
    setDetectedShots([]);
  }, []);

  const updateConfig = useCallback((newConfig: Partial<ShotDetectionConfig>) => {
    setConfig(prev => ({ ...prev, ...newConfig }));
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return Notification.permission === 'granted';
  }, []);

  return {
    // State
    detectedShots,
    isActive,
    config,
    
    // Actions
    setIsActive,
    handleShotDetected,
    saveShotAsHunt,
    clearShotHistory,
    updateConfig,
    requestNotificationPermission,
  };
}