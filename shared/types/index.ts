export interface User {
  _id: string;
  username: string;
  email: string;
  avatarId?: string;
  role: 'USER' | 'ADMIN';
  createdAt: Date;
  updatedAt: Date;
}

export interface Avatar {
  _id: string;
  name: string;
  imageUrl: string;
  color?: string;
  description?: string;
}

export interface Element {
  _id: string;
  name: string;
  width: number;
  height: number;
  static: boolean;
  imageUrl: string;
  description?: string;
}

export interface SpaceElement {
  elementId: string;
  x: number;
  y: number;
}

export interface Space {
  _id: string;
  name: string;
  width: number;
  height: number;
  thumbnail?: string;
  creatorId: string;
  elements: SpaceElement[];
  createdAt: Date;
  updatedAt: Date;
}

export interface PlayerPosition {
  x: number;
  y: number;
  userId: string;
}

export interface GameUser {
  _id: string;
  username: string;
  avatarId?: string;
  position: PlayerPosition;
}

// WebSocket Message Types
export interface WSMessage {
  type: string;
  payload: any;
}

export interface JoinRoomMessage extends WSMessage {
  type: 'join';
  payload: {
    spaceId: string;
    token: string;
  };
}

export interface MovementMessage extends WSMessage {
  type: 'move';
  payload: {
    x: number;
    y: number;
  };
}

export interface SpaceJoinedMessage extends WSMessage {
  type: 'space-joined';
  payload: {
    spawn: { x: number; y: number };
    users: GameUser[];
  };
}

export interface UserMovementMessage extends WSMessage {
  type: 'movement';
  payload: PlayerPosition;
}

export interface UserJoinedMessage extends WSMessage {
  type: 'user-joined';
  payload: GameUser;
}

export interface UserLeftMessage extends WSMessage {
  type: 'user-left';
  payload: {
    userId: string;
  };
}

export interface MovementRejectedMessage extends WSMessage {
  type: 'movement-rejected';
  payload: {
    reason: string;
  };
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Auth Types
export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterCredentials {
  username: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface JWTPayload {
  userId: string;
  username: string;
  role: string;
  iat: number;
  exp: number;
}