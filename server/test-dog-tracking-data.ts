import { db } from "./db";
import { dogTrackers, dogPositions, dogActivityEvents, huntDogAssignments, activeHunts, safetyAlerts, gameContactEvents } from "@shared/schema";

export async function createTestDogTrackingData() {
  console.log("Creating test dog tracking data...");

  try {
    // Create test dog trackers
    const [tracker1] = await db.insert(dogTrackers).values({
      userId: "test-user-1",
      dogName: "Bella",
      breed: "Jämthund",
      trackerType: "tractive_lte",
      isActive: true,
      batteryLevel: 85,
      barkCounter: 12,
      ledStatus: false,
      buzzerStatus: false
    }).returning();

    const [tracker2] = await db.insert(dogTrackers).values({
      userId: "test-user-2", 
      dogName: "Rex",
      breed: "Norsk Elghund",
      trackerType: "minifinder_rex",
      isActive: true,
      batteryLevel: 67,
      barkCounter: 8,
      ledStatus: false,
      buzzerStatus: false
    }).returning();

    const [tracker3] = await db.insert(dogTrackers).values({
      userId: "test-user-3",
      dogName: "Thor",
      breed: "Smålandsstövare", 
      trackerType: "tracker_artemis",
      isActive: true,
      batteryLevel: 92,
      barkCounter: 15,
      ledStatus: false,
      buzzerStatus: false
    }).returning();

    console.log(`Created ${[tracker1, tracker2, tracker3].length} test dog trackers`);

    // Create test active hunt
    const [testHunt] = await db.insert(activeHunts).values({
      propertyId: 1, // Assume property exists
      title: "Älgjakt Bergvik - Hundspårningstest",
      huntDate: new Date().toISOString().split('T')[0],
      startTime: "06:00",
      endTime: "18:00",
      status: "active",
      huntLeader: "Magnus Svensson",
      isPublic: false
    }).returning();

    console.log(`Created test hunt: ${testHunt.title}`);

    // Assign dogs to hunt
    await db.insert(huntDogAssignments).values([
      {
        huntId: testHunt.id,
        trackerId: tracker1.id,
        handlerUserId: "test-user-1",
        role: "tracking",
        assignedArea: "Såt 1 - Norra skogen"
      },
      {
        huntId: testHunt.id,
        trackerId: tracker2.id,
        handlerUserId: "test-user-2",
        role: "driving",
        assignedArea: "Såt 2 - Södra myren"
      },
      {
        huntId: testHunt.id,
        trackerId: tracker3.id,
        handlerUserId: "test-user-3",
        role: "pointing",
        assignedArea: "Såt 3 - Västra åkern"
      }
    ]);

    console.log("Assigned dogs to hunt with roles");

    // Create realistic GPS positions with trails
    const baseTimeMs = Date.now() - (2 * 60 * 60 * 1000); // 2 hours ago
    const positions = [];

    // Bella (tracking dog) - moving through forest
    const bellaStartLat = 60.1282;
    const bellaStartLng = 18.6435;
    for (let i = 0; i < 120; i++) { // 2 hours of positions, every minute
      const timeOffset = i * 60 * 1000;
      const latOffset = (Math.sin(i * 0.1) * 0.002) + (i * 0.0001);
      const lngOffset = (Math.cos(i * 0.1) * 0.002) + (i * 0.0001);
      
      positions.push({
        trackerId: tracker1.id,
        huntId: testHunt.id,
        latitude: bellaStartLat + latOffset,
        longitude: bellaStartLng + lngOffset,
        altitude: 45 + Math.random() * 10,
        speed: 8 + Math.random() * 15, // Variable tracking speed
        heading: (i * 3) % 360,
        accuracy: 3 + Math.random() * 2,
        batteryLevel: Math.max(85 - Math.floor(i / 10), 20),
        temperature: -2 + Math.random() * 8,
        activity: i % 20 === 0 ? 'barking' : (i % 15 === 0 ? 'pointing' : 'running'),
        timestamp: new Date(baseTimeMs + timeOffset)
      });
    }

    // Rex (driving dog) - faster movement pattern
    const rexStartLat = 60.1300;
    const rexStartLng = 18.6500;
    for (let i = 0; i < 120; i++) {
      const timeOffset = i * 60 * 1000;
      const latOffset = (Math.sin(i * 0.15) * 0.003) + (i * 0.00015);
      const lngOffset = (Math.cos(i * 0.15) * 0.003) + (i * 0.00015);
      
      positions.push({
        trackerId: tracker2.id,
        huntId: testHunt.id,
        latitude: rexStartLat + latOffset,
        longitude: rexStartLng + lngOffset,
        altitude: 52 + Math.random() * 8,
        speed: 12 + Math.random() * 20, // Faster driving speed
        heading: (i * 5) % 360,
        accuracy: 4 + Math.random() * 3,
        batteryLevel: Math.max(67 - Math.floor(i / 8), 15),
        temperature: -1 + Math.random() * 7,
        activity: i % 10 === 0 ? 'barking' : 'running',
        timestamp: new Date(baseTimeMs + timeOffset)
      });
    }

    // Thor (pointing dog) - stationary periods with bursts
    const thorStartLat = 60.1250;
    const thorStartLng = 18.6380;
    for (let i = 0; i < 120; i++) {
      const timeOffset = i * 60 * 1000;
      let latOffset = 0;
      let lngOffset = 0;
      let activity = 'resting';
      let speed = 0;

      // Burst movement every 20 minutes
      if (i % 20 < 5) {
        latOffset = (Math.sin(i * 0.2) * 0.001) + (i * 0.00005);
        lngOffset = (Math.cos(i * 0.2) * 0.001) + (i * 0.00005);
        activity = i % 20 === 0 ? 'pointing' : 'running';
        speed = 5 + Math.random() * 10;
      }
      
      positions.push({
        trackerId: tracker3.id,
        huntId: testHunt.id,
        latitude: thorStartLat + latOffset,
        longitude: thorStartLng + lngOffset,
        altitude: 38 + Math.random() * 12,
        speed,
        heading: (i * 2) % 360,
        accuracy: 2 + Math.random() * 3,
        batteryLevel: Math.max(92 - Math.floor(i / 15), 25),
        temperature: 0 + Math.random() * 6,
        activity,
        timestamp: new Date(baseTimeMs + timeOffset)
      });
    }

    // Insert all positions
    await db.insert(dogPositions).values(positions);
    console.log(`Created ${positions.length} GPS positions for ${[tracker1, tracker2, tracker3].length} dogs`);

    // Create game contact events
    await db.insert(gameContactEvents).values([
      {
        trackerId: tracker1.id,
        huntId: testHunt.id,
        contactType: "scent_trail",
        confidence: 0.85,
        gameSpecies: "Älg",
        activityPattern: {
          avgSpeed: 12.5,
          maxSpeed: 25.3,
          directionChanges: 8,
          barkCount: 15,
          speedVariation: 7.2
        },
        duration: 480, // 8 minutes
        startTime: new Date(Date.now() - 45 * 60 * 1000), // 45 mins ago
        endTime: new Date(Date.now() - 37 * 60 * 1000),
        startLatitude: bellaStartLat + 0.001,
        startLongitude: bellaStartLng + 0.001,
        endLatitude: bellaStartLat + 0.0025,
        endLongitude: bellaStartLng + 0.0025,
        trailCoordinates: [
          [bellaStartLng + 0.001, bellaStartLat + 0.001],
          [bellaStartLng + 0.0015, bellaStartLat + 0.0015],
          [bellaStartLng + 0.002, bellaStartLat + 0.002],
          [bellaStartLng + 0.0025, bellaStartLat + 0.0025]
        ],
        notifiedHunters: ["test-user-1", "test-user-2", "test-user-3"],
        verified: false
      },
      {
        trackerId: tracker3.id,
        huntId: testHunt.id,
        contactType: "point",
        confidence: 0.92,
        gameSpecies: "Rådjur",
        activityPattern: {
          avgSpeed: 3.1,
          maxSpeed: 8.7,
          directionChanges: 2,
          barkCount: 25,
          speedVariation: 2.8
        },
        duration: 720, // 12 minutes
        startTime: new Date(Date.now() - 25 * 60 * 1000), // 25 mins ago
        endTime: new Date(Date.now() - 13 * 60 * 1000),
        startLatitude: thorStartLat + 0.0005,
        startLongitude: thorStartLng + 0.0005,
        endLatitude: thorStartLat + 0.0008,
        endLongitude: thorStartLng + 0.0008,
        trailCoordinates: [
          [thorStartLng + 0.0005, thorStartLat + 0.0005],
          [thorStartLng + 0.0008, thorStartLat + 0.0008]
        ],
        notifiedHunters: ["test-user-3"],
        verified: false
      }
    ]);

    console.log("Created game contact events");

    // Create safety alerts
    await db.insert(safetyAlerts).values([
      {
        huntId: testHunt.id,
        alertType: "dog_hunter_proximity",
        trackerId: tracker2.id,
        hunterUserId: "test-user-1",
        distance: 45.8,
        severity: "critical",
        message: "VARNING: Hund \"Rex\" endast 46m från skytt. Risk för olycka!",
        acknowledged: false,
        timestamp: new Date(Date.now() - 10 * 60 * 1000), // 10 mins ago
        latitude: rexStartLat + 0.0008,
        longitude: rexStartLng + 0.0008
      },
      {
        huntId: testHunt.id,
        alertType: "dog_hunter_proximity",
        trackerId: tracker1.id,
        hunterUserId: "test-user-2",
        distance: 78.2,
        severity: "high",
        message: "Hund \"Bella\" närmar sig skytt (78m). Var försiktig!",
        acknowledged: true,
        acknowledgedBy: "test-user-2",
        acknowledgedAt: new Date(Date.now() - 15 * 60 * 1000),
        timestamp: new Date(Date.now() - 20 * 60 * 1000),
        latitude: bellaStartLat + 0.0012,
        longitude: bellaStartLng + 0.0012
      }
    ]);

    console.log("Created safety alerts");

    // Create activity events
    await db.insert(dogActivityEvents).values([
      {
        trackerId: tracker1.id,
        huntId: testHunt.id,
        eventType: "game_contact",
        latitude: bellaStartLat + 0.002,
        longitude: bellaStartLng + 0.002,
        duration: 480,
        intensity: 8,
        description: "Möjlig viltkontakt detekterad: scent_trail (Älg). Tillförlitlighet: 85%",
        timestamp: new Date(Date.now() - 45 * 60 * 1000)
      },
      {
        trackerId: tracker3.id,
        huntId: testHunt.id,
        eventType: "pointing",
        latitude: thorStartLat + 0.0005,
        longitude: thorStartLng + 0.0005,
        duration: 720,
        intensity: 9,
        description: "Hund står på viltstöt - pågående ståndskall",
        timestamp: new Date(Date.now() - 25 * 60 * 1000)
      },
      {
        trackerId: tracker2.id,
        huntId: testHunt.id,
        eventType: "fast_movement",
        latitude: rexStartLat + 0.0015,
        longitude: rexStartLng + 0.0015,
        duration: 180,
        intensity: 7,
        description: "Snabb förflyttning detekterad - möjligen i drev",
        timestamp: new Date(Date.now() - 35 * 60 * 1000)
      }
    ]);

    console.log("Created activity events");

    return {
      huntId: testHunt.id,
      trackers: [tracker1.id, tracker2.id, tracker3.id],
      message: "Test data created successfully for advanced dog tracking system"
    };

  } catch (error) {
    console.error("Error creating test data:", error);
    throw error;
  }
}