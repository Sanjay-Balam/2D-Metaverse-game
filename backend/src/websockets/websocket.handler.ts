import { RoomManager } from './room.manager';
import type { WSMessage, JoinRoomMessage, MovementMessage } from '../../../shared/types';

export class WebSocketHandler {
  private roomManager: RoomManager;

  constructor() {
    this.roomManager = RoomManager.getInstance();
  }

  // Handle incoming WebSocket messages
  async handleMessage(ws: any, message: string): Promise<void> {
    try {
      const data: WSMessage = JSON.parse(message);
      
      switch (data.type) {
        case 'join':
          await this.handleJoinRoom(ws, data as JoinRoomMessage);
          break;
          
        case 'move':
          this.handleMovement(ws, data as MovementMessage);
          break;
          
        case 'ping':
          ws.send(JSON.stringify({ type: 'pong', payload: {} }));
          break;
          
        default:
          ws.send(JSON.stringify({
            type: 'error',
            payload: { error: `Unknown message type: ${data.type}` }
          }));
      }
    } catch (error: any) {
      console.error('WebSocket message handling error:', error);
      ws.send(JSON.stringify({
        type: 'error',
        payload: { error: 'Invalid message format' }
      }));
    }
  }

  // Handle room join request
  private async handleJoinRoom(ws: any, message: JoinRoomMessage): Promise<void> {
    const { spaceId, token } = message.payload;
    
    if (!spaceId || !token) {
      ws.send(JSON.stringify({
        type: 'error',
        payload: { error: 'Missing spaceId or token' }
      }));
      return;
    }

    const result = await this.roomManager.joinRoom(ws, spaceId, token);
    
    if (!result.success) {
      ws.send(JSON.stringify({
        type: 'join-rejected',
        payload: { error: result.error }
      }));
      return;
    }

    console.log('User successfully joined room:', result.data);
  }

  // Handle movement request
  private handleMovement(ws: any, message: MovementMessage): void {
    // Find user by WebSocket connection
    let userId: string | null = null;
    const allUsers = this.roomManager.getAllRooms();
    
    for (const room of allUsers.values()) {
      for (const [id, gameUser] of room.users) {
        const wsUser = this.roomManager.getUserInfo(id);
        if (wsUser && wsUser.ws === ws) {
          userId = id;
          break;
        }
      }
      if (userId) break;
    }

    if (!userId) {
      ws.send(JSON.stringify({
        type: 'movement-rejected',
        payload: { error: 'User not found in any room' }
      }));
      return;
    }

    const { x, y } = message.payload;
    
    // Validate movement data
    if (typeof x !== 'number' || typeof y !== 'number') {
      ws.send(JSON.stringify({
        type: 'movement-rejected',
        payload: { error: 'Invalid movement coordinates' }
      }));
      return;
    }

    // Snap to grid (50px grid)
    const gridSize = 50;
    const snappedX = Math.round(x / gridSize) * gridSize;
    const snappedY = Math.round(y / gridSize) * gridSize;

    const result = this.roomManager.handleMovement(userId, { 
      x: snappedX, 
      y: snappedY 
    });
    
    if (!result.success) {
      ws.send(JSON.stringify({
        type: 'movement-rejected',
        payload: { error: result.error }
      }));
    }
  }

  // Handle WebSocket connection
  handleConnection(ws: any): void {
    console.log('New WebSocket connection established');
    
    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      payload: { message: 'Connected to game server' }
    }));
  }

  // Handle WebSocket disconnection
  handleDisconnection(ws: any): void {
    console.log('WebSocket connection closed');
    this.roomManager.handleDisconnect(ws);
  }

  // Handle WebSocket errors
  handleError(ws: any, error: Error): void {
    console.error('WebSocket error:', error);
    this.roomManager.handleDisconnect(ws);
  }
}

export default WebSocketHandler;