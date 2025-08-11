'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import LoginForm from '../components/Auth/LoginForm';
import RegisterForm from '../components/Auth/RegisterForm';
import SpaceSelector from '../components/SpaceSelector';
import Game from '../components/Game';

type AppState = 'loading' | 'auth' | 'spaces' | 'game';
type AuthMode = 'login' | 'register';

export default function Home() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [appState, setAppState] = useState<AppState>('loading');
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated && user) {
        setAppState('spaces');
      } else {
        setAppState('auth');
      }
    }
  }, [isAuthenticated, user, isLoading]);

  const handleAuthSuccess = () => {
    setAppState('spaces');
  };

  const handleSpaceSelect = (spaceId: string) => {
    setSelectedSpaceId(spaceId);
    setAppState('game');
  };

  const handleLeaveGame = () => {
    setSelectedSpaceId(null);
    setAppState('spaces');
  };

  // Loading state
  if (appState === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center space-x-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <span className="text-gray-600">Loading...</span>
        </div>
      </div>
    );
  }

  // Authentication state
  if (appState === 'auth') {
    return (
      <div className="min-h-screen flex items-center justify-center py-12 px-4">
        <div className="w-full max-w-md">
          {authMode === 'login' ? (
            <LoginForm
              onSuccess={handleAuthSuccess}
              switchToRegister={() => setAuthMode('register')}
            />
          ) : (
            <RegisterForm
              onSuccess={handleAuthSuccess}
              switchToLogin={() => setAuthMode('login')}
            />
          )}
        </div>
      </div>
    );
  }

  // Space selection state
  if (appState === 'spaces') {
    return (
      <div className="min-h-screen">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <h1 className="text-xl font-semibold text-gray-900">
                2D Metaverse
              </h1>
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-600">
                  Welcome, {user?.username}
                </span>
                <button
                  onClick={logout}
                  className="text-sm text-red-600 hover:text-red-800"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Space selector */}
        <main className="py-8">
          <SpaceSelector onSpaceSelect={handleSpaceSelect} />
        </main>
      </div>
    );
  }

  // Game state
  if (appState === 'game' && selectedSpaceId) {
    return (
      <div className="min-h-screen">
        {/* Game header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center space-x-4">
                <button
                  onClick={handleLeaveGame}
                  className="text-sm text-blue-600 hover:text-blue-800 flex items-center"
                >
                  ← Back to Spaces
                </button>
                <h1 className="text-xl font-semibold text-gray-900">
                  2D Metaverse Game
                </h1>
              </div>
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-600">
                  Playing as {user?.username}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Game content */}
        <main className="py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Game spaceId={selectedSpaceId} />
          </div>
        </main>
      </div>
    );
  }

  return null;
}
