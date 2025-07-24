import { db } from "./db";
import { dogPositions, dogTrackers, dogActivityEvents, safetyAlerts, gameContactEvents, huntDogAssignments, hunterLocations } from "@shared/schema";
import { eq, and, gte, desc, sql } from "drizzle-orm";

interface HunterPosition {
  userId: string;
  latitude: number;
  longitude: number;
  timestamp: Date;
}

interface DogPosition {
  trackerId: number;
  latitude: number;
  longitude: number;
  speed?: number;
  activity: string;
  timestamp: Date;
}

interface ActivityPattern {
  avgSpeed: number;
  maxSpeed: number;
  directionChanges: number;
  barkCount: number;
  duration: number;
  speedVariation: number;
}

export class AdvancedDogTrackingService {
  
  /**
   * Check proximity between all active dogs and hunters
   * Generates safety alerts when dogs get too close to hunters during active hunts
   */
  async checkDogHunterProximity(huntId: number): Promise<void> {
    try {
      // Get all active dog assignments for this hunt
      const activeDogs = await db
        .select({
          trackerId: huntDogAssignments.trackerId,
          handlerUserId: huntDogAssignments.handlerUserId,
          dogName: dogTrackers.dogName,
        })
        .from(huntDogAssignments)
        .innerJoin(dogTrackers, eq(dogTrackers.id, huntDogAssignments.trackerId))
        .where(and(
          eq(huntDogAssignments.huntId, huntId),
          eq(huntDogAssignments.isActive, true),
          eq(dogTrackers.isActive, true)
        ));

      // Get latest positions for all dogs
      const dogPositionsPromises = activeDogs.map(async (dog) => {
        const [latestPosition] = await db
          .select()
          .from(dogPositions)
          .where(eq(dogPositions.trackerId, dog.trackerId))
          .orderBy(desc(dogPositions.timestamp))
          .limit(1);
        
        return latestPosition ? {
          ...latestPosition,
          dogName: dog.dogName,
          handlerUserId: dog.handlerUserId
        } : null;
      });

      const currentDogPositions = (await Promise.all(dogPositionsPromises)).filter(Boolean);

      // Get all hunter positions for this hunt
      const hunterPositions = await db
        .select()
        .from(hunterLocations)
        .where(and(
          eq(hunterLocations.huntId, huntId),
          gte(hunterLocations.timestamp, new Date(Date.now() - 5 * 60 * 1000)) // Last 5 minutes
        ));

      // Check proximity between each dog and each hunter
      for (const dogPos of currentDogPositions) {
        for (const hunterPos of hunterPositions) {
          // Skip if dog belongs to this hunter
          if (dogPos.handlerUserId === hunterPos.userId) continue;

          const distance = this.calculateDistance(
            { lat: dogPos.latitude, lng: dogPos.longitude },
            { lat: hunterPos.latitude, lng: hunterPos.longitude }
          );

          // Generate alerts based on distance thresholds
          if (distance < 50) { // Critical: Under 50 meters
            await this.createSafetyAlert({
              huntId,
              alertType: 'dog_hunter_proximity',
              trackerId: dogPos.trackerId,
              hunterUserId: hunterPos.userId,
              distance,
              severity: 'critical',
              message: `VARNING: Hund "${dogPos.dogName}" endast ${Math.round(distance)}m från skytt. Risk för olycka!`,
              latitude: dogPos.latitude,
              longitude: dogPos.longitude
            });
          } else if (distance < 100) { // High: Under 100 meters
            await this.createSafetyAlert({
              huntId,
              alertType: 'dog_hunter_proximity',
              trackerId: dogPos.trackerId,
              hunterUserId: hunterPos.userId,
              distance,
              severity: 'high',
              message: `Hund "${dogPos.dogName}" närmar sig skytt (${Math.round(distance)}m). Var försiktig!`,
              latitude: dogPos.latitude,
              longitude: dogPos.longitude
            });
          }
        }
      }
    } catch (error) {
      console.error('Error checking dog-hunter proximity:', error);
    }
  }

