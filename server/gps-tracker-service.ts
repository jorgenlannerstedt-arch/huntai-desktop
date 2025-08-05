// GPS Dog Tracker Service
// Handles communication with various GPS collar manufacturers
import { storage } from "./storage";
import { WebSocket } from "ws";

export interface GPSReading {
  trackerId: string;
  latitude: number;
  longitude: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  accuracy?: number;
  batteryLevel?: number;
  temperature?: number;
  activity?: string;
  timestamp: Date;
}

export interface ActivityEvent {
  trackerId: string;
  eventType: 'pointing' | 'barking' | 'fast_movement' | 'low_battery' | 'geofence_exit';
  latitude: number;
  longitude: number;
  duration?: number;
  intensity?: number;
  description?: string;
  timestamp: Date;
}

class GPSTrackerService {
  private connectedClients: Map<string, WebSocket> = new Map();
  private trackerConnections: Map<string, any> = new Map();
  private huntConnections: Map<number, Set<string>> = new Map(); // huntId -> Set of clientIds

  // Register a WebSocket client for real-time updates
  registerClient(clientId: string, ws: WebSocket) {
    this.connectedClients.set(clientId, ws);
    
    ws.on('close', () => {
      this.connectedClients.delete(clientId);
      // Remove client from all hunt connections
      this.huntConnections.forEach((clients, huntId) => {
        clients.delete(clientId);
        if (clients.size === 0) {
          this.huntConnections.delete(huntId);
        }
      });
    });
  }

  // Register client for specific hunt updates
  registerClientForHunt(clientId: string, huntId: number) {
    if (!this.huntConnections.has(huntId)) {
      this.huntConnections.set(huntId, new Set());
    }
    this.huntConnections.get(huntId)!.add(clientId);
  }

  // Broadcast message to all clients connected to a specific hunt
  broadcastToHunt(huntId: number, message: string) {
    const huntClients = this.huntConnections.get(huntId);
    if (!huntClients) return;

    huntClients.forEach((clientId) => {
      const ws = this.connectedClients.get(clientId);
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    });
  }

  // Broadcast position update to all connected clients
  broadcastPositionUpdate(trackerId: number, position: any) {
    const message = JSON.stringify({
      type: 'position_update',
      trackerId,
      position
    });

    this.connectedClients.forEach((ws, clientId) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    });
  }

  // Broadcast activity event to all connected clients
  broadcastActivityEvent(trackerId: number, event: any) {
    const message = JSON.stringify({
      type: 'activity_event',
      trackerId,
      event
    });

    this.connectedClients.forEach((ws, clientId) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    });
  }

  // Process incoming GPS data from tracker
  async processGPSReading(reading: GPSReading) {
    try {
      // Find tracker by device ID
      const tracker = await storage.getDogTrackerByDeviceId(reading.trackerId);
      if (!tracker) {
        console.warn(`Unknown tracker ID: ${reading.trackerId}`);
        return;
      }

      // Store position in database
      const position = await storage.createDogPosition({
        trackerId: tracker.id,
        huntId: null, // Will be set if hunt is active
        latitude: reading.latitude,
        longitude: reading.longitude,
        altitude: reading.altitude,
        speed: reading.speed,
        heading: reading.heading,
        accuracy: reading.accuracy,
        batteryLevel: reading.batteryLevel,
        temperature: reading.temperature,
        activity: reading.activity || 'unknown',
        timestamp: reading.timestamp,
      });

      // Update tracker's last seen and battery level
      await storage.updateDogTracker(tracker.id, {
        batteryLevel: reading.batteryLevel,
        lastSeen: reading.timestamp,
      });

      // Broadcast to connected clients
      this.broadcastPositionUpdate(tracker.id, position);

      // Check for automatic activity detection
      await this.detectActivityEvents(tracker.id, reading);

    } catch (error) {
      console.error('Error processing GPS reading:', error);
    }
  }

  // Process activity events from tracker
  async processActivityEvent(event: ActivityEvent) {
    try {
      const tracker = await storage.getDogTrackerByDeviceId(event.trackerId);
      if (!tracker) {
        console.warn(`Unknown tracker ID: ${event.trackerId}`);
        return;
      }

      const activityEvent = await storage.createDogActivityEvent({
        trackerId: tracker.id,
        huntId: null, // Will be set if hunt is active
        eventType: event.eventType,
        latitude: event.latitude,
        longitude: event.longitude,
        duration: event.duration,
        intensity: event.intensity,
        description: event.description,
        timestamp: event.timestamp,
      });

      // Broadcast to connected clients
      this.broadcastActivityEvent(tracker.id, activityEvent);

    } catch (error) {
      console.error('Error processing activity event:', error);
    }
  }

  // Detect activity events from GPS data patterns
  private async detectActivityEvents(trackerId: number, reading: GPSReading) {
    // Low battery warning
    if (reading.batteryLevel && reading.batteryLevel < 20) {
      await storage.createDogActivityEvent({
        trackerId,
        huntId: null,
        eventType: 'low_battery',
        latitude: reading.latitude,
        longitude: reading.longitude,
        intensity: Math.round((20 - reading.batteryLevel) / 2), // 1-10 scale
        description: `Battery level: ${reading.batteryLevel}%`,
        timestamp: reading.timestamp,
      });
    }

    // Fast movement detection
    if (reading.speed && reading.speed > 25) { // 25 km/h
      await storage.createDogActivityEvent({
        trackerId,
        huntId: null,
        eventType: 'fast_movement',
        latitude: reading.latitude,
        longitude: reading.longitude,
        intensity: Math.min(10, Math.round(reading.speed / 5)), // Speed-based intensity
        description: `High speed: ${reading.speed} km/h`,
        timestamp: reading.timestamp,
      });
    }
  }

  // Simulate GPS data for testing (remove in production)
  startSimulation(trackerId: string) {
    const interval = setInterval(async () => {
      const baseLatitude = 59.3293;
      const baseLongitude = 18.0686;
      
      // Simulate dog movement in a small area
      const reading: GPSReading = {
        trackerId,
        latitude: baseLatitude + (Math.random() - 0.5) * 0.01,
        longitude: baseLongitude + (Math.random() - 0.5) * 0.01,
        altitude: 50 + Math.random() * 20,
        speed: Math.random() * 15, // 0-15 km/h
        heading: Math.random() * 360,
        accuracy: 3 + Math.random() * 5, // 3-8 meters
        batteryLevel: Math.max(10, 100 - Math.floor(Date.now() / 60000) % 100),
        temperature: 20 + Math.random() * 10,
        activity: ['running', 'walking', 'resting', 'pointing'][Math.floor(Math.random() * 4)],
        timestamp: new Date(),
      };

      await this.processGPSReading(reading);

      // Occasionally generate activity events
      if (Math.random() < 0.1) { // 10% chance
        const event: ActivityEvent = {
          trackerId,
          eventType: ['pointing', 'barking'][Math.floor(Math.random() * 2)] as any,
          latitude: reading.latitude,
          longitude: reading.longitude,
          duration: 30 + Math.random() * 120, // 30-150 seconds
          intensity: 1 + Math.floor(Math.random() * 10),
          description: 'Simulated activity event',
          timestamp: new Date(),
        };
        await this.processActivityEvent(event);
      }
    }, 5000); // Update every 5 seconds

    // Store interval for cleanup
    this.trackerConnections.set(trackerId, interval);
  }

  stopSimulation(trackerId: string) {
    const interval = this.trackerConnections.get(trackerId);
    if (interval) {
      clearInterval(interval);
      this.trackerConnections.delete(trackerId);
    }
  }

  // Integration methods for different GPS collar brands
  
  // Garmin Alpha series integration
  async connectGarminTracker(deviceId: string, apiKey: string) {
    // Implementation for Garmin Connect API
    // This would use Garmin's official API to fetch real-time data
    console.log(`Connecting to Garmin tracker: ${deviceId}`);
  }

  // SportDOG TEK series integration
  async connectSportDogTracker(deviceId: string, credentials: any) {
    // Implementation for SportDOG API
    console.log(`Connecting to SportDOG tracker: ${deviceId}`);
  }

  // Generic NMEA GPS data parser (for custom hardware)
  parseNMEAData(nmeaString: string): GPSReading | null {
    // Parse standard NMEA GPS sentences
    // $GPGGA, $GPRMC, etc.
    const lines = nmeaString.split('\n');
    
    for (const line of lines) {
      if (line.startsWith('$GPRMC')) {
        // Parse RMC sentence for basic position/speed
        const parts = line.split(',');
        if (parts.length >= 12 && parts[2] === 'A') { // Valid fix
          const latitude = this.parseCoordinate(parts[3], parts[4]);
          const longitude = this.parseCoordinate(parts[5], parts[6]);
          const speed = parseFloat(parts[7]) * 1.852; // Convert knots to km/h
          const heading = parseFloat(parts[8]);
          
          return {
            trackerId: 'nmea_device',
            latitude,
            longitude,
            speed,
            heading,
            timestamp: new Date(),
          };
        }
      }
    }
    
    return null;
  }

  private parseCoordinate(coord: string, hemisphere: string): number {
    const degrees = Math.floor(parseFloat(coord) / 100);
    const minutes = parseFloat(coord) % 100;
    let result = degrees + minutes / 60;
    
    if (hemisphere === 'S' || hemisphere === 'W') {
      result = -result;
    }
    
    return result;
  }
}

export const gpsTrackerService = new GPSTrackerService();