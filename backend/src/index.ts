import { Elysia } from 'elysia';
import { websocket } from '@elysiajs/websocket';
import mongoose from 'mongoose';

// Import routes
import { authRoutes } from './routes/auth.routes';
import { spaceRoutes } from './routes/space.routes';
import { elementRoutes } from './routes/element.routes';
import { avatarRoutes } from './routes/avatar.routes';

// Import WebSocket handler
import WebSocketHandler from './websockets/websocket.handler';

// Environment variables
const PORT = process.env.PORT || 3001;
const MONGODB_URL = process.env.MONGODB_URL || 'mongodb://localhost:27017/metaverse-game';

// Initialize WebSocket handler
const wsHandler = new WebSocketHandler();

// Create Elysia app
const app = new Elysia()
  // Add CORS middleware
  .onBeforeHandle(({ set, request }) => {
    // CORS headers
    set.headers['Access-Control-Allow-Origin'] = process.env.FRONTEND_URL || 'http://localhost:3000';
    set.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS';
    set.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    set.headers['Access-Control-Allow-Credentials'] = 'true';

    // Handle preflight requests
    if (request.method === 'OPTIONS') {
      set.status = 200;
      return new Response(null, { status: 200 });
    }
  })

  // Add WebSocket support
  .use(websocket())
  
  // WebSocket endpoint for real-time game features
  .ws('/ws', {
    open(ws) {
      wsHandler.handleConnection(ws);
    },
    
    message(ws, message) {
      if (typeof message === 'string') {
        wsHandler.handleMessage(ws, message);
      } else {
        console.warn('Received non-string message:', message);
      }
    },
    
    close(ws) {
      wsHandler.handleDisconnection(ws);
    },
    
    error(ws, error) {
      wsHandler.handleError(ws, error);
    }
  })

  // Health check endpoint
  .get('/health', () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'metaverse-game-backend'
  }))

  // API routes
  .use(authRoutes)
  .use(spaceRoutes)
  .use(elementRoutes)
  .use(avatarRoutes)

  // Global error handler
  .onError(({ error, set }) => {
    console.error('Global error:', error);
    
    if (error.name === 'ValidationError') {
      set.status = 400;
      return { success: false, error: 'Validation failed', details: error.message };
    }
    
    if (error.name === 'CastError') {
      set.status = 400;
      return { success: false, error: 'Invalid ID format' };
    }
    
    set.status = 500;
    return { success: false, error: 'Internal server error' };
  })

  // 404 handler
  .onAfterHandle(({ response, set, path }) => {
    if (!response && !path.startsWith('/ws')) {
      set.status = 404;
      return { success: false, error: 'Endpoint not found' };
    }
    return response;
  });

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URL);
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

// Start server
const startServer = async () => {
  try {
    await connectDB();
    
    app.listen(PORT, () => {
      console.log(`🚀 Metaverse Game Server is running on http://localhost:${PORT}`);
      console.log(`📡 WebSocket server available at ws://localhost:${PORT}/ws`);
      console.log(`📋 API endpoints:`);
      console.log(`   - POST /api/v1/auth/register`);
      console.log(`   - POST /api/v1/auth/login`);
      console.log(`   - GET  /api/v1/auth/me`);
      console.log(`   - GET  /api/v1/spaces`);
      console.log(`   - POST /api/v1/spaces`);
      console.log(`   - GET  /api/v1/elements`);
      console.log(`   - GET  /api/v1/avatars`);
      console.log(`   - GET  /health`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🔄 Shutting down server...');
  await mongoose.connection.close();
  console.log('✅ MongoDB connection closed');
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('🔄 Shutting down server...');
  await mongoose.connection.close();
  console.log('✅ MongoDB connection closed');
  process.exit(0);
});

// Start the server
startServer();

export default app;