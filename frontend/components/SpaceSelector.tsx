'use client';

import React, { useEffect, useState } from 'react';
import { spaceApi } from '../lib/api';
import type { Space } from '../types';

interface SpaceSelectorProps {
  onSpaceSelect: (spaceId: string) => void;
}

export const SpaceSelector: React.FC<SpaceSelectorProps> = ({ onSpaceSelect }) => {
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newSpaceName, setNewSpaceName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    loadSpaces();
  }, []);

  const loadSpaces = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const userSpaces = await spaceApi.getMySpaces();
      setSpaces(userSpaces);
    } catch (error: any) {
      console.error('Failed to load spaces:', error);
      setError(error.response?.data?.error || 'Failed to load spaces');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newSpaceName.trim()) return;

    try {
      setIsCreating(true);
      const newSpace = await spaceApi.createSpace({
        name: newSpaceName.trim(),
        width: 1000,
        height: 1000,
      });
      
      setSpaces(prev => [newSpace, ...prev]);
      setNewSpaceName('');
      setShowCreateForm(false);
      
      // Automatically select the new space
      onSpaceSelect(newSpace._id);
    } catch (error: any) {
      console.error('Failed to create space:', error);
      setError(error.response?.data?.error || 'Failed to create space');
    } finally {
      setIsCreating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600">Loading spaces...</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Choose Your Space
        </h1>
        <p className="text-gray-600">
          Select a space to enter or create a new one
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      {/* Create new space form */}
      {showCreateForm && (
        <div className="mb-8 p-6 bg-blue-50 rounded-lg border border-blue-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Space</h3>
          <form onSubmit={handleCreateSpace} className="flex gap-4">
            <input
              type="text"
              value={newSpaceName}
              onChange={(e) => setNewSpaceName(e.target.value)}
              placeholder="Enter space name"
              required
              disabled={isCreating}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
            />
            <button
              type="submit"
              disabled={isCreating || !newSpaceName.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-400"
            >
              {isCreating ? 'Creating...' : 'Create'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(false);
                setNewSpaceName('');
                setError(null);
              }}
              disabled={isCreating}
              className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 disabled:bg-gray-400"
            >
              Cancel
            </button>
          </form>
        </div>
      )}

      {/* Create space button */}
      {!showCreateForm && (
        <div className="mb-8 text-center">
          <button
            onClick={() => setShowCreateForm(true)}
            className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
          >
            + Create New Space
          </button>
        </div>
      )}

      {/* Spaces grid */}
      {spaces.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <svg className="mx-auto h-16 w-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h8" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 14h6" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No spaces yet</h3>
          <p className="text-gray-500 mb-4">Create your first space to get started!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {spaces.map((space) => (
            <div
              key={space._id}
              className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow border border-gray-200 overflow-hidden cursor-pointer"
              onClick={() => onSpaceSelect(space._id)}
            >
              {/* Space thumbnail/preview */}
              <div className="h-48 bg-gradient-to-br from-blue-400 to-purple-500 relative">
                {space.thumbnail ? (
                  <img
                    src={space.thumbnail}
                    alt={space.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-white text-center">
                      <div className="text-4xl mb-2">🌍</div>
                      <p className="font-medium">Virtual Space</p>
                    </div>
                  </div>
                )}
                
                {/* Dimensions overlay */}
                <div className="absolute top-2 right-2 bg-black bg-opacity-50 text-white px-2 py-1 rounded text-xs">
                  {space.width} × {space.height}
                </div>
              </div>

              {/* Space info */}
              <div className="p-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-2 truncate">
                  {space.name}
                </h3>
                
                <div className="flex items-center justify-between text-sm text-gray-500">
                  <span>
                    {space.elements?.length || 0} elements
                  </span>
                  <span>
                    {new Date(space.createdAt).toLocaleDateString()}
                  </span>
                </div>

                {/* Enter button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSpaceSelect(space._id);
                  }}
                  className="w-full mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
                >
                  Enter Space
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SpaceSelector;