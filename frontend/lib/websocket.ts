import type { 
  WSMessage, 
  JoinRoomMessage, 
  MovementMessage,
  SpaceJoinedMessage,
  UserJoinedMessage,
  UserLeftMessage,
  UserMovementMessage,
  MovementRejectedMessage,
  GameUser
} from '../types';

export interface WebSocketManagerOptions {
  url: string;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
}

export interface WebSocketEvents {
  connected: () => void;
  disconnected: () => void;
  spaceJoined: (data: SpaceJoinedMessage['payload']) => void;
  userJoined: (data: GameUser) => void;
  userLeft: (data: { userId: string }) => void;
  userMovement: (data: UserMovementMessage['payload']) => void;
  movementRejected: (data: { reason: string }) => void;
  error: (error: string) => void;
}

export class WebSocketManager {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectInterval: number;
  private maxReconnectAttempts: number;
  private reconnectAttempts: number = 0;
  private isConnecting: boolean = false;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private eventListeners: Partial<WebSocketEvents> = {};

  constructor(options: WebSocketManagerOptions) {
    this.url = options.url;
    this.reconnectInterval = options.reconnectInterval || 3000;
    this.maxReconnectAttempts = options.maxReconnectAttempts || 5;
  }

  // Event listener management
  on<K extends keyof WebSocketEvents>(event: K, listener: WebSocketEvents[K]): void {
    this.eventListeners[event] = listener;
  }

  off<K extends keyof WebSocketEvents>(event: K): void {
    delete this.eventListeners[event];
  }

  private emit<K extends keyof WebSocketEvents>(event: K, ...args: Parameters<WebSocketEvents[K]>): void {
    const listener = this.eventListeners[event] as WebSocketEvents[K] | undefined;
    if (listener) {
      // @ts-ignore - TypeScript has trouble with the spread args
      listener(...args);
    }
  }

  // Connect to WebSocket server
  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        resolve();
        return;
      }

      if (this.isConnecting) {
        reject(new Error('Already connecting'));
        return;
      }

      this.isConnecting = true;
      
      try {
        this.ws = new WebSocket(this.url);

        this.ws.onopen = () => {
          console.log('WebSocket connected');
          this.isConnecting = false;
          this.reconnectAttempts = 0;
          this.emit('connected');
          resolve();
        };

        this.ws.onmessage = (event) => {
          this.handleMessage(event.data);
        };

        this.ws.onclose = (event) => {
          console.log('WebSocket disconnected:', event.code, event.reason);
          this.isConnecting = false;
          this.emit('disconnected');
          
          if (!event.wasClean && this.reconnectAttempts < this.maxReconnectAttempts) {
            this.scheduleReconnect();
          }
        };

        this.ws.onerror = (error) => {
          console.error('WebSocket error:', error);
          this.isConnecting = false;
          this.emit('error', 'Connection error');
          reject(error);
        };

      } catch (error) {
        this.isConnecting = false;
        reject(error);
      }
    });
  }

  // Disconnect from WebSocket server
  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.ws) {
      this.ws.close(1000, 'Client disconnecting');
      this.ws = null;
    }
  }

  // Schedule reconnection attempt
  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;

    this.reconnectAttempts++;
    console.log(`Scheduling reconnect attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect().catch((error) => {
        console.error('Reconnection failed:', error);
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          this.scheduleReconnect();
        }
      });
    }, this.reconnectInterval);
  }

  // Handle incoming messages
  private handleMessage(data: string): void {
    try {
      const message: WSMessage = JSON.parse(data);
      
      switch (message.type) {
        case 'connected':
          console.log('Server connection confirmed');
          break;
          
        case 'space-joined':
          this.emit('spaceJoined', (message as SpaceJoinedMessage).payload);
          break;
          
        case 'user-joined':
          this.emit('userJoined', (message as UserJoinedMessage).payload);
          break;
          
        case 'user-left':
          this.emit('userLeft', (message as UserLeftMessage).payload);
          break;
          
        case 'movement':
          this.emit('userMovement', (message as UserMovementMessage).payload);
          break;
          
        case 'movement-rejected':
          this.emit('movementRejected', (message as MovementRejectedMessage).payload);
          break;
          
        case 'join-rejected':
          this.emit('error', message.payload.error || 'Failed to join room');
          break;
          
        case 'error':
          this.emit('error', message.payload.error || 'Unknown error');
          break;
          
        case 'pong':
          // Handle ping/pong
          break;
          
        default:
          console.warn('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Failed to parse WebSocket message:', error);
      this.emit('error', 'Failed to parse message');
    }
  }

  // Send message to server
  private send(message: WSMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.error('WebSocket is not connected');
      this.emit('error', 'WebSocket is not connected');
    }
  }

  // Join a room/space
  joinRoom(spaceId: string, token: string): void {
    const message: JoinRoomMessage = {
      type: 'join',
      payload: { spaceId, token }
    };
    this.send(message);
  }

  // Send movement
  sendMovement(x: number, y: number): void {
    const message: MovementMessage = {
      type: 'move',
      payload: { x, y }
    };
    this.send(message);
  }

  // Send ping
  ping(): void {
    const message: WSMessage = {
      type: 'ping',
      payload: {}
    };
    this.send(message);
  }

  // Get connection state
  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}

export default WebSocketManager;