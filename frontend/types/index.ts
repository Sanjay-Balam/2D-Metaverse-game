// Re-export shared types
export * from '../../shared/types';

// Frontend-specific types
export interface GameState {
  isConnected: boolean;
  currentUser: GameUser | null;
  players: Map<string, GameUser>;
  currentSpace: Space | null;
  isLoading: boolean;
  error: string | null;
}

export interface GameConfig {
  canvasWidth: number;
  canvasHeight: number;
  gridSize: number;
  playerSize: number;
  backgroundColor: string;
  gridColor: string;
}

export interface Controls {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}