import {
  users,
  hunts,
  friendships,
  notifications,
  appSettings,
  chatMessages,
  huntLikes,
  huntComments,
  trophyCards,
  type User,
  type UpsertUser,
  type Hunt,
  type InsertHunt,
  type HuntWithUser,
  type Friendship,
  type InsertFriendship,
  type Notification,
  type InsertNotification,
  type InsertChatMessage,
  type ChatMessage,
  type AppSetting,
  type InsertAppSetting,
  type HuntLike,
  type InsertHuntLike,
  type HuntComment,
  type InsertHuntComment,
  type TrophyCard,
  type InsertTrophyCard,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, sql, count, ne } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserProfile(id: string, updates: Partial<Pick<User, 'profileImageUrl' | 'username' | 'country'>>): Promise<User>;
  checkUsernameAvailability(username: string): Promise<boolean>;
  
  // Hunt operations
  createHunt(userId: string, hunt: InsertHunt): Promise<Hunt>;
  getUserHunts(userId: string): Promise<Hunt[]>;
  getHunt(id: number): Promise<Hunt | undefined>;
  updateHunt(id: number, updates: Partial<Hunt>): Promise<Hunt>;
  deleteHunt(id: number): Promise<void>;
  getHuntsBySpecies(userId: string, species: string): Promise<Hunt[]>;
  getTrophySummary(userId: string): Promise<Array<{
    species: string;
    count: number;
    lastHuntDate: string | null;
    bestDistance: number | null;
    lastAmmunitionType: string | null;
    lastAnimalAge: number | null;
    lastAnimalWeight: number | null;
  }>>;
  
  // Friend operations
  sendFriendRequest(requesterId: string, addresseeId: string): Promise<Friendship>;
  acceptFriendRequest(requesterId: string, addresseeId: string): Promise<void>;
  getFriends(userId: string): Promise<User[]>;
  getFriendRequests(userId: string): Promise<Array<Friendship & { requester: User }>>;
  
  // Notification operations
  createNotification(notification: InsertNotification): Promise<Notification>;
  getUserNotifications(userId: string): Promise<Array<Notification & { fromUser: User | null }>>;
  markNotificationRead(id: number): Promise<void>;
  
  // Chat operations
  sendMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getConversation(userId1: string, userId2: string): Promise<Array<ChatMessage & { fromUser: User; toUser: User }>>;
  markMessagesAsRead(fromUserId: string, toUserId: string): Promise<void>;
  getUnreadMessageCount(userId: string): Promise<number>;
  
  // App settings operations
  getAppSetting(key: string): Promise<AppSetting | undefined>;
  setAppSetting(key: string, value: string): Promise<AppSetting>;
  getAppSettings(): Promise<AppSetting[]>;
  
  // Hunt likes operations
  likeHunt(huntId: number, userId: string): Promise<HuntLike>;
  unlikeHunt(huntId: number, userId: string): Promise<void>;
  getHuntLikes(huntId: number): Promise<Array<HuntLike & { user: User }>>;
  isHuntLikedByUser(huntId: number, userId: string): Promise<boolean>;
  
  // Hunt comments operations
  addHuntComment(comment: InsertHuntComment): Promise<HuntComment>;
  getHuntComments(huntId: number): Promise<Array<HuntComment & { user: User }>>;
  deleteHuntComment(commentId: number, userId: string): Promise<void>;
  
  // Trophy card operations
  createTrophyCard(trophyCard: InsertTrophyCard): Promise<TrophyCard>;
  updateTrophyCard(species: string, imageUrl: string): Promise<TrophyCard>;
  getTrophyCard(species: string): Promise<TrophyCard | undefined>;
  getAllTrophyCards(): Promise<TrophyCard[]>;
  deleteTrophyCard(species: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async updateUserProfile(id: string, updates: Partial<Pick<User, 'profileImageUrl' | 'username'>>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async checkUsernameAvailability(username: string): Promise<boolean> {
    const [existingUser] = await db.select().from(users).where(eq(users.username, username));
    return !existingUser;
  }

  // Hunt operations
  async createHunt(userId: string, hunt: InsertHunt): Promise<Hunt> {
    const [newHunt] = await db
      .insert(hunts)
      .values({ ...hunt, userId })
      .returning();
    return newHunt;
  }

  async getUserHunts(userId: string): Promise<Hunt[]> {
    return await db
      .select()
      .from(hunts)
      .where(eq(hunts.userId, userId))
      .orderBy(desc(hunts.huntDate));
  }

  async getHunt(id: number): Promise<Hunt | undefined> {
    const [hunt] = await db.select().from(hunts).where(eq(hunts.id, id));
    return hunt;
  }

  async updateHunt(id: number, updates: Partial<Hunt>): Promise<Hunt> {
    const [hunt] = await db
      .update(hunts)
      .set(updates)
      .where(eq(hunts.id, id))
      .returning();
    return hunt;
  }

  async deleteHunt(id: number): Promise<void> {
    // Delete related records first to avoid foreign key constraint violations
    await db.delete(notifications).where(eq(notifications.huntId, id));
    await db.delete(huntLikes).where(eq(huntLikes.huntId, id));
    await db.delete(huntComments).where(eq(huntComments.huntId, id));
    
    // Now delete the hunt
    await db.delete(hunts).where(eq(hunts.id, id));
  }

  async getHuntsBySpecies(userId: string, species: string): Promise<Hunt[]> {
    return await db
      .select()
      .from(hunts)
      .where(and(eq(hunts.userId, userId), eq(hunts.species, species)))
      .orderBy(desc(hunts.huntDate));
  }

  async getTrophySummary(userId: string): Promise<Array<{
    species: string;
    count: number;
    lastHuntDate: string | null;
    bestDistance: number | null;
    lastAmmunitionType: string | null;
    lastAnimalAge: number | null;
    lastAnimalWeight: number | null;
  }>> {
    const result = await db
      .select({
        species: hunts.species,
        count: count(hunts.id),
        lastHuntDate: sql<string>`MAX(${hunts.huntDate})`,
        bestDistance: sql<number>`MAX(${hunts.shootingDistance})`,
        lastAmmunitionType: sql<string>`(
          SELECT ammunition_type 
          FROM hunts h2 
          WHERE h2.user_id = ${hunts.userId} 
          AND h2.species = ${hunts.species} 
          ORDER BY h2.hunt_date DESC 
          LIMIT 1
        )`,
        lastAnimalAge: sql<number>`(
          SELECT animal_age 
          FROM hunts h2 
          WHERE h2.user_id = ${hunts.userId} 
          AND h2.species = ${hunts.species} 
          ORDER BY h2.hunt_date DESC 
          LIMIT 1
        )`,
        lastAnimalWeight: sql<number>`(
          SELECT animal_weight 
          FROM hunts h2 
          WHERE h2.user_id = ${hunts.userId} 
          AND h2.species = ${hunts.species} 
          ORDER BY h2.hunt_date DESC 
          LIMIT 1
        )`,
      })
      .from(hunts)
      .where(and(eq(hunts.userId, userId), sql`${hunts.species} != ''`))
      .groupBy(hunts.species);

    return result.map(row => ({
      species: row.species,
      count: Number(row.count),
      lastHuntDate: row.lastHuntDate,
      bestDistance: row.bestDistance,
      lastAmmunitionType: row.lastAmmunitionType,
      lastAnimalAge: row.lastAnimalAge,
      lastAnimalWeight: row.lastAnimalWeight,
    }));
  }

  // Friend operations
  async sendFriendRequest(requesterId: string, addresseeId: string): Promise<Friendship> {
    const [friendship] = await db
      .insert(friendships)
      .values({ requesterId, addresseeId, status: "pending" })
      .returning();
    return friendship;
  }

  async acceptFriendRequest(requesterId: string, addresseeId: string): Promise<void> {
    await db
      .update(friendships)
      .set({ status: "accepted" })
      .where(
        and(
          eq(friendships.requesterId, requesterId),
          eq(friendships.addresseeId, addresseeId)
        )
      );
  }

  async getFriends(userId: string): Promise<User[]> {
    const userFriendships = await db
      .select({
        user: users,
      })
      .from(friendships)
      .innerJoin(
        users,
        or(
          and(eq(friendships.requesterId, userId), eq(users.id, friendships.addresseeId)),
          and(eq(friendships.addresseeId, userId), eq(users.id, friendships.requesterId))
        )
      )
      .where(eq(friendships.status, "accepted"));

    return userFriendships.map((f: any) => f.user);
  }

  async getFriendRequests(userId: string): Promise<Array<Friendship & { requester: User }>> {
    const requests = await db
      .select({
        friendship: friendships,
        requester: users,
      })
      .from(friendships)
      .innerJoin(users, eq(friendships.requesterId, users.id))
      .where(
        and(
          eq(friendships.addresseeId, userId),
          eq(friendships.status, "pending")
        )
      );

    return requests.map(r => ({ ...r.friendship, requester: r.requester }));
  }

  // Notification operations
  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db
      .insert(notifications)
      .values(notification)
      .returning();
    return newNotification;
  }

  async getUserNotifications(userId: string): Promise<Array<Notification & { fromUser: User | null }>> {
    const userNotifications = await db
      .select({
        notification: notifications,
        fromUser: users,
      })
      .from(notifications)
      .leftJoin(users, eq(notifications.fromUserId, users.id))
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));

    return userNotifications.map(n => ({ ...n.notification, fromUser: n.fromUser }));
  }

  async markNotificationRead(id: number): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: 1 })
      .where(eq(notifications.id, id));
  }

  // Chat operations
  async sendMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [newMessage] = await db
      .insert(chatMessages)
      .values(message)
      .returning();
    return newMessage;
  }

  async getConversation(userId1: string, userId2: string): Promise<Array<ChatMessage & { fromUser: User; toUser: User }>> {
    // Simplified implementation - get messages and users separately
    const messages = await db
      .select()
      .from(chatMessages)
      .where(
        or(
          and(eq(chatMessages.fromUserId, userId1), eq(chatMessages.toUserId, userId2)),
          and(eq(chatMessages.fromUserId, userId2), eq(chatMessages.toUserId, userId1))
        )
      )
      .orderBy(chatMessages.createdAt);

    // Get user data
    const user1 = await this.getUser(userId1);
    const user2 = await this.getUser(userId2);
    
    if (!user1 || !user2) {
      throw new Error('Users not found');
    }

    return messages.map(message => ({
      ...message,
      fromUser: message.fromUserId === userId1 ? user1 : user2,
      toUser: message.toUserId === userId1 ? user1 : user2,
    }));
  }

  async markMessagesAsRead(fromUserId: string, toUserId: string): Promise<void> {
    await db
      .update(chatMessages)
      .set({ isRead: true })
      .where(
        and(
          eq(chatMessages.fromUserId, fromUserId),
          eq(chatMessages.toUserId, toUserId),
          eq(chatMessages.isRead, false)
        )
      );
  }

  async getUnreadMessageCount(userId: string): Promise<number> {
    const [result] = await db
      .select({ count: count() })
      .from(chatMessages)
      .where(
        and(
          eq(chatMessages.toUserId, userId),
          eq(chatMessages.isRead, false)
        )
      );
    return result.count;
  }

  // App settings operations
  async getAppSetting(key: string): Promise<AppSetting | undefined> {
    const [setting] = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, key));
    return setting;
  }

  async setAppSetting(key: string, value: string): Promise<AppSetting> {
    const [setting] = await db
      .insert(appSettings)
      .values({ key, value })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: {
          value,
          updatedAt: new Date(),
        },
      })
      .returning();
    return setting;
  }

  async getAppSettings(): Promise<AppSetting[]> {
    return await db.select().from(appSettings);
  }

  // Hunt likes operations
  async likeHunt(huntId: number, userId: string): Promise<HuntLike> {
    const [like] = await db
      .insert(huntLikes)
      .values({ huntId, userId })
      .onConflictDoNothing()
      .returning();
    return like;
  }

  async unlikeHunt(huntId: number, userId: string): Promise<void> {
    await db
      .delete(huntLikes)
      .where(and(eq(huntLikes.huntId, huntId), eq(huntLikes.userId, userId)));
  }

  async getHuntLikes(huntId: number): Promise<Array<HuntLike & { user: User }>> {
    return await db
      .select({
        id: huntLikes.id,
        huntId: huntLikes.huntId,
        userId: huntLikes.userId,
        createdAt: huntLikes.createdAt,
        user: users,
      })
      .from(huntLikes)
      .innerJoin(users, eq(huntLikes.userId, users.id))
      .where(eq(huntLikes.huntId, huntId))
      .orderBy(desc(huntLikes.createdAt));
  }

  async isHuntLikedByUser(huntId: number, userId: string): Promise<boolean> {
    const [like] = await db
      .select()
      .from(huntLikes)
      .where(and(eq(huntLikes.huntId, huntId), eq(huntLikes.userId, userId)))
      .limit(1);
    return !!like;
  }

  // Hunt comments operations
  async addHuntComment(comment: InsertHuntComment): Promise<HuntComment> {
    const [newComment] = await db
      .insert(huntComments)
      .values(comment)
      .returning();
    return newComment;
  }

  async getHuntComments(huntId: number): Promise<Array<HuntComment & { user: User }>> {
    return await db
      .select({
        id: huntComments.id,
        huntId: huntComments.huntId,
        userId: huntComments.userId,
        comment: huntComments.comment,
        createdAt: huntComments.createdAt,
        user: users,
      })
      .from(huntComments)
      .innerJoin(users, eq(huntComments.userId, users.id))
      .where(eq(huntComments.huntId, huntId))
      .orderBy(huntComments.createdAt);
  }

  async deleteHuntComment(commentId: number, userId: string): Promise<void> {
    await db
      .delete(huntComments)
      .where(and(eq(huntComments.id, commentId), eq(huntComments.userId, userId)));
  }

  // Trophy card operations
  async createTrophyCard(trophyCard: InsertTrophyCard): Promise<TrophyCard> {
    const [newCard] = await db
      .insert(trophyCards)
      .values(trophyCard)
      .returning();
    return newCard;
  }

  async updateTrophyCard(species: string, imageUrl: string): Promise<TrophyCard> {
    console.log("=== STORAGE updateTrophyCard ===");
    console.log("Input species:", species, "type:", typeof species);
    console.log("Input imageUrl type:", typeof imageUrl, "length:", imageUrl.length);
    console.log("ImageUrl sample:", imageUrl.substring(0, 100));
    
    try {
      // Use raw SQL to completely bypass Drizzle validation
      console.log("Executing raw SQL INSERT/UPDATE...");
      const result = await db.execute(sql`
        INSERT INTO trophy_cards (species, image_url, created_at, updated_at)
        VALUES (${species}, ${imageUrl}, NOW(), NOW())
        ON CONFLICT (species) 
        DO UPDATE SET 
          image_url = EXCLUDED.image_url,
          updated_at = NOW()
        RETURNING id, species, image_url, created_at, updated_at
      `);
      
      console.log("Raw SQL executed successfully");
      console.log("Result rows length:", result.rows.length);
      
      const row = result.rows[0] as any;
      console.log("First row:", row);
      
      const trophyCard = {
        id: row.id,
        species: row.species,
        imageUrl: row.image_url,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
      
      console.log("Returning trophy card:", trophyCard);
      return trophyCard;
    } catch (error) {
      console.error("Error in updateTrophyCard storage:", error);
      console.error("Error details:", error instanceof Error ? error.message : error);
      throw error;
    }
  }

  async getTrophyCard(species: string): Promise<TrophyCard | undefined> {
    const result = await db.execute(sql`
      SELECT * FROM trophy_cards WHERE species = ${species} LIMIT 1
    `);
    
    if (result.rows.length === 0) return undefined;
    
    const row = result.rows[0] as any;
    return {
      id: row.id,
      species: row.species,
      imageUrl: row.image_url,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async getAllTrophyCards(): Promise<TrophyCard[]> {
    const result = await db.execute(sql`
      SELECT * FROM trophy_cards ORDER BY species
    `);
    
    return result.rows.map((row: any) => ({
      id: row.id,
      species: row.species,
      imageUrl: row.image_url,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  async deleteTrophyCard(species: string): Promise<void> {
    await db.execute(sql`
      DELETE FROM trophy_cards WHERE species = ${species}
    `);
  }
}

export const storage = new DatabaseStorage();
