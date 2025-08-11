'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';
import type { GameUser, Space, GameConfig, Controls } from '../types';

interface GameCanvasProps {
  space: Space;
  currentUser: GameUser;
  players: Map<string, GameUser>;
  onMove: (x: number, y: number) => void;
}

const DEFAULT_CONFIG: GameConfig = {
  canvasWidth: 800,
  canvasHeight: 600,
  gridSize: 50,
  playerSize: 40,
  backgroundColor: '#f3f4f6',
  gridColor: '#e5e7eb',
};

export const GameCanvas: React.FC<GameCanvasProps> = ({
  space,
  currentUser,
  players,
  onMove,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const [controls, setControls] = useState<Controls>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const [camera, setCamera] = useState({ x: 0, y: 0 });

  // Calculate canvas size based on space
  const config: GameConfig = {
    ...DEFAULT_CONFIG,
    canvasWidth: Math.min(space.width, 800),
    canvasHeight: Math.min(space.height, 600),
  };

  // Handle keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          setControls(prev => ({ ...prev, up: true }));
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          setControls(prev => ({ ...prev, down: true }));
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          setControls(prev => ({ ...prev, left: true }));
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          setControls(prev => ({ ...prev, right: true }));
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          setControls(prev => ({ ...prev, up: false }));
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          setControls(prev => ({ ...prev, down: false }));
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          setControls(prev => ({ ...prev, left: false }));
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          setControls(prev => ({ ...prev, right: false }));
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Handle player movement
  useEffect(() => {
    const movePlayer = () => {
      if (!currentUser) return;

      let newX = currentUser.position.x;
      let newY = currentUser.position.y;
      let moved = false;

      if (controls.up && newY > 0) {
        newY = Math.max(0, newY - config.gridSize);
        moved = true;
      }
      if (controls.down && newY < space.height - config.gridSize) {
        newY = Math.min(space.height - config.gridSize, newY + config.gridSize);
        moved = true;
      }
      if (controls.left && newX > 0) {
        newX = Math.max(0, newX - config.gridSize);
        moved = true;
      }
      if (controls.right && newX < space.width - config.gridSize) {
        newX = Math.min(space.width - config.gridSize, newX + config.gridSize);
        moved = true;
      }

      if (moved && (newX !== currentUser.position.x || newY !== currentUser.position.y)) {
        onMove(newX, newY);
      }
    };

    const interval = setInterval(movePlayer, 200); // Move every 200ms
    return () => clearInterval(interval);
  }, [controls, currentUser, space, onMove, config.gridSize]);

  // Update camera to follow current user
  useEffect(() => {
    if (currentUser) {
      const newCameraX = Math.max(0, Math.min(
        space.width - config.canvasWidth,
        currentUser.position.x - config.canvasWidth / 2
      ));
      const newCameraY = Math.max(0, Math.min(
        space.height - config.canvasHeight,
        currentUser.position.y - config.canvasHeight / 2
      ));
      
      setCamera({ x: newCameraX, y: newCameraY });
    }
  }, [currentUser, space, config]);

  // Drawing functions
  const drawGrid = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.strokeStyle = config.gridColor;
    ctx.lineWidth = 1;

    // Vertical lines
    for (let x = 0; x <= space.width; x += config.gridSize) {
      const screenX = x - camera.x;
      if (screenX >= -config.gridSize && screenX <= config.canvasWidth + config.gridSize) {
        ctx.beginPath();
        ctx.moveTo(screenX, 0);
        ctx.lineTo(screenX, config.canvasHeight);
        ctx.stroke();
      }
    }

    // Horizontal lines
    for (let y = 0; y <= space.height; y += config.gridSize) {
      const screenY = y - camera.y;
      if (screenY >= -config.gridSize && screenY <= config.canvasHeight + config.gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, screenY);
        ctx.lineTo(config.canvasWidth, screenY);
        ctx.stroke();
      }
    }
  }, [space, camera, config]);

  const drawPlayer = useCallback((ctx: CanvasRenderingContext2D, player: GameUser, isCurrentUser: boolean) => {
    const screenX = player.position.x - camera.x;
    const screenY = player.position.y - camera.y;

    // Only draw if player is visible
    if (screenX + config.playerSize < 0 || screenX > config.canvasWidth ||
        screenY + config.playerSize < 0 || screenY > config.canvasHeight) {
      return;
    }

    // Draw player circle
    ctx.beginPath();
    ctx.arc(
      screenX + config.playerSize / 2,
      screenY + config.playerSize / 2,
      config.playerSize / 2 - 2,
      0,
      2 * Math.PI
    );
    
    // Different colors for current user vs other players
    if (isCurrentUser) {
      ctx.fillStyle = '#3b82f6'; // Blue for current user
      ctx.strokeStyle = '#1e40af';
      ctx.lineWidth = 3;
    } else {
      ctx.fillStyle = '#ef4444'; // Red for other players
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
    }
    
    ctx.fill();
    ctx.stroke();

    // Draw username
    ctx.fillStyle = '#1f2937';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(
      player.username,
      screenX + config.playerSize / 2,
      screenY - 5
    );
  }, [camera, config]);

  const drawElements = useCallback((ctx: CanvasRenderingContext2D) => {
    // Draw space elements (static objects)
    space.elements?.forEach(element => {
      const screenX = element.x - camera.x;
      const screenY = element.y - camera.y;

      // Only draw if element is visible
      if (screenX + 50 < 0 || screenX > config.canvasWidth ||
          screenY + 50 < 0 || screenY > config.canvasHeight) {
        return;
      }

      // Draw as a simple colored rectangle for now
      ctx.fillStyle = '#8b5cf6';
      ctx.fillRect(screenX, screenY, 40, 40);
      ctx.strokeStyle = '#7c3aed';
      ctx.lineWidth = 2;
      ctx.strokeRect(screenX, screenY, 40, 40);
    });
  }, [space, camera, config]);

  // Main render loop
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = config.backgroundColor;
    ctx.fillRect(0, 0, config.canvasWidth, config.canvasHeight);

    // Draw grid
    drawGrid(ctx);

    // Draw space elements
    drawElements(ctx);

    // Draw all players
    players.forEach((player, playerId) => {
      const isCurrentUser = playerId === currentUser?._id;
      drawPlayer(ctx, player, isCurrentUser);
    });

    // Draw current user on top if not already drawn
    if (currentUser && !players.has(currentUser._id)) {
      drawPlayer(ctx, currentUser, true);
    }

    // Continue animation loop
    animationFrameRef.current = requestAnimationFrame(render);
  }, [currentUser, players, drawGrid, drawElements, drawPlayer, config]);

  // Start render loop
  useEffect(() => {
    render();
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [render]);

  return (
    <div className="flex flex-col items-center space-y-4">
      <div className="border-2 border-gray-300 rounded-lg overflow-hidden shadow-lg">
        <canvas
          ref={canvasRef}
          width={config.canvasWidth}
          height={config.canvasHeight}
          className="block"
          tabIndex={0} // Make canvas focusable for keyboard events
        />
      </div>
      
      {/* Game info */}
      <div className="text-sm text-gray-600 text-center">
        <p><strong>{space.name}</strong> - Use WASD or arrow keys to move</p>
        <p>Position: ({currentUser?.position.x}, {currentUser?.position.y})</p>
        <p>Players online: {players.size + (currentUser ? 1 : 0)}</p>
      </div>
    </div>
  );
};

export default GameCanvas;