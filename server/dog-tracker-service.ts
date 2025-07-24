// Swedish Dog GPS Tracker Integration Service
// Supports major brands: Garmin Alpha, Tractive, MiniFinder Rex, Tracker Artemis, EasyHunt eTrack

import { db } from "./db";
import { dogTrackers, dogPositions, dogActivityEvents } from "@shared/schema";
import { eq } from "drizzle-orm";

// Type definitions for different tracker systems
export interface TrackerPosition {
  latitude: number;
  longitude: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  accuracy?: number;
  timestamp: Date;
  batteryLevel?: number;
  temperature?: number;
  activity?: string;
}

export interface TrackerStatus {
  batteryLevel: number;
  signalStrength?: number;
  temperature?: number;
  isOnline: boolean;
  lastSeen: Date;
}

export interface TrackerCommand {
  type: 'led_on' | 'led_off' | 'buzzer_on' | 'buzzer_off' | 'locate' | 'geofence_update';
  duration?: number; // for temporary commands
  radius?: number; // for geofence updates
}

// Abstract base class for tracker integration
abstract class TrackerAdapter {
  abstract authenticate(credentials: any): Promise<boolean>;
  abstract getPosition(trackerId: string): Promise<TrackerPosition>;
  abstract getStatus(trackerId: string): Promise<TrackerStatus>;
  abstract sendCommand(trackerId: string, command: TrackerCommand): Promise<boolean>;
  abstract startLiveTracking(trackerId: string, interval: number): Promise<boolean>;
  abstract stopLiveTracking(trackerId: string): Promise<boolean>;
}

// Tractive GPS Adapter (using reverse-engineered API)
class TractiveAdapter extends TrackerAdapter {
  private apiUrl = 'https://graph.tractive.com/3/graphql';
  private accessToken?: string;

