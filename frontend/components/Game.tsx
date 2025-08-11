'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { spaceApi } from '../lib/api';
import WebSocketManager from '../lib/websocket';
import GameCanvas from './GameCanvas';
import type { GameState, GameUser, Space } from '../types';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001/ws';

interface GameProps {
  spaceId: string;
}

export const Game: React.FC<GameProps> = ({ spaceId }) => {
  const { user, token } = useAuth();
  const [gameState, setGameState] = useState<GameState>({
    isConnected: false,
    currentUser: null,
    players: new Map(),
    currentSpace: null,
    isLoading: true,
    error: null,
  });
  const [wsManager, setWsManager] = useState<WebSocketManager | null>(null);

  // Initialize WebSocket manager
  useEffect(() => {
    const manager = new WebSocketManager({
      url: WS_URL,
      reconnectInterval: 3000,
      maxReconnectAttempts: 5,
    });

    // Set up event listeners
    manager.on('connected', () => {
      console.log('Connected to game server');
      setGameState(prev => ({ ...prev, isConnected: true, error: null }));
    });

    manager.on('disconnected', () => {
      console.log('Disconnected from game server');
      setGameState(prev => ({ 
        ...prev, 
        isConnected: false,
        players: new Map()
      }));
    });

    manager.on('spaceJoined', (data) => {
      console.log('Joined space:', data);
      
      // Create current user with spawn position
      if (user) {
        const currentUser: GameUser = {
          _id: user._id,
          username: user.username,
          avatarId: user.avatarId,
          position: { x: data.spawn.x, y: data.spawn.y, userId: user._id }
        };

        // Create players map from other users
        const players = new Map<string, GameUser>();
        data.users.forEach((gameUser: GameUser) => {
          if (gameUser._id !== user._id) {
            players.set(gameUser._id, gameUser);
          }
        });

        setGameState(prev => ({
          ...prev,
          currentUser,
          players,
          currentSpace: data.space,
          isLoading: false
        }));
      }
    });

    manager.on('userJoined', (gameUser) => {
      console.log('User joined:', gameUser);
      setGameState(prev => {
        const newPlayers = new Map(prev.players);
        newPlayers.set(gameUser._id, gameUser);
        return { ...prev, players: newPlayers };
      });
    });

    manager.on('userLeft', (data) => {
      console.log('User left:', data);
      setGameState(prev => {
        const newPlayers = new Map(prev.players);
        newPlayers.delete(data.userId);
        return { ...prev, players: newPlayers };
      });
    });

    manager.on('userMovement', (movement) => {
      console.log('User movement:', movement);
      setGameState(prev => {
        const newPlayers = new Map(prev.players);
        const player = newPlayers.get(movement.userId);
        if (player) {
          player.position = movement;
          newPlayers.set(movement.userId, player);
        }
        return { ...prev, players: newPlayers };
      });
    });

    manager.on('movementRejected', (data) => {
      console.warn('Movement rejected:', data.reason);
      setGameState(prev => ({ ...prev, error: data.reason }));
      
      // Clear error after 3 seconds
      setTimeout(() => {
        setGameState(prev => ({ ...prev, error: null }));
      }, 3000);
    });

    manager.on('error', (error) => {
      console.error('WebSocket error:', error);
      setGameState(prev => ({ ...prev, error }));
    });

    setWsManager(manager);

    return () => {
      manager.disconnect();
    };
  }, [user]);

  // Load space data and connect to game
  useEffect(() => {
    const initGame = async () => {
      if (!user || !token || !wsManager) return;

      try {
        // Load space data
        setGameState(prev => ({ ...prev, isLoading: true, error: null }));
        const space = await spaceApi.getSpace(spaceId);
        
        // Connect to WebSocket
        await wsManager.connect();
        
        // Join the space/room
        wsManager.joinRoom(spaceId, token);
        
        setGameState(prev => ({ 
          ...prev, 
          currentSpace: space,
        }));
        
      } catch (error: any) {
        console.error('Failed to initialize game:', error);
        const errorMessage = error.response?.data?.error || error.message || 'Failed to load game';
        setGameState(prev => ({ 
          ...prev, 
          isLoading: false,
          error: errorMessage 
        }));
      }
    };

    initGame();
  }, [user, token, spaceId, wsManager]);

  // Handle player movement
  const handleMove = useCallback((x: number, y: number) => {
    if (wsManager && wsManager.isConnected()) {
      // Optimistically update current user position
      setGameState(prev => {
        if (prev.currentUser) {
          const updatedUser = {
            ...prev.currentUser,
            position: { x, y, userId: prev.currentUser._id }
          };
          return { ...prev, currentUser: updatedUser };
        }
        return prev;
      });

      // Send movement to server
      wsManager.sendMovement(x, y);
    }
  }, [wsManager]);

  // Handle disconnection
  useEffect(() => {
    return () => {
      if (wsManager) {
        wsManager.disconnect();
      }
    };
  }, [wsManager]);

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Please log in to play</p>
      </div>
    );
  }

  if (gameState.isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600">Loading game...</span>
      </div>
    );
  }

  if (gameState.error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="text-red-500 text-center">
          <p className="font-semibold">Game Error</p>
          <p className="text-sm">{gameState.error}</p>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!gameState.currentSpace || !gameState.currentUser) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Waiting for game data...</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Connection status */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div 
            className={`w-3 h-3 rounded-full ${
              gameState.isConnected ? 'bg-green-500' : 'bg-red-500'
            }`}
          />
          <span className="text-sm text-gray-600">
            {gameState.isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        
        <div className="text-sm text-gray-600">
          Players: {gameState.players.size + 1}
        </div>
      </div>

      {/* Game canvas */}
      <GameCanvas
        space={gameState.currentSpace}
        currentUser={gameState.currentUser}
        players={gameState.players}
        onMove={handleMove}
      />

      {/* Error display */}
      {gameState.error && (
        <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {gameState.error}
        </div>
      )}
    </div>
  );
};

export default Game;