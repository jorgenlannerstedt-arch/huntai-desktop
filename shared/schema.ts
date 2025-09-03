import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  serial,
  integer,
  real,
  date,
  boolean,
  unique,
  decimal,
  json,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  phone: varchar("phone").unique(), // Phone number for authentication
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  username: varchar("username").unique(), // Unique username for hunters
  profileImageUrl: varchar("profile_image_url"),
  country: varchar("country"), // Country code (e.g., 'SE', 'NO', 'FI')
  passwordHash: varchar("password_hash"), // Hashed password for authentication
  points: integer("points").default(0), // Hunting achievement points
  isAdmin: boolean("is_admin").default(false), // Admin privileges for system management
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Hunts table to store hunting records
export const hunts = pgTable("hunts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  propertyId: integer("property_id").references(() => huntingProperties.id, { onDelete: "set null" }), // Optional reference to hunting property - preserves hunt if property deleted
  areaId: integer("area_id").references(() => huntingAreas.id, { onDelete: "set null" }), // Optional reference to specific hunting area - preserves hunt if area deleted
  species: varchar("species").notNull(),
  animalType: varchar("animal_type"), // För klövvilt: "bock", "hondjur", "kalv", etc.
  huntDate: date("hunt_date").notNull(),
  huntTime: varchar("hunt_time"), // Time of the hunt (HH:MM format)
  location: text("location").notNull(),
  pass: varchar("pass"), // Hunting pass/stand name
  latitude: real("latitude"), // skottplats latitude (main location)
  longitude: real("longitude"), // skottplats longitude (main location)
  shotLatitude: real("shot_latitude"), // skottplats latitude
  shotLongitude: real("shot_longitude"), // skottplats longitude
  shootingDistance: integer("shooting_distance"), // in meters
  shotsFired: integer("shots_fired").default(1),
  weapon: text("weapon"),
  ammunitionType: varchar("ammunition_type"), // "kula" eller "hagel"
  animalAge: integer("animal_age"), // djurets ålder i år
  animalWeight: real("animal_weight"), // djurets vikt i kg
  hitLocation: integer("hit_location"), // antal träff i vital del
  notes: text("notes"),
  huntImageUrl: varchar("hunt_image_url"), // URL to uploaded hunt image
  // Dog information
  dogName: varchar("dog_name"), // Name of the hunting dog
  dogOwner: varchar("dog_owner"), // Owner of the hunting dog
  dogBreed: varchar("dog_breed"), // Breed of the dog
  dogAge: integer("dog_age"), // Age of the dog in years
  dogRole: varchar("dog_role"), // Role: "spårhund", "retriever", "drivande", "ståndare"
  weatherTemp: real("weather_temp"), // Temperature in Celsius
  weatherDescription: varchar("weather_description"), // Weather description
  weatherWindSpeed: real("weather_wind_speed"), // Wind speed in m/s
  weatherWindDirection: integer("weather_wind_direction"), // Wind direction in degrees
  weatherHumidity: integer("weather_humidity"), // Humidity percentage
  weatherPressure: real("weather_pressure"), // Atmospheric pressure in hPa
  createdAt: timestamp("created_at").defaultNow(),
});

// Hunt images table for multiple images per hunt
export const huntImages = pgTable("hunt_images", {
  id: serial("id").primaryKey(),
  huntId: integer("hunt_id").notNull().references(() => hunts.id, { onDelete: "cascade" }),
  imageUrl: varchar("image_url").notNull(),
  caption: text("caption"), // Optional description for the image
  isPrimary: boolean("is_primary").default(false), // Mark one image as primary/main
  createdAt: timestamp("created_at").defaultNow(),
});

// Dogs table for registered hunting dogs
export const dogs = pgTable("dogs", {
  id: serial("id").primaryKey(),
  ownerId: varchar("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name").notNull().unique(), // Unique dog name across all users
  breed: varchar("breed"), // Dog breed
  age: integer("age"), // Age in years
  role: varchar("role"), // Role: "spårhund", "retriever", "drivande", "ståndare"
  description: text("description"), // Optional description/notes about the dog
  imageUrl: varchar("image_url"), // Optional dog photo
  points: integer("points").default(0), // Points from hunt mentions
  isActive: boolean("is_active").default(true), // Active status
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Friendships table for hunter connections
export const friendships = pgTable("friendships", {
  id: serial("id").primaryKey(),
  requesterId: varchar("requester_id").notNull().references(() => users.id),
  addresseeId: varchar("addressee_id").notNull().references(() => users.id),
  status: varchar("status").notNull().default("pending"), // pending, accepted, declined
  createdAt: timestamp("created_at").defaultNow(),
});

// Notifications table for sharing achievements
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  fromUserId: varchar("from_user_id").references(() => users.id),
  type: varchar("type").notNull(), // hunt_shared, friend_request, etc.
  title: varchar("title").notNull(),
  message: text("message"),
  huntId: integer("hunt_id").references(() => hunts.id),
  isRead: integer("is_read").default(0), // 0 = unread, 1 = read
  createdAt: timestamp("created_at").defaultNow(),
});

// Shot locations table - for saving "Skottplats" from mobile for desktop access
export const shotLocations = pgTable("shot_locations", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  huntId: integer("hunt_id").references(() => hunts.id, { onDelete: "cascade" }),
  latitude: decimal("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: decimal("longitude", { precision: 10, scale: 7 }).notNull(),
  timestamp: timestamp("timestamp").notNull(),
  description: text("description"),
  species: varchar("species", { length: 100 }), // Wildlife species for quota tracking
  isSuccessfulShot: boolean("is_successful_shot").default(false), // Track if this was a successful shot
  desktopNotificationSent: boolean("desktop_notification_sent").default(false), // Track if desktop notification was created
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// App settings table for global configuration
export const appSettings = pgTable("app_settings", {
  id: serial("id").primaryKey(),
  key: varchar("key").notNull().unique(),
  value: text("value"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Map download requests table - for requesting access to hunting property maps
export const mapDownloadRequests = pgTable("map_download_requests", {
  id: serial("id").primaryKey(),
  requesterId: varchar("requester_id").notNull().references(() => users.id),
  propertyId: integer("property_id").notNull().references(() => huntingProperties.id),
  message: text("message"), // Optional message from requester
  status: varchar("status").notNull().default("pending"), // pending, approved, denied
  approvedBy: varchar("approved_by").references(() => users.id), // hunt leader who approved/denied
  approvedAt: timestamp("approved_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Voice observations table for hunt leader admin
export const voiceObservations = pgTable("voice_observations", {
  id: serial("id").primaryKey(),
  huntInvitationId: integer("hunt_invitation_id").notNull().references(() => huntInvitations.id),
  participantUserId: varchar("participant_user_id").notNull().references(() => users.id),
  transcribedText: text("transcribed_text").notNull(),
  sessionNumber: integer("session_number").notNull(), // Which såt session
  standName: varchar("stand_name"), // Which pass/stand the observation is from
  submittedAt: timestamp("submitted_at").defaultNow(),
  huntDate: date("hunt_date").notNull(),
});

// Wildlife observations table - structured data from voice recognition
export const wildlifeObservations = pgTable("wildlife_observations", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  huntId: integer("hunt_id").references(() => hunts.id, { onDelete: "cascade" }),
  propertyId: integer("property_id").references(() => huntingProperties.id, { onDelete: "cascade" }),
  originalText: text("original_text").notNull(), // Raw voice input: "Jag såg två rådjur och en älgko"
  parsedAnimals: jsonb("parsed_animals").notNull(), // [{"species": "rådjur", "count": 2}, {"species": "älg", "count": 1, "type": "ko"}]
  latitude: decimal("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: decimal("longitude", { precision: 10, scale: 7 }).notNull(),
  standName: varchar("stand_name"), // Which pass/stand the observation is from
  sessionNumber: integer("session_number"), // Which såt session
  observationTime: timestamp("observation_time").defaultNow(),
  huntDate: date("hunt_date").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Chat messages table for friend communication
export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  fromUserId: varchar("from_user_id").notNull().references(() => users.id),
  toUserId: varchar("to_user_id").notNull().references(() => users.id),
  message: text("message").notNull(),
  huntId: integer("hunt_id").references(() => hunts.id), // Optional reference to a hunt
  isRead: boolean("is_read").$default(() => false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Hunt likes table for friend interactions
export const huntLikes = pgTable("hunt_likes", {
  id: serial("id").primaryKey(),
  huntId: integer("hunt_id").notNull().references(() => hunts.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  uniqueLike: unique("unique_hunt_like").on(table.huntId, table.userId), // One like per user per hunt
}));

// Hunt comments table for friend interactions
export const huntComments = pgTable("hunt_comments", {
  id: serial("id").primaryKey(),
  huntId: integer("hunt_id").notNull().references(() => hunts.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  comment: text("comment").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Jaktminneskort table for custom jaktminnen wall designs
export const trophyCards = pgTable("trophy_cards", {
  id: serial("id").primaryKey(),
  species: varchar("species").notNull().unique(),
  imageUrl: text("image_url").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Hunting properties table
export const huntingProperties = pgTable("hunting_properties", {
  id: serial("id").primaryKey(),
  ownerId: varchar("owner_id", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  // Store boundary as GeoJSON polygon coordinates
  boundaryCoordinates: jsonb("boundary_coordinates").notNull(), // [[lat, lng], [lat, lng], ...]
  centerLatitude: real("center_latitude").notNull(),
  centerLongitude: real("center_longitude").notNull(),
  badgeUrl: text("badge_url"), // URL to property badge image
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Hunting areas table - multiple areas can belong to one property
export const huntingAreas = pgTable("hunting_areas", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => huntingProperties.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  // Store boundary as GeoJSON polygon coordinates
  boundaryCoordinates: jsonb("boundary_coordinates").notNull(), // [[lat, lng], [lat, lng], ...]
  centerLatitude: real("center_latitude").notNull(),
  centerLongitude: real("center_longitude").notNull(),
  weHuntCategory: varchar("wehunt_category", { length: 50 }), // boundaries, stands, passes, other for WeHunt imported data
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Hunting stands/passes table (jaktpass)
export const huntingStands = pgTable("hunting_stands", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => huntingProperties.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description").default(""),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  standType: varchar("stand_type", { length: 100 }).default("tower").notNull(), // tower, ground, elevated, etc.
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Wildlife images table for admin-uploaded Nordic species images
export const wildlifeImages = pgTable("wildlife_images", {
  id: serial("id").primaryKey(),
  species: varchar("species", { length: 100 }).notNull(), // "Vildsvin", "Rådjur", "Älg", "Kronhjort", "Dovhjort", "Ren"
  imageUrl: text("image_url").notNull(), // Base64 encoded image or file path
  fileName: varchar("file_name", { length: 255 }).notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
});

// Enhanced GPS Dog Trackers table - Swedish market support
export const dogTrackers = pgTable("dog_trackers", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  dogName: varchar("dog_name", { length: 255 }).notNull(),
  breed: varchar("breed", { length: 100 }),
  trackerId: varchar("tracker_id", { length: 100 }).notNull().unique(), // GPS device ID
  // Enhanced Swedish GPS collar support
  trackerType: varchar("tracker_type", { length: 50 }).notNull(), // "garmin_alpha", "tractive", "minifinder_rex", "tracker_artemis", "easyhunt_etrack"
  trackerModel: varchar("tracker_model", { length: 100 }), // "Alpha_300i", "Rex", "Artemis", "eTrack_Pro"
  deviceSerialNumber: varchar("device_serial_number", { length: 100 }), // Physical device serial
  // API and connectivity
  apiCredentials: text("api_credentials"), // Encrypted credentials for API access
  subscriptionActive: boolean("subscription_active").default(true), // Cellular subscription status
  subscriptionExpiry: timestamp("subscription_expiry"), // When cellular plan expires
  // Enhanced tracking capabilities
  batteryLevel: integer("battery_level").default(100), // 0-100%
  signalStrength: integer("signal_strength"), // Cellular/GPS signal quality (0-100)
  isActive: boolean("is_active").default(true).notNull(),
  lastSeen: timestamp("last_seen"),
  // Hunting-specific features for Swedish collars
  barkCounter: integer("bark_counter").default(0), // Daily bark count
  ledStatus: boolean("led_status").default(false), // LED beacon control
  buzzerStatus: boolean("buzzer_status").default(false), // Sound buzzer control
  soundRecording: boolean("sound_recording").default(false), // Audio recording capability
  // Device configuration
  trackingInterval: integer("tracking_interval").default(30), // Position update frequency in seconds
  geofenceRadius: integer("geofence_radius").default(1000), // Safety perimeter in meters  
  temperatureStatus: varchar("temperature_status", { length: 20 }), // "normal", "cold", "hot", "extreme"
  workingRange: integer("working_range"), // Effective range in meters
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// GPS Dog Positions table (real-time tracking data)
export const dogPositions = pgTable("dog_positions", {
  id: serial("id").primaryKey(),
  trackerId: integer("tracker_id").notNull().references(() => dogTrackers.id, { onDelete: "cascade" }),
  huntId: integer("hunt_id").references(() => hunts.id, { onDelete: "cascade" }), // Optional: link to specific hunt
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  altitude: real("altitude"), // meters above sea level
  speed: real("speed"), // km/h
  heading: real("heading"), // degrees 0-360
  accuracy: real("accuracy"), // GPS accuracy in meters
  batteryLevel: integer("battery_level"), // 0-100%
  temperature: real("temperature"), // collar temperature sensor
  activity: varchar("activity", { length: 50 }).default("unknown"), // running, pointing, resting, barking
  timestamp: timestamp("timestamp").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Dog Activity Events table (special events like pointing, barking)
export const dogActivityEvents = pgTable("dog_activity_events", {
  id: serial("id").primaryKey(),
  trackerId: integer("tracker_id").notNull().references(() => dogTrackers.id, { onDelete: "cascade" }),
  huntId: integer("hunt_id").references(() => hunts.id, { onDelete: "cascade" }),
  eventType: varchar("event_type", { length: 50 }).notNull(), // pointing, barking, fast_movement, low_battery
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  duration: integer("duration"), // seconds for events with duration
  intensity: integer("intensity"), // 1-10 scale for barking intensity, movement speed, etc.
  description: text("description"),
  timestamp: timestamp("timestamp").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Safety alerts for proximity warnings between dogs and hunters
export const safetyAlerts = pgTable("safety_alerts", {
  id: serial("id").primaryKey(),
  huntId: integer("hunt_id").references(() => hunts.id, { onDelete: "cascade" }),
  alertType: varchar("alert_type", { length: 50 }).notNull(), // dog_hunter_proximity, dog_boundary_exit, low_battery
  trackerId: integer("tracker_id").references(() => dogTrackers.id),
  hunterUserId: integer("hunter_user_id").references(() => users.id),
  distance: real("distance"), // Distance in meters when alert triggered
  severity: varchar("severity", { length: 20 }).notNull(), // low, medium, high, critical
  message: text("message").notNull(),
  acknowledged: boolean("acknowledged").default(false),
  acknowledgedBy: integer("acknowledged_by").references(() => users.id),
  acknowledgedAt: timestamp("acknowledged_at"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  latitude: real("latitude"),
  longitude: real("longitude"),
});

// Game contact detection events - AI-based wildlife encounter detection
export const gameContactEvents = pgTable("game_contact_events", {
  id: serial("id").primaryKey(),
  trackerId: integer("tracker_id").notNull().references(() => dogTrackers.id, { onDelete: "cascade" }),
  huntId: integer("hunt_id").references(() => hunts.id),
  contactType: varchar("contact_type", { length: 50 }).notNull(), // scent_trail, visual_contact, pursuit, point
  confidence: real("confidence").notNull(), // AI confidence 0-1
  gameSpecies: varchar("game_species", { length: 100 }), // Predicted species
  activityPattern: jsonb("activity_pattern"), // Speed, direction changes, bark patterns
  duration: integer("duration"), // Duration in seconds
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  startLatitude: real("start_latitude").notNull(),
  startLongitude: real("start_longitude").notNull(),
  endLatitude: real("end_latitude"),
  endLongitude: real("end_longitude"),
  trailCoordinates: jsonb("trail_coordinates"), // Array of GPS points during contact
  notifiedHunters: jsonb("notified_hunters"), // Array of user IDs notified
  verified: boolean("verified").default(false),
  verifiedBy: integer("verified_by").references(() => users.id),
  verifiedAt: timestamp("verified_at"),
});

// Hunt dog assignments - which dogs are active in which hunts for universal visibility
export const huntDogAssignments = pgTable("hunt_dog_assignments", {
  id: serial("id").primaryKey(),
  huntId: integer("hunt_id").notNull().references(() => hunts.id, { onDelete: "cascade" }),
  trackerId: integer("tracker_id").notNull().references(() => dogTrackers.id, { onDelete: "cascade" }),
  handlerUserId: integer("handler_user_id").notNull().references(() => users.id),
  role: varchar("role", { length: 50 }).notNull(), // tracking, driving, pointing, blood_trailing
  assignedArea: varchar("assigned_area", { length: 100 }), // Area name or coordinates
  isActive: boolean("is_active").default(true),
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
}, (table) => ({
  huntDogUnique: unique().on(table.huntId, table.trackerId),
}));

// Property invitations table
export const propertyInvitations = pgTable("property_invitations", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => huntingProperties.id, { onDelete: "cascade" }),
  invitedBy: varchar("invited_by", { length: 255 }).notNull(),
  invitedName: varchar("invited_name", { length: 255 }), // full name of invitee
  invitedEmail: varchar("invited_email", { length: 255 }), // nullable - either email or phone required
  invitedPhone: varchar("invited_phone", { length: 50 }), // nullable - either email or phone required
  invitedUserId: varchar("invited_user_id", { length: 255 }), // null until user accepts
  status: varchar("status", { length: 50 }).default("pending").notNull(), // pending, accepted, declined
  role: varchar("role", { length: 50 }).default("hunter").notNull(), // hunter, owner
  permissions: jsonb("permissions").default(["contribute_hunts"]).notNull(), // ["contribute_hunts", "view_analytics"]
  inviteCode: varchar("invite_code", { length: 100 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Property members table (accepted invitations)
export const propertyMembers = pgTable("property_members", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => huntingProperties.id, { onDelete: "cascade" }),
  userId: varchar("user_id", { length: 255 }).notNull(),
  role: varchar("role", { length: 50 }).default("hunter").notNull(), // hunter, owner
  permissions: jsonb("permissions").default(["contribute_hunts"]).notNull(),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
}, (table) => ({
  uniquePropertyUser: unique().on(table.propertyId, table.userId),
}));

// Guest hunter invitations table
export const guestHunterInvitations = pgTable("guest_hunter_invitations", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => huntingProperties.id, { onDelete: "cascade" }),
  createdBy: varchar("created_by", { length: 255 }).notNull(),
  guestName: varchar("guest_name", { length: 255 }).notNull(),
  guestPhone: varchar("guest_phone", { length: 50 }),
  guestEmail: varchar("guest_email", { length: 255 }),
  qrCode: varchar("qr_code", { length: 100 }).notNull().unique(),
  huntStartDate: timestamp("hunt_start_date").notNull(),
  huntEndDate: timestamp("hunt_end_date").notNull(),
  assignedStands: jsonb("assigned_stands").default("[]").notNull(), // Array of stand assignments like [{"standName": "Torn24", "description": "Såt 1"}]
  isActive: boolean("is_active").default(true).notNull(),
  usedAt: timestamp("used_at"), // When guest first accessed
  createdAt: timestamp("created_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
});

// Active hunts table for managing live hunting sessions
export const activeHunts = pgTable("active_hunts", {
  id: serial("id").primaryKey(),
  propertyId: integer("property_id").notNull().references(() => huntingProperties.id, { onDelete: "cascade" }),
  invitationId: integer("invitation_id").references(() => huntInvitations.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 255 }).notNull(),
  huntDate: date("hunt_date").notNull(),
  startTime: varchar("start_time", { length: 10 }).notNull(), // HH:MM format
  endTime: varchar("end_time", { length: 10 }), // HH:MM format
  meetingPoint: text("meeting_point"),
  huntLeaderId: varchar("hunt_leader_id", { length: 255 }).notNull().references(() => users.id),
  huntLeaderName: varchar("hunt_leader_name", { length: 255 }),
  huntLeaderPhone: varchar("hunt_leader_phone", { length: 50 }),
  isActive: boolean("is_active").default(true).notNull(),
  currentSat: integer("current_sat").default(1).notNull(), // Current "Såt" (hunting session)
  totalSats: integer("total_sats").default(1).notNull(), // Total number of "Såt" planned
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Hunter assignments for active hunts
export const hunterAssignments = pgTable("hunter_assignments", {
  id: serial("id").primaryKey(),
  activeHuntId: integer("active_hunt_id").notNull().references(() => activeHunts.id, { onDelete: "cascade" }),
  hunterId: varchar("hunter_id", { length: 255 }).notNull().references(() => users.id),
  hunterName: varchar("hunter_name", { length: 255 }).notNull(),
  hunterEmail: varchar("hunter_email", { length: 255 }),
  hunterPhone: varchar("hunter_phone", { length: 50 }),
  // Current assignment details
  assignedStandId: integer("assigned_stand_id").references(() => huntingStands.id),
  assignedStandName: varchar("assigned_stand_name", { length: 255 }),
  satNumber: integer("sat_number").default(1).notNull(), // Which "Såt" this assignment is for
  // Driver information
  driverId: varchar("driver_id", { length: 255 }).references(() => users.id),
  driverName: varchar("driver_name", { length: 255 }),
  driverPhone: varchar("driver_phone", { length: 50 }),
  vehicleDescription: varchar("vehicle_description", { length: 255 }), // e.g., "black Toyota Tundra"
  // Status tracking
  status: varchar("status", { length: 50 }).default("assigned").notNull(), // assigned, accepted, in_transit, arrived, completed
  acceptedAt: timestamp("accepted_at"),
  arrivedAt: timestamp("arrived_at"),
  // All stand assignments for this hunter (for multi-Såt hunts)
  allAssignments: jsonb("all_assignments").default("[]").notNull(), // [{"satNumber": 1, "standName": "T1"}, {"satNumber": 2, "standName": "S1"}]
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  uniqueHunterSat: unique().on(table.activeHuntId, table.hunterId, table.satNumber),
}));

// Hunter locations for real-time tracking during hunts
export const hunterLocations = pgTable("hunter_locations", {
  id: serial("id").primaryKey(),
  activeHuntId: integer("active_hunt_id").notNull().references(() => activeHunts.id, { onDelete: "cascade" }),
  hunterId: varchar("hunter_id", { length: 255 }).notNull().references(() => users.id),
  hunterName: varchar("hunter_name", { length: 255 }).notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: decimal("longitude", { precision: 10, scale: 7 }).notNull(),
  accuracy: real("accuracy"), // GPS accuracy in meters
  batteryLevel: integer("battery_level"), // Battery percentage
  isAtAssignedStand: boolean("is_at_assigned_stand").default(false).notNull(),
  lastUpdateTime: timestamp("last_update_time").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  uniqueHunterLocation: unique().on(table.activeHuntId, table.hunterId),
}));

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  hunts: many(hunts),
  sentFriendRequests: many(friendships, { relationName: "requester" }),
  receivedFriendRequests: many(friendships, { relationName: "addressee" }),
  notifications: many(notifications),
  sentMessages: many(chatMessages, { relationName: "sender" }),
  receivedMessages: many(chatMessages, { relationName: "receiver" }),
  huntLikes: many(huntLikes),
  huntComments: many(huntComments),
  ownedProperties: many(huntingProperties),
  propertyMemberships: many(propertyMembers),
  sentPropertyInvitations: many(propertyInvitations, { relationName: "inviter" }),
}));

export const huntsRelations = relations(hunts, ({ one, many }) => ({
  user: one(users, {
    fields: [hunts.userId],
    references: [users.id],
  }),
  property: one(huntingProperties, {
    fields: [hunts.propertyId],
    references: [huntingProperties.id],
  }),
  area: one(huntingAreas, {
    fields: [hunts.areaId],
    references: [huntingAreas.id],
  }),
  likes: many(huntLikes),
  comments: many(huntComments),
  images: many(huntImages),
}));

export const huntImagesRelations = relations(huntImages, ({ one }) => ({
  hunt: one(hunts, {
    fields: [huntImages.huntId],
    references: [hunts.id],
  }),
}));

export const friendshipsRelations = relations(friendships, ({ one }) => ({
  requester: one(users, {
    fields: [friendships.requesterId],
    references: [users.id],
    relationName: "requester",
  }),
  addressee: one(users, {
    fields: [friendships.addresseeId],
    references: [users.id],
    relationName: "addressee",
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  fromUser: one(users, {
    fields: [notifications.fromUserId],
    references: [users.id],
  }),
  hunt: one(hunts, {
    fields: [notifications.huntId],
    references: [hunts.id],
  }),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  fromUser: one(users, {
    fields: [chatMessages.fromUserId],
    references: [users.id],
    relationName: "sender",
  }),
  toUser: one(users, {
    fields: [chatMessages.toUserId],
    references: [users.id],
    relationName: "receiver",
  }),
  hunt: one(hunts, {
    fields: [chatMessages.huntId],
    references: [hunts.id],
  }),
}));

export const huntLikesRelations = relations(huntLikes, ({ one }) => ({
  hunt: one(hunts, {
    fields: [huntLikes.huntId],
    references: [hunts.id],
  }),
  user: one(users, {
    fields: [huntLikes.userId],
    references: [users.id],
  }),
}));

export const huntCommentsRelations = relations(huntComments, ({ one }) => ({
  hunt: one(hunts, {
    fields: [huntComments.huntId],
    references: [hunts.id],
  }),
  user: one(users, {
    fields: [huntComments.userId],
    references: [users.id],
  }),
}));

export const wildlifeObservationsRelations = relations(wildlifeObservations, ({ one }) => ({
  user: one(users, {
    fields: [wildlifeObservations.userId],
    references: [users.id],
  }),
  hunt: one(hunts, {
    fields: [wildlifeObservations.huntId],
    references: [hunts.id],
  }),
  property: one(huntingProperties, {
    fields: [wildlifeObservations.propertyId],
    references: [huntingProperties.id],
  }),
}));

export const huntingPropertiesRelations = relations(huntingProperties, ({ one, many }) => ({
  owner: one(users, {
    fields: [huntingProperties.ownerId],
    references: [users.id],
  }),
  hunts: many(hunts),
  areas: many(huntingAreas),
  stands: many(huntingStands),
  invitations: many(propertyInvitations),
  members: many(propertyMembers),
  guestInvitations: many(guestHunterInvitations),
}));

export const huntingAreasRelations = relations(huntingAreas, ({ one, many }) => ({
  property: one(huntingProperties, {
    fields: [huntingAreas.propertyId],
    references: [huntingProperties.id],
  }),
  hunts: many(hunts),
}));

export const huntingStandsRelations = relations(huntingStands, ({ one }) => ({
  property: one(huntingProperties, {
    fields: [huntingStands.propertyId],
    references: [huntingProperties.id],
  }),
}));

export const dogTrackersRelations = relations(dogTrackers, ({ one, many }) => ({
  user: one(users, {
    fields: [dogTrackers.userId],
    references: [users.id],
  }),
  positions: many(dogPositions),
  activityEvents: many(dogActivityEvents),
}));

export const dogPositionsRelations = relations(dogPositions, ({ one }) => ({
  tracker: one(dogTrackers, {
    fields: [dogPositions.trackerId],
    references: [dogTrackers.id],
  }),
  hunt: one(hunts, {
    fields: [dogPositions.huntId],
    references: [hunts.id],
  }),
}));

export const dogActivityEventsRelations = relations(dogActivityEvents, ({ one }) => ({
  tracker: one(dogTrackers, {
    fields: [dogActivityEvents.trackerId],
    references: [dogTrackers.id],
  }),
  hunt: one(hunts, {
    fields: [dogActivityEvents.huntId],
    references: [hunts.id],
  }),
}));

export const propertyInvitationsRelations = relations(propertyInvitations, ({ one }) => ({
  property: one(huntingProperties, {
    fields: [propertyInvitations.propertyId],
    references: [huntingProperties.id],
  }),
  inviter: one(users, {
    fields: [propertyInvitations.invitedBy],
    references: [users.id],
    relationName: "inviter",
  }),
  invitee: one(users, {
    fields: [propertyInvitations.invitedUserId],
    references: [users.id],
  }),
}));

export const propertyMembersRelations = relations(propertyMembers, ({ one }) => ({
  property: one(huntingProperties, {
    fields: [propertyMembers.propertyId],
    references: [huntingProperties.id],
  }),
  user: one(users, {
    fields: [propertyMembers.userId],
    references: [users.id],
  }),
}));

export const guestHunterInvitationsRelations = relations(guestHunterInvitations, ({ one }) => ({
  property: one(huntingProperties, {
    fields: [guestHunterInvitations.propertyId],
    references: [huntingProperties.id],
  }),
  creator: one(users, {
    fields: [guestHunterInvitations.createdBy],
    references: [users.id],
  }),
}));

export const activeHuntsRelations = relations(activeHunts, ({ one, many }) => ({
  property: one(huntingProperties, {
    fields: [activeHunts.propertyId],
    references: [huntingProperties.id],
  }),
  invitation: one(huntInvitations, {
    fields: [activeHunts.invitationId],
    references: [huntInvitations.id],
  }),
  huntLeader: one(users, {
    fields: [activeHunts.huntLeaderId],
    references: [users.id],
  }),
  assignments: many(hunterAssignments),
  locations: many(hunterLocations),
}));

export const hunterAssignmentsRelations = relations(hunterAssignments, ({ one }) => ({
  activeHunt: one(activeHunts, {
    fields: [hunterAssignments.activeHuntId],
    references: [activeHunts.id],
  }),
  hunter: one(users, {
    fields: [hunterAssignments.hunterId],
    references: [users.id],
  }),
  assignedStand: one(huntingStands, {
    fields: [hunterAssignments.assignedStandId],
    references: [huntingStands.id],
  }),
  driver: one(users, {
    fields: [hunterAssignments.driverId],
    references: [users.id],
  }),
}));

export const hunterLocationsRelations = relations(hunterLocations, ({ one }) => ({
  activeHunt: one(activeHunts, {
    fields: [hunterLocations.activeHuntId],
    references: [activeHunts.id],
  }),
  hunter: one(users, {
    fields: [hunterLocations.hunterId],
    references: [users.id],
  }),
}));

// Zod schemas
export const insertHuntSchema = createInsertSchema(hunts).omit({
  id: true,
  userId: true,
  createdAt: true,
});

export const insertDogSchema = createInsertSchema(dogs).omit({
  id: true,
  ownerId: true,
  points: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  name: z.string().min(1, "Hundnamn är obligatoriskt").max(50, "Hundnamn får vara max 50 tecken"),
});

export const insertFriendshipSchema = createInsertSchema(friendships).omit({
  id: true,
  requesterId: true,
  createdAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

export const insertShotLocationSchema = createInsertSchema(shotLocations).omit({
  id: true,
  createdAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
  isRead: true,
});

export const insertHuntLikeSchema = createInsertSchema(huntLikes).omit({
  id: true,
  createdAt: true,
});

export const insertHuntCommentSchema = createInsertSchema(huntComments).omit({
  id: true,
  createdAt: true,
});

// Simple schema without complex validation
export const insertTrophyCardSchema = z.object({
  species: z.string().min(1).max(100),
  imageUrl: z.string().min(10), // Basic length check for image data
});

export const insertHuntingPropertySchema = createInsertSchema(huntingProperties).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  ownerId: true,
});

export const insertHuntingAreaSchema = createInsertSchema(huntingAreas).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  propertyId: true,
});

export const insertHuntingStandSchema = createInsertSchema(huntingStands).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  propertyId: true,
});

export const insertPropertyInvitationSchema = createInsertSchema(propertyInvitations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  invitedEmail: z.string().email("Valid email address is required").min(1, "Email address is required"),
  invitedPhone: z.string().min(1, "Phone number is required"),
});

export const insertPropertyMemberSchema = createInsertSchema(propertyMembers).omit({
  id: true,
  joinedAt: true,
});

export const insertGuestHunterInvitationSchema = createInsertSchema(guestHunterInvitations).omit({
  id: true,
  createdAt: true,
  usedAt: true,
});

export const insertActiveHuntSchema = createInsertSchema(activeHunts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertHunterAssignmentSchema = createInsertSchema(hunterAssignments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  acceptedAt: true,
  arrivedAt: true,
});

export const insertHunterLocationSchema = createInsertSchema(hunterLocations).omit({
  id: true,
  createdAt: true,
  lastUpdateTime: true,
});

export const insertHuntImageSchema = createInsertSchema(huntImages).omit({
  id: true,
  createdAt: true,
});

export const insertWildlifeObservationSchema = createInsertSchema(wildlifeObservations).omit({
  id: true,
  createdAt: true,
  observationTime: true,
});

export const insertWildlifeImageSchema = createInsertSchema(wildlifeImages).omit({
  id: true,
  uploadedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertHunt = z.infer<typeof insertHuntSchema>;
export type Hunt = typeof hunts.$inferSelect;
export type InsertDog = z.infer<typeof insertDogSchema>;
export type Dog = typeof dogs.$inferSelect;
export type InsertFriendship = z.infer<typeof insertFriendshipSchema>;
export type Friendship = typeof friendships.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertShotLocation = z.infer<typeof insertShotLocationSchema>;
export type ShotLocation = typeof shotLocations.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertHuntLike = z.infer<typeof insertHuntLikeSchema>;
export type HuntLike = typeof huntLikes.$inferSelect;
export type InsertHuntComment = z.infer<typeof insertHuntCommentSchema>;
export type HuntComment = typeof huntComments.$inferSelect;
export type InsertTrophyCard = z.infer<typeof insertTrophyCardSchema>;
export type TrophyCard = typeof trophyCards.$inferSelect;
export type AppSetting = typeof appSettings.$inferSelect;
export type InsertAppSetting = typeof appSettings.$inferInsert;
export type InsertHuntingProperty = z.infer<typeof insertHuntingPropertySchema>;
export type HuntingProperty = typeof huntingProperties.$inferSelect;
export type InsertHuntingArea = z.infer<typeof insertHuntingAreaSchema>;
export type HuntingArea = typeof huntingAreas.$inferSelect;
export type InsertHuntingStand = z.infer<typeof insertHuntingStandSchema>;
export type HuntingStand = typeof huntingStands.$inferSelect;

// Dog tracking types
export const insertDogTrackerSchema = createInsertSchema(dogTrackers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastSeen: true,
}).extend({
  trackerId: z.string().min(1, "Tracker ID is required"),
  dogName: z.string().min(1, "Dog name is required"),
  trackerType: z.enum(["garmin_alpha", "tractive", "minifinder_rex", "tracker_artemis", "easyhunt_etrack"]),
  breed: z.string().optional(),
  trackerModel: z.string().optional(),
  deviceSerialNumber: z.string().optional(),
  apiCredentials: z.string().optional(),
  subscriptionActive: z.boolean().default(true),
  trackingInterval: z.number().min(5).max(300).default(30), // 5 seconds to 5 minutes
  geofenceRadius: z.number().min(50).max(5000).default(1000), // 50m to 5km
});

export const insertDogPositionSchema = createInsertSchema(dogPositions).omit({
  id: true,
  createdAt: true,
});

export const insertDogActivityEventSchema = createInsertSchema(dogActivityEvents).omit({
  id: true,
  createdAt: true,
});

export type InsertDogTracker = z.infer<typeof insertDogTrackerSchema>;
export type DogTracker = typeof dogTrackers.$inferSelect;
export type InsertDogPosition = z.infer<typeof insertDogPositionSchema>;
export type DogPosition = typeof dogPositions.$inferSelect;
export type InsertDogActivityEvent = z.infer<typeof insertDogActivityEventSchema>;
export type DogActivityEvent = typeof dogActivityEvents.$inferSelect;
export type InsertPropertyInvitation = z.infer<typeof insertPropertyInvitationSchema>;
export type PropertyInvitation = typeof propertyInvitations.$inferSelect;
export type InsertGuestHunterInvitation = z.infer<typeof insertGuestHunterInvitationSchema>;
export type GuestHunterInvitation = typeof guestHunterInvitations.$inferSelect;
export type InsertPropertyMember = z.infer<typeof insertPropertyMemberSchema>;
export type PropertyMember = typeof propertyMembers.$inferSelect;
export type InsertActiveHunt = z.infer<typeof insertActiveHuntSchema>;
export type ActiveHunt = typeof activeHunts.$inferSelect;
export type InsertHunterAssignment = z.infer<typeof insertHunterAssignmentSchema>;
export type HunterAssignment = typeof hunterAssignments.$inferSelect;
export type InsertHunterLocation = z.infer<typeof insertHunterLocationSchema>;
export type HunterLocation = typeof hunterLocations.$inferSelect;
export type InsertHuntImage = z.infer<typeof insertHuntImageSchema>;
export type HuntImage = typeof huntImages.$inferSelect;
export type InsertWildlifeObservation = z.infer<typeof insertWildlifeObservationSchema>;
export type WildlifeObservation = typeof wildlifeObservations.$inferSelect;

export type InsertWildlifeImage = z.infer<typeof insertWildlifeImageSchema>;
export type WildlifeImage = typeof wildlifeImages.$inferSelect;

// Hunt with user info type for API responses
export type HuntWithUser = Hunt & {
  user: User;
};

// Hunt with primary image URL for list views
export type HuntWithPrimaryImage = Hunt & {
  primaryImageUrl?: string | null;
  propertyName?: string | null;
};

// Swedish hunting species organized by categories according to Jägarnas Riksförbund
export const SPECIES_CATEGORIES = {
  KLÖVVILT: [
    "älg",
    "dovhjort", 
    "kronhjort",
    "mufflonfår",
    "rådjur",
    "vildsvin"
  ],
  ROVDJUR: [
    "björn",
    "grävling",
    "lodjur",
    "mink",
    "mårdhund",
    "räv",
    "varg"
  ],
  SMÅVILT: [
    "bäver",
    "hare",
    "kanin",
    "mård"
  ],
  FÅGEL: [
    "dalripa",
    "ejder",
    "fasan",
    "fjällripa",
    "grågås",
    "gräsand",
    "kanadagås",
    "knipa",
    "kricka",
    "kråka",
    "morkulla",
    "nötskrika",
    "orre",
    "rapphöna",
    "ringduva",
    "storskrak",
    "svärta",
    "sädgås",
    "tjäder"
  ]
} as const;

// Flat list maintaining category order (no alphabetical sort)
export const SPECIES_OPTIONS = [
  ...SPECIES_CATEGORIES.KLÖVVILT,
  ...SPECIES_CATEGORIES.SMÅVILT,
  ...SPECIES_CATEGORIES.ROVDJUR,
  ...SPECIES_CATEGORIES.FÅGEL
];



export const ANIMAL_TYPES = [
  "bock",
  "hondjur", 
  "kalv",
  "ungdjur",
  "tjur",
  "ko",
  "hane",
  "hona",
  "galt",
  "sugga",
  "hylta",
  "kultingar",
  "övrig"
] as const;

export const DOG_ROLES = [
  "spårhund",
  "retriever",
  "drivande",
  "ståndare",
  "blodhund",
  "markörande",
  "apporterande",
  "övrigt"
] as const;

export const AMMUNITION_TYPES = [
  "kula",
  "hagel"
] as const;

export const COUNTRIES = [
  { code: "DK", name: "Danmark", flag: "🇩🇰" },
  { code: "EE", name: "Estland", flag: "🇪🇪" },
  { code: "FI", name: "Finland", flag: "🇫🇮" },
  { code: "IS", name: "Island", flag: "🇮🇸" },
  { code: "LV", name: "Lettland", flag: "🇱🇻" },
  { code: "LT", name: "Litauen", flag: "🇱🇹" },
  { code: "NO", name: "Norge", flag: "🇳🇴" },
  { code: "PL", name: "Polen", flag: "🇵🇱" },
  { code: "SE", name: "Sverige", flag: "🇸🇪" },
  { code: "DE", name: "Tyskland", flag: "🇩🇪" },
  { code: "GB", name: "Storbritannien", flag: "🇬🇧" },
  { code: "FR", name: "Frankrike", flag: "🇫🇷" },
  { code: "AT", name: "Österrike", flag: "🇦🇹" },
  { code: "CH", name: "Schweiz", flag: "🇨🇭" },
  { code: "CZ", name: "Tjeckien", flag: "🇨🇿" },
  { code: "HU", name: "Ungern", flag: "🇭🇺" },
  { code: "SK", name: "Slovakien", flag: "🇸🇰" },
  { code: "SI", name: "Slovenien", flag: "🇸🇮" },
  { code: "HR", name: "Kroatien", flag: "🇭🇷" },
  { code: "RO", name: "Rumänien", flag: "🇷🇴" },
  { code: "BG", name: "Bulgarien", flag: "🇧🇬" },
  { code: "RS", name: "Serbien", flag: "🇷🇸" },
  { code: "BA", name: "Bosnien och Hercegovina", flag: "🇧🇦" },
  { code: "ME", name: "Montenegro", flag: "🇲🇪" },
  { code: "MK", name: "Nordmakedonien", flag: "🇲🇰" },
  { code: "AL", name: "Albanien", flag: "🇦🇱" },
  { code: "GR", name: "Grekland", flag: "🇬🇷" },
  { code: "IT", name: "Italien", flag: "🇮🇹" },
  { code: "ES", name: "Spanien", flag: "🇪🇸" },
  { code: "PT", name: "Portugal", flag: "🇵🇹" },
  { code: "NL", name: "Nederländerna", flag: "🇳🇱" },
  { code: "BE", name: "Belgien", flag: "🇧🇪" },
  { code: "LU", name: "Luxemburg", flag: "🇱🇺" },
  { code: "IE", name: "Irland", flag: "🇮🇪" },
  { code: "RU", name: "Ryssland", flag: "🇷🇺" },
  { code: "US", name: "USA", flag: "🇺🇸" },
  { code: "CA", name: "Kanada", flag: "🇨🇦" },
  { code: "AU", name: "Australien", flag: "🇦🇺" },
  { code: "NZ", name: "Nya Zeeland", flag: "🇳🇿" }
] as const;

// Hunt invitations table for Paperless Post-style invitations
export const huntInvitations = pgTable("hunt_invitations", {
  id: serial("id").primaryKey(),
  creatorId: varchar("creator_id").notNull().references(() => users.id),
  propertyId: integer("property_id").references(() => huntingProperties.id),
  title: varchar("title").notNull(),
  description: text("description"),
  huntForareDescription: text("hunt_forare_description"), // Description for Hundförare och Drev
  huntHosts: jsonb("hunt_hosts"), // [{ name: string, phone?: string, email?: string, isPrimaryContact: boolean }]
  headerImageUrl: varchar("header_image_url"),
  backgroundImageUrl: varchar("background_image_url"),
  // contentBackgroundImageUrl: varchar("content_background_image_url"), // Deprecated: Now using admin-controlled content background
  huntDate: timestamp("hunt_date"),
  huntEndDate: timestamp("hunt_end_date"),
  huntTime: varchar("hunt_time"),
  endTime: varchar("end_time"),
  meetingPoint: varchar("meeting_point"),
  googleMapsAddress: varchar("google_maps_address"),
  radioType: varchar("radio_type").default("open"),
  radioFrequency: varchar("radio_frequency"),
  invitationType: varchar("invitation_type").default("full"), // 'save-the-date' or 'full'
  allowedAnimals: text("allowed_animals").array(),
  animalQuotas: jsonb("animal_quotas"), // { "älg": { count: 2, details: "Minst 4 horn" }, "vildsvin": { count: 5 } }
  securityDetails: text("security_details"),
  securityTemplate: text("security_template"), // Predefined safety template

  autoConnectAcceptedUsers: boolean("auto_connect_accepted_users").default(false),
  huntLeaderName: varchar("hunt_leader_name"),
  huntLeaderPhone: varchar("hunt_leader_phone"),
  huntLeaderEmail: varchar("hunt_leader_email"),
  drivingInstructions: text("driving_instructions"),
  mapsUrl: varchar("maps_url"),
  additionalNotes: text("additional_notes"),
  maxParticipants: integer("max_participants"),
  rsvpDeadline: timestamp("rsvp_deadline"),
  showParticipantsToAll: boolean("show_participants_to_all").default(true),
  status: varchar("status").default("utkast"), // utkast, aktiv, arkiverad
  sendReminderOneWeekBefore: boolean("send_reminder_one_week_before").default(false),
  huntDayConfigs: jsonb("hunt_day_configs"), // Array of hunt day configuration objects with dates, times, meeting points
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Hunt invitation recipients
export const huntInvitationRecipients = pgTable("hunt_invitation_recipients", {
  id: serial("id").primaryKey(),
  invitationId: integer("invitation_id").notNull().references(() => huntInvitations.id, { onDelete: "cascade" }),
  recipientEmail: varchar("recipient_email").notNull(),
  recipientFirstName: varchar("recipient_first_name"),
  recipientLastName: varchar("recipient_last_name"),
  recipientName: varchar("recipient_name"), // Keep for backward compatibility
  recipientPhone: varchar("recipient_phone"), // Phone number field
  recipientRole: varchar("recipient_role").default("Skytt"), // Skytt, Hundförare, Drev
  personalMessage: text("personal_message"), // Personal message for this recipient
  userId: varchar("user_id").references(() => users.id), // If recipient is a registered user
  assignedStands: jsonb("assigned_stands"), // Array of {standName: string, description: string, day?: number}
  status: varchar("status").default("pending"), // pending, accepted, declined
  rsvpAt: timestamp("rsvp_at"),
  isReadByCreator: boolean("is_read_by_creator").default(false), // Track if creator has seen this RSVP response
  plusOnes: integer("plus_ones").default(0),
  specialRequests: text("special_requests"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Hunt invitation states table for saving work in progress
export const huntInvitationStates = pgTable("hunt_invitation_states", {
  id: serial("id").primaryKey(),
  invitationId: integer("invitation_id").notNull().references(() => huntInvitations.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id),
  stateType: varchar("state_type", { length: 50 }).notNull(), // 'pass_assignment', 'draft_invitation'
  // Pass assignment state data
  passFields: jsonb("pass_fields"), // Array of pass objects with positions and assignments
  huntingDayAreas: jsonb("hunting_day_areas"), // Selected Såt areas for each day/session
  daySessionCounts: jsonb("day_session_counts"), // Number of sessions per day
  huntingDayStatus: jsonb("hunting_day_status"), // Status of each day (active/inactive)
  hasAttemptedPassCreation: boolean("has_attempted_pass_creation").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueInvitationUserState: unique().on(table.invitationId, table.userId, table.stateType),
}));

// Relations for hunt invitations
export const huntInvitationsRelations = relations(huntInvitations, ({ one, many }) => ({
  creator: one(users, {
    fields: [huntInvitations.creatorId],
    references: [users.id],
  }),
  property: one(huntingProperties, {
    fields: [huntInvitations.propertyId],
    references: [huntingProperties.id],
  }),
  recipients: many(huntInvitationRecipients),
}));

export const huntInvitationRecipientsRelations = relations(huntInvitationRecipients, ({ one }) => ({
  invitation: one(huntInvitations, {
    fields: [huntInvitationRecipients.invitationId],
    references: [huntInvitations.id],
  }),
  user: one(users, {
    fields: [huntInvitationRecipients.userId],
    references: [users.id],
  }),
}));

export type HuntInvitation = typeof huntInvitations.$inferSelect;
export type InsertHuntInvitation = typeof huntInvitations.$inferInsert;
export type HuntInvitationRecipient = typeof huntInvitationRecipients.$inferSelect;
export type InsertHuntInvitationRecipient = typeof huntInvitationRecipients.$inferInsert;
export type HuntInvitationState = typeof huntInvitationStates.$inferSelect;
export type InsertHuntInvitationState = typeof huntInvitationStates.$inferInsert;

export const insertHuntInvitationSchema = createInsertSchema(huntInvitations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  animalQuotas: z.record(z.object({
    count: z.number(),
    details: z.string().optional(),
  })).optional(),
});

export const insertHuntInvitationRecipientSchema = createInsertSchema(huntInvitationRecipients).omit({
  id: true,
  createdAt: true,
});

export const insertHuntInvitationStateSchema = createInsertSchema(huntInvitationStates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Map download request schema
export const insertMapDownloadRequestSchema = createInsertSchema(mapDownloadRequests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  approvedBy: true,
  approvedAt: true,
});

export type MapDownloadRequest = typeof mapDownloadRequests.$inferSelect;
export type InsertMapDownloadRequest = z.infer<typeof insertMapDownloadRequestSchema>;

// Voice observation schema
export const insertVoiceObservationSchema = createInsertSchema(voiceObservations).omit({
  id: true,
  submittedAt: true,
});

export type VoiceObservation = typeof voiceObservations.$inferSelect;
export type InsertVoiceObservation = z.infer<typeof insertVoiceObservationSchema>;