  async authenticate(credentials: { email: string; password: string }): Promise<boolean> {
    try {
      // Simplified authentication - in production use proper OAuth flow
      const response = await fetch(`${this.apiUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
      });
      
      if (response.ok) {
        const data = await response.json();
        this.accessToken = data.access_token;
        return true;
      }
      return false;
    } catch (error) {
      console.error('Tractive authentication failed:', error);
      return false;
    }
  }

  async getPosition(trackerId: string): Promise<TrackerPosition> {
    const response = await fetch(`${this.apiUrl}/device/${trackerId}/position`, {
      headers: { 'Authorization': `Bearer ${this.accessToken}` }
    });
    
    const data = await response.json();
    return {
      latitude: data.latitude,
      longitude: data.longitude,
      altitude: data.altitude,
      speed: data.speed,
      accuracy: data.pos_uncertainty,
      timestamp: new Date(data.time * 1000),
      batteryLevel: data.battery_level
    };
  }

  async getStatus(trackerId: string): Promise<TrackerStatus> {
    const response = await fetch(`${this.apiUrl}/device/${trackerId}/hw_info`, {
      headers: { 'Authorization': `Bearer ${this.accessToken}` }
    });
    
    const data = await response.json();
    return {
      batteryLevel: data.battery_level,
      signalStrength: data.gsm_signal_strength,
      temperature: data.ambient_temperature,
      isOnline: data.online,
      lastSeen: new Date(data.time * 1000)
    };
  }

  async sendCommand(trackerId: string, command: TrackerCommand): Promise<boolean> {
    const commandMap = {
      'led_on': 'LED_CONTROL',
      'buzzer_on': 'BUZZER_CONTROL',
      'locate': 'LIVE_TRACKING'
    };

    const response = await fetch(`${this.apiUrl}/device/${trackerId}/command`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        command: commandMap[command.type],
        duration: command.duration || 30
      })
    });

    return response.ok;
  }

  async startLiveTracking(trackerId: string, interval: number): Promise<boolean> {
    return this.sendCommand(trackerId, { type: 'locate' });
  }

  async stopLiveTracking(trackerId: string): Promise<boolean> {
    // Implementation for stopping live tracking
    return true;
  }
}

// MiniFinder Rex Adapter (official API)
class MiniFinderAdapter extends TrackerAdapter {
  private apiUrl = 'https://api.minifinder.com/v2';
  private apiKey?: string;

  async authenticate(credentials: { apiKey: string }): Promise<boolean> {
    this.apiKey = credentials.apiKey;
    // Test API key with simple request
    try {
      const response = await fetch(`${this.apiUrl}/devices`, {
        headers: { 'Authorization': `Bearer ${this.apiKey}` }
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async getPosition(trackerId: string): Promise<TrackerPosition> {
    const response = await fetch(`${this.apiUrl}/devices/${trackerId}/position`, {
      headers: { 'Authorization': `Bearer ${this.apiKey}` }
    });
    
    const data = await response.json();
    return {
      latitude: data.position.latitude,
      longitude: data.position.longitude,
      altitude: data.position.altitude,
      speed: data.position.speed,
      heading: data.position.heading,
      accuracy: data.position.accuracy,
      timestamp: new Date(data.timestamp),
      batteryLevel: data.battery?.level
    };
  }

  async getStatus(trackerId: string): Promise<TrackerStatus> {
    const response = await fetch(`${this.apiUrl}/devices/${trackerId}/status`, {
      headers: { 'Authorization': `Bearer ${this.apiKey}` }
    });
    
    const data = await response.json();
    return {
      batteryLevel: data.battery.level,
      signalStrength: data.signal?.strength,
      temperature: data.temperature,
      isOnline: data.online,
      lastSeen: new Date(data.lastSeen)
    };
  }

  async sendCommand(trackerId: string, command: TrackerCommand): Promise<boolean> {
    const response = await fetch(`${this.apiUrl}/devices/${trackerId}/commands`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        type: command.type.toUpperCase(),
        parameters: {
          duration: command.duration,
          radius: command.radius
        }
      })
    });

    return response.ok;
  }

  async startLiveTracking(trackerId: string, interval: number): Promise<boolean> {
    return this.sendCommand(trackerId, { type: 'locate' });
  }

  async stopLiveTracking(trackerId: string): Promise<boolean> {
    return true;
  }
}

// Tracker Artemis Adapter (hypothetical API based on features)
class TrackerArtemisAdapter extends TrackerAdapter {
  private apiUrl = 'https://api.tracker.se/v1'; // Hypothetical endpoint
  private sessionToken?: string;

  async authenticate(credentials: { username: string; password: string }): Promise<boolean> {
    // Implementation for Tracker Artemis authentication
    return false; // Placeholder - actual API integration needed
  }

  async getPosition(trackerId: string): Promise<TrackerPosition> {
    throw new Error('Tracker Artemis integration not yet implemented');
  }

  async getStatus(trackerId: string): Promise<TrackerStatus> {
    throw new Error('Tracker Artemis integration not yet implemented');
  }

  async sendCommand(trackerId: string, command: TrackerCommand): Promise<boolean> {
    return false;
  }

  async startLiveTracking(trackerId: string, interval: number): Promise<boolean> {
    return false;
  }

  async stopLiveTracking(trackerId: string): Promise<boolean> {
    return false;
  }
}

// Factory for creating tracker adapters
export class TrackerFactory {
  static createAdapter(trackerType: string): TrackerAdapter {
    switch (trackerType) {
      case 'tractive':
        return new TractiveAdapter();
      case 'minifinder_rex':
        return new MiniFinderAdapter();
      case 'tracker_artemis':
        return new TrackerArtemisAdapter();
      case 'garmin_alpha':
        throw new Error('Garmin Alpha integration requires specialized hardware - no API available');
      case 'easyhunt_etrack':
        throw new Error('EasyHunt eTrack integration pending API documentation');
      default:
        throw new Error(`Unsupported tracker type: ${trackerType}`);
    }
  }
}

// Main dog tracker service
export class DogTrackerService {
  async updateTrackerPosition(trackerId: number): Promise<boolean> {
    try {
      // Get tracker from database
      const [tracker] = await db
        .select()
        .from(dogTrackers)
        .where(eq(dogTrackers.id, trackerId))
        .limit(1);

      if (!tracker || !tracker.isActive) {
        return false;
      }

      // Get appropriate adapter
      const adapter = TrackerFactory.createAdapter(tracker.trackerType);
      
      // Authenticate if credentials exist
      if (tracker.apiCredentials) {
        const credentials = JSON.parse(tracker.apiCredentials);
        const authenticated = await adapter.authenticate(credentials);
        if (!authenticated) {
          console.error(`Failed to authenticate tracker ${trackerId}`);
          return false;
        }
      }

      // Get current position
      const position = await adapter.getPosition(tracker.trackerId);
      const status = await adapter.getStatus(tracker.trackerId);

      // Store position in database
      await db.insert(dogPositions).values({
        trackerId: trackerId,
        latitude: position.latitude,
        longitude: position.longitude,
        altitude: position.altitude,
        speed: position.speed,
        heading: position.heading,
        accuracy: position.accuracy,
        batteryLevel: position.batteryLevel,
        temperature: position.temperature,
        activity: position.activity || 'unknown',
        timestamp: position.timestamp
      });

      // Update tracker status
      await db
        .update(dogTrackers)
        .set({
          batteryLevel: status.batteryLevel,
          signalStrength: status.signalStrength,
          lastSeen: status.lastSeen,
          updatedAt: new Date()
        })
        .where(eq(dogTrackers.id, trackerId));

      return true;

    } catch (error) {
      console.error(`Error updating tracker ${trackerId}:`, error);
      return false;
    }
  }

  async sendTrackerCommand(trackerId: number, command: TrackerCommand): Promise<boolean> {
    try {
      const [tracker] = await db
        .select()
        .from(dogTrackers)
        .where(eq(dogTrackers.id, trackerId))
        .limit(1);

      if (!tracker) return false;

      const adapter = TrackerFactory.createAdapter(tracker.trackerType);
      
      if (tracker.apiCredentials) {
        const credentials = JSON.parse(tracker.apiCredentials);
        await adapter.authenticate(credentials);
      }

      return await adapter.sendCommand(tracker.trackerId, command);

    } catch (error) {
      console.error(`Error sending command to tracker ${trackerId}:`, error);
      return false;
    }
  }

  async getTrackerPositions(trackerId: number, hours = 24): Promise<TrackerPosition[]> {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    const positions = await db
      .select()
      .from(dogPositions)
      .where(eq(dogPositions.trackerId, trackerId))
      .orderBy(dogPositions.timestamp);

    return positions.map(p => ({
      latitude: p.latitude,
      longitude: p.longitude,
      altitude: p.altitude,
      speed: p.speed,
      heading: p.heading,
      accuracy: p.accuracy,
      timestamp: p.timestamp,
      batteryLevel: p.batteryLevel,
      temperature: p.temperature,
      activity: p.activity
    }));
  }
}

// Constants for Swedish GPS collar market
export const SUPPORTED_TRACKER_TYPES = {
  'tractive': 'Tractive GPS (API Ready)',
  'minifinder_rex': 'MiniFinder Rex (Official API)',
  'tracker_artemis': 'Tracker Artemis (Pending)',
  'garmin_alpha': 'Garmin Alpha (No API - Hardware Required)',
  'easyhunt_etrack': 'EasyHunt eTrack Pro (Pending)'
} as const;

export const TRACKER_FEATURES = {
  'tractive': ['gps', 'live_tracking', 'led', 'buzzer', 'geofence'],
  'minifinder_rex': ['gps', 'live_tracking', 'led', 'buzzer', 'bark_detection', 'temperature'],
  'tracker_artemis': ['gps', 'live_tracking', 'led', 'bark_counter', 'sound_recording'],
  'garmin_alpha': ['gps', 'live_tracking', 'local_radio', 'long_range'],
  'easyhunt_etrack': ['gps', 'live_tracking', 'bark_detection', 'induction_charging']
} as const;