  /**
   * Analyze dog activity patterns to detect potential game contact
   * Uses AI-like algorithms to identify hunting behavior patterns
   */
  async detectGameContact(trackerId: number, huntId?: number): Promise<void> {
    try {
      // Get recent positions (last 10 minutes)
      const recentPositions = await db
        .select()
        .from(dogPositions)
        .where(and(
          eq(dogPositions.trackerId, trackerId),
          gte(dogPositions.timestamp, new Date(Date.now() - 10 * 60 * 1000))
        ))
        .orderBy(dogPositions.timestamp);

      if (recentPositions.length < 5) return; // Need sufficient data

      // Analyze activity pattern
      const pattern = this.analyzeActivityPattern(recentPositions);
      const confidence = this.calculateGameContactConfidence(pattern);

      // If confidence is high enough, create game contact event
      if (confidence > 0.7) {
        const contactType = this.determineContactType(pattern);
        const gameSpecies = this.predictGameSpecies(pattern);

        const startPosition = recentPositions[0];
        const endPosition = recentPositions[recentPositions.length - 1];

        await db.insert(gameContactEvents).values({
          trackerId,
          huntId,
          contactType,
          confidence,
          gameSpecies,
          activityPattern: {
            avgSpeed: pattern.avgSpeed,
            maxSpeed: pattern.maxSpeed,
            directionChanges: pattern.directionChanges,
            barkCount: pattern.barkCount,
            speedVariation: pattern.speedVariation
          },
          duration: Math.round((endPosition.timestamp.getTime() - startPosition.timestamp.getTime()) / 1000),
          startTime: startPosition.timestamp,
          endTime: endPosition.timestamp,
          startLatitude: startPosition.latitude,
          startLongitude: startPosition.longitude,
          endLatitude: endPosition.latitude,
          endLongitude: endPosition.longitude,
          trailCoordinates: recentPositions.map(p => [p.longitude, p.latitude]),
          notifiedHunters: [] // Will be populated when notifications are sent
        });

        // Create activity event for immediate notification
        await db.insert(dogActivityEvents).values({
          trackerId,
          huntId,
          eventType: 'game_contact',
          latitude: endPosition.latitude,
          longitude: endPosition.longitude,
          duration: Math.round((endPosition.timestamp.getTime() - startPosition.timestamp.getTime()) / 1000),
          intensity: Math.round(confidence * 10),
          description: `Möjlig viltkontakt detekterad: ${contactType} (${gameSpecies}). Tillförlitlighet: ${Math.round(confidence * 100)}%`,
          timestamp: endPosition.timestamp
        });

        console.log(`Game contact detected for tracker ${trackerId}: ${contactType} with ${Math.round(confidence * 100)}% confidence`);
      }
    } catch (error) {
      console.error('Error detecting game contact:', error);
    }
  }

  /**
   * Get all dogs visible to hunters in a specific hunt
   * Ensures all hunters can see all active dogs for safety and coordination
   */
  async getHuntDogs(huntId: number): Promise<any[]> {
    try {
      const huntDogs = await db
        .select({
          trackerId: huntDogAssignments.trackerId,
          dogName: dogTrackers.dogName,
          breed: dogTrackers.breed,
          trackerType: dogTrackers.trackerType,
          batteryLevel: dogTrackers.batteryLevel,
          barkCounter: dogTrackers.barkCounter,
          handlerUserId: huntDogAssignments.handlerUserId,
          role: huntDogAssignments.role,
          assignedArea: huntDogAssignments.assignedArea,
          isActive: huntDogAssignments.isActive
        })
        .from(huntDogAssignments)
        .innerJoin(dogTrackers, eq(dogTrackers.id, huntDogAssignments.trackerId))
        .where(and(
          eq(huntDogAssignments.huntId, huntId),
          eq(huntDogAssignments.isActive, true)
        ));

      // Get latest position for each dog
      const dogsWithPositions = await Promise.all(
        huntDogs.map(async (dog) => {
          const [latestPosition] = await db
            .select()
            .from(dogPositions)
            .where(eq(dogPositions.trackerId, dog.trackerId))
            .orderBy(desc(dogPositions.timestamp))
            .limit(1);

          return {
            ...dog,
            currentPosition: latestPosition,
            lastSeen: latestPosition?.timestamp
          };
        })
      );

      return dogsWithPositions;
    } catch (error) {
      console.error('Error getting hunt dogs:', error);
      return [];
    }
  }

  /**
   * Get real-time trail data for a specific dog
   * Returns GPS coordinates for trail visualization on mobile maps
   */
  async getDogTrail(trackerId: number, hours: number = 2): Promise<any[]> {
    try {
      const since = new Date(Date.now() - hours * 60 * 60 * 1000);
      
      const trail = await db
        .select({
          latitude: dogPositions.latitude,
          longitude: dogPositions.longitude,
          timestamp: dogPositions.timestamp,
          speed: dogPositions.speed,
          activity: dogPositions.activity
        })
        .from(dogPositions)
        .where(and(
          eq(dogPositions.trackerId, trackerId),
          gte(dogPositions.timestamp, since)
        ))
        .orderBy(dogPositions.timestamp);

      return trail;
    } catch (error) {
      console.error('Error getting dog trail:', error);
      return [];
    }
  }

  /**
   * Private helper methods
   */
  private calculateDistance(point1: {lat: number, lng: number}, point2: {lat: number, lng: number}): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = point1.lat * Math.PI/180;
    const φ2 = point2.lat * Math.PI/180;
    const Δφ = (point2.lat-point1.lat) * Math.PI/180;
    const Δλ = (point2.lng-point1.lng) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distance in meters
  }

  private async createSafetyAlert(alert: any): Promise<void> {
    // Check if similar alert exists in last 5 minutes to avoid spam
    const existingAlert = await db
      .select()
      .from(safetyAlerts)
      .where(and(
        eq(safetyAlerts.trackerId, alert.trackerId),
        eq(safetyAlerts.hunterUserId, alert.hunterUserId),
        eq(safetyAlerts.alertType, alert.alertType),
        gte(safetyAlerts.timestamp, new Date(Date.now() - 5 * 60 * 1000))
      ))
      .limit(1);

    if (existingAlert.length === 0) {
      await db.insert(safetyAlerts).values(alert);
    }
  }

  private analyzeActivityPattern(positions: any[]): ActivityPattern {
    const speeds = positions.map(p => p.speed || 0).filter(s => s > 0);
    const avgSpeed = speeds.reduce((a, b) => a + b, 0) / speeds.length || 0;
    const maxSpeed = Math.max(...speeds, 0);
    const speedVariation = this.calculateVariation(speeds);

    // Calculate direction changes
    let directionChanges = 0;
    for (let i = 2; i < positions.length; i++) {
      const bearing1 = this.calculateBearing(positions[i-2], positions[i-1]);
      const bearing2 = this.calculateBearing(positions[i-1], positions[i]);
      const angleDiff = Math.abs(bearing2 - bearing1);
      if (angleDiff > 30 && angleDiff < 330) directionChanges++;
    }

    // Count barking events (simplified - would use actual bark detection in production)
    const barkCount = positions.filter(p => p.activity === 'barking').length;

    const duration = positions.length > 1 ? 
      (positions[positions.length - 1].timestamp.getTime() - positions[0].timestamp.getTime()) / 1000 : 0;

    return {
      avgSpeed,
      maxSpeed,
      directionChanges,
      barkCount,
      duration,
      speedVariation
    };
  }

  private calculateGameContactConfidence(pattern: ActivityPattern): number {
    let confidence = 0;

    // High speed indicates pursuit or excitement
    if (pattern.maxSpeed > 15) confidence += 0.3;
    
    // Many direction changes indicate tracking behavior
    if (pattern.directionChanges > 5) confidence += 0.2;
    
    // Barking indicates contact or excitement
    if (pattern.barkCount > 3) confidence += 0.3;
    
    // High speed variation indicates stop-and-go tracking
    if (pattern.speedVariation > 5) confidence += 0.2;

    // Longer duration indicates sustained contact
    if (pattern.duration > 300) confidence += 0.1; // 5+ minutes

    return Math.min(confidence, 1.0);
  }

  private determineContactType(pattern: ActivityPattern): string {
    if (pattern.maxSpeed > 20 && pattern.directionChanges > 8) {
      return 'pursuit';
    } else if (pattern.barkCount > 5 && pattern.avgSpeed < 5) {
      return 'point';
    } else if (pattern.speedVariation > 8) {
      return 'scent_trail';
    } else {
      return 'visual_contact';
    }
  }

  private predictGameSpecies(pattern: ActivityPattern): string {
    // Simple species prediction based on pursuit patterns
    if (pattern.maxSpeed > 25 && pattern.duration > 600) {
      return 'Älg'; // Fast, long pursuit suggests moose
    } else if (pattern.maxSpeed > 20 && pattern.directionChanges > 10) {
      return 'Rådjur'; // Fast with many direction changes suggests roe deer
    } else if (pattern.avgSpeed < 8 && pattern.barkCount > 8) {
      return 'Vildsvin'; // Slow with lots of barking suggests wild boar
    } else {
      return 'Okänt vilt';
    }
  }

  private calculateVariation(values: number[]): number {
    if (values.length === 0) return 0;
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  private calculateBearing(point1: any, point2: any): number {
    const φ1 = point1.latitude * Math.PI/180;
    const φ2 = point2.latitude * Math.PI/180;
    const Δλ = (point2.longitude - point1.longitude) * Math.PI/180;

    const y = Math.sin(Δλ) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);

    const bearing = Math.atan2(y, x) * 180/Math.PI;
    return (bearing + 360) % 360;
  }
}

export const advancedDogTrackingService = new AdvancedDogTrackingService();