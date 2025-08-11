import type { GameUser, PlayerPosition } from '../../../shared/types';
import { AuthService } from '../services/auth.service';
import { gameService } from '../services/database.service';

export interface Room {
  id: string;
  users: Map<string, GameUser>;
  spaceData?: any;
}

export interface WSUser {
  id: string;
  ws: any;
  gameUser: GameUser;
  roomId?: string;
}

export class RoomManager {
  private static instance: RoomManager;
  private rooms: Map<string, Room> = new Map();
  private users: Map<string, WSUser> = new Map();
  private DATABASE_NAME = process.env.DATABASE_NAME || 'metaverse-game';

  static getInstance(): RoomManager {
    if (!RoomManager.instance) {
      RoomManager.instance = new RoomManager();
    }
    return RoomManager.instance;
  }

  // User joins a room/space
  async joinRoom(ws: any, spaceId: string, token: string): Promise<{
    success: boolean;
    data?: any;
    error?: string;
  }> {
    try {
      // Verify user authentication
      const payload = AuthService.verifyToken(token);
      if (!payload) {
        return { success: false, error: 'Invalid token' };
      }

      // Get user data
      const userResult = await AuthService.validateUser(this.DATABASE_NAME, payload.userId);
      if (!userResult.success) {
        return { success: false, error: 'User not found' };
      }

      // Get space data
      const spaceResult = await gameService.getSpaceById(this.DATABASE_NAME, spaceId);
      if (!spaceResult.success) {
        return { success: false, error: 'Space not found' };
      }

      const space = spaceResult.data;
      const user = userResult.data;

      // Remove user from previous room if exists
      this.leaveRoom(payload.userId);

      // Create room if doesn't exist
      if (!this.rooms.has(spaceId)) {
        this.rooms.set(spaceId, {
          id: spaceId,
          users: new Map(),
          spaceData: space
        });
      }

      const room = this.rooms.get(spaceId)!;
      
      // Generate spawn position (avoid collisions)
      const spawn = this.generateSpawnPosition(room, space);

      // Create game user
      const gameUser: GameUser = {
        _id: user._id,
        username: user.username,
        avatarId: user.avatarId,
        position: { x: spawn.x, y: spawn.y, userId: user._id }
      };

      // Add user to room and users map
      room.users.set(user._id, gameUser);
      this.users.set(user._id, {
        id: user._id,
        ws,
        gameUser,
        roomId: spaceId
      });

      // Send room data to joining user
      ws.send(JSON.stringify({
        type: 'space-joined',
        payload: {
          spawn,
          users: Array.from(room.users.values()),
          space: {
            id: space._id,
            name: space.name,
            width: space.width,
            height: space.height,
            elements: space.elements
          }
        }
      }));

      // Notify other users in the room
      this.broadcastToRoom(spaceId, {
        type: 'user-joined',
        payload: gameUser
      }, user._id);

      console.log(`User ${user.username} joined space ${space.name}`);
      
      return { success: true, data: { room: spaceId, user: gameUser } };
    } catch (error: any) {
      console.error('Join room error:', error);
      return { success: false, error: error.message || 'Failed to join room' };
    }
  }

  // User leaves room
  leaveRoom(userId: string): void {
    const wsUser = this.users.get(userId);
    if (!wsUser || !wsUser.roomId) return;

    const room = this.rooms.get(wsUser.roomId);
    if (room) {
      room.users.delete(userId);
      
      // Notify other users
      this.broadcastToRoom(wsUser.roomId, {
        type: 'user-left',
        payload: { userId }
      }, userId);

      // Remove empty rooms
      if (room.users.size === 0) {
        this.rooms.delete(wsUser.roomId);
      }

      console.log(`User ${wsUser.gameUser.username} left room ${wsUser.roomId}`);
    }

    this.users.delete(userId);
  }

  // Handle user movement
  handleMovement(userId: string, position: { x: number; y: number }): {
    success: boolean;
    error?: string;
  } {
    const wsUser = this.users.get(userId);
    if (!wsUser || !wsUser.roomId) {
      return { success: false, error: 'User not in room' };
    }

    const room = this.rooms.get(wsUser.roomId);
    if (!room) {
      return { success: false, error: 'Room not found' };
    }

    // Validate movement (basic bounds checking)
    const space = room.spaceData;
    if (!this.isValidPosition(position, space)) {
      return { success: false, error: 'Invalid position' };
    }

    // Update user position
    wsUser.gameUser.position = { ...position, userId };
    room.users.set(userId, wsUser.gameUser);

    // Broadcast movement to other users in room
    this.broadcastToRoom(wsUser.roomId, {
      type: 'movement',
      payload: wsUser.gameUser.position
    }, userId);

    return { success: true };
  }

  // Broadcast message to all users in room except sender
  private broadcastToRoom(roomId: string, message: any, excludeUserId?: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    room.users.forEach((gameUser, userId) => {
      if (userId === excludeUserId) return;
      
      const wsUser = this.users.get(userId);
      if (wsUser && wsUser.ws.readyState === 1) { // WebSocket.OPEN
        wsUser.ws.send(JSON.stringify(message));
      }
    });
  }

  // Generate spawn position that doesn't collide with other users
  private generateSpawnPosition(room: Room, space: any): { x: number; y: number } {
    const gridSize = 50; // 50px grid
    const maxAttempts = 100;
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const x = Math.floor(Math.random() * (space.width / gridSize)) * gridSize;
      const y = Math.floor(Math.random() * (space.height / gridSize)) * gridSize;
      
      // Check if position is free
      let collision = false;
      for (const user of room.users.values()) {
        if (Math.abs(user.position.x - x) < gridSize && 
            Math.abs(user.position.y - y) < gridSize) {
          collision = true;
          break;
        }
      }
      
      if (!collision) {
        return { x, y };
      }
    }
    
    // Fallback to random position if no free space found
    return {
      x: Math.floor(Math.random() * (space.width / gridSize)) * gridSize,
      y: Math.floor(Math.random() * (space.height / gridSize)) * gridSize
    };
  }

  // Validate if position is within bounds
  private isValidPosition(position: { x: number; y: number }, space: any): boolean {
    return position.x >= 0 && 
           position.x < space.width && 
           position.y >= 0 && 
           position.y < space.height;
  }

  // Get room info
  getRoomInfo(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  // Get user info
  getUserInfo(userId: string): WSUser | undefined {
    return this.users.get(userId);
  }

  // Get all rooms
  getAllRooms(): Map<string, Room> {
    return this.rooms;
  }

  // Handle WebSocket disconnect
  handleDisconnect(ws: any): void {
    // Find user by WebSocket connection
    let disconnectedUserId: string | null = null;
    
    for (const [userId, wsUser] of this.users.entries()) {
      if (wsUser.ws === ws) {
        disconnectedUserId = userId;
        break;
      }
    }
    
    if (disconnectedUserId) {
      this.leaveRoom(disconnectedUserId);
    }
  }
}

export default RoomManager;