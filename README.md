# 2D Metaverse Game

A real-time multiplayer 2D metaverse game built with Next.js, Elysia, WebSockets, and MongoDB. Players can create spaces, customize avatars, and interact with others in real-time.

## 🎮 Features

### Core Gameplay
- **Real-time Multiplayer**: Multiple players can join the same space simultaneously
- **Grid-based Movement**: Players move on a 50x50 pixel grid using WASD or arrow keys
- **Collision Detection**: Proper collision detection with boundaries and static objects
- **Live Player Tracking**: See other players move in real-time with position synchronization

### Space Management
- **Custom Spaces**: Users can create and customize their own virtual spaces
- **Space Elements**: Add decorative and interactive elements to spaces
- **Dynamic Layouts**: Spaces can be up to 5000x5000 pixels with camera following
- **Space Browsing**: Browse and enter spaces created by other users

### User System
- **Authentication**: JWT-based authentication with registration and login
- **Avatar Customization**: Choose from different avatar styles and colors
- **User Profiles**: User management with role-based permissions (USER/ADMIN)
- **Session Management**: Persistent login sessions with token refresh

### Real-time Features
- **WebSocket Communication**: Real-time bidirectional communication
- **Room Management**: Automatic room joining/leaving with user tracking
- **Live Updates**: Instant updates when users join, leave, or move
- **Connection Handling**: Automatic reconnection with graceful degradation

## 🏗️ Architecture

### Backend (Elysia + MongoDB)
- **API Server**: RESTful API for CRUD operations
- **WebSocket Server**: Real-time game communication
- **Database**: MongoDB with dynamic collections
- **Authentication**: JWT tokens with bcrypt password hashing
- **Room Management**: In-memory room state with MongoDB persistence

### Frontend (Next.js + TypeScript)
- **React Components**: Modular component architecture
- **Canvas Rendering**: HTML5 Canvas for smooth 2D graphics
- **WebSocket Client**: Persistent connection with reconnection logic
- **State Management**: React hooks and context for state management
- **Responsive Design**: Tailwind CSS for responsive UI

### Real-time Communication
```
Client ←→ WebSocket Server ←→ Room Manager ←→ MongoDB
   ↓           ↓                    ↓            ↓
Canvas     Message Routing    User Tracking   Persistence
```

## 📋 Prerequisites

- Node.js 18+ 
- MongoDB (local installation or MongoDB Atlas)
- npm or yarn package manager

## 🚀 Quick Start

### 1. Clone and Setup
```bash
git clone <repository-url>
cd metaverse-game

# Setup backend
cd backend
cp .env.example .env
npm install

# Setup frontend  
cd ../frontend
cp .env.example .env.local
npm install
```

### 2. Configure Environment
**Backend (.env):**
```env
PORT=3001
MONGODB_URL=mongodb://localhost:27017/metaverse-game
DATABASE_NAME=metaverse-game
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=24h
FRONTEND_URL=http://localhost:3000
```

**Frontend (.env.local):**
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=ws://localhost:3001/ws
```

### 3. Start MongoDB
```bash
# If using local MongoDB
mongod

# Or use MongoDB Atlas connection string in .env
```

### 4. Seed Database (Optional)
```bash
cd backend
npm run seed
```

### 5. Start Development Servers
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend  
cd frontend
npm run dev
```

### 6. Access the Game
- Open http://localhost:3000
- Register a new account or use demo accounts:
  - **Admin**: username=`admin`, password=`admin123`
  - **User**: username=`player1`, password=`player123`

## 🎯 Demo Accounts

After running the seed script, you'll have:

| Username | Password | Role | Description |
|----------|----------|------|-------------|
| admin | admin123 | ADMIN | Can create elements and avatars |
| player1 | player123 | USER | Regular player with demo space |

## 🎮 How to Play

1. **Register/Login**: Create an account or use demo credentials
2. **Choose Space**: Select from your spaces or create a new one
3. **Enter Game**: Click "Enter Space" to join the multiplayer game
4. **Move Around**: Use WASD or arrow keys to move your character
5. **Interact**: See other players in real-time as they join and move

### Game Controls
- **W / ↑**: Move up
- **A / ←**: Move left  
- **S / ↓**: Move down
- **D / →**: Move right

## 📚 API Documentation

### Authentication Endpoints
```
POST /api/v1/auth/register   # Create new account
POST /api/v1/auth/login      # Login with credentials  
GET  /api/v1/auth/me         # Get current user info
```

### Space Management
```
GET  /api/v1/spaces          # Get user's spaces
POST /api/v1/spaces          # Create new space
GET  /api/v1/spaces/:id      # Get specific space
PUT  /api/v1/spaces/:id/elements # Update space elements
```

### Game Assets
```
GET  /api/v1/elements        # Get all elements
GET  /api/v1/avatars         # Get all avatars
PUT  /api/v1/avatars/me      # Update user's avatar
```

### WebSocket Events
```javascript
// Client → Server
{ type: "join", payload: { spaceId, token } }
{ type: "move", payload: { x, y } }

// Server → Client  
{ type: "space-joined", payload: { spawn, users, space } }
{ type: "user-joined", payload: { user } }
{ type: "user-left", payload: { userId } }
{ type: "movement", payload: { x, y, userId } }
```

## 🛠️ Development

### Project Structure
```
metaverse-game/
├── frontend/                 # Next.js frontend
│   ├── app/                 # Next.js 13+ app directory
│   ├── components/          # React components
│   ├── hooks/               # Custom React hooks
│   ├── lib/                 # API and WebSocket clients
│   └── types/               # TypeScript type definitions
├── backend/                 # Elysia backend
│   ├── src/
│   │   ├── models/          # MongoDB schemas
│   │   ├── routes/          # API route handlers
│   │   ├── services/        # Business logic services
│   │   ├── websockets/      # WebSocket handlers
│   │   └── types/           # Backend type definitions
│   └── dist/                # Compiled JavaScript
└── shared/                  # Shared type definitions
```

### Available Scripts

**Backend:**
```bash
npm run dev      # Start development server with hot reload
npm run build    # Build TypeScript to JavaScript
npm run start    # Start production server
npm run seed     # Seed database with demo data
```

**Frontend:**
```bash
npm run dev      # Start Next.js development server
npm run build    # Build for production
npm run start    # Start production server
npm run lint     # Run ESLint
```

### Adding New Features

1. **New API Endpoints**: Add routes in `backend/src/routes/`
2. **Database Models**: Add schemas in `backend/src/models/`
3. **Frontend Components**: Add React components in `frontend/components/`
4. **WebSocket Events**: Extend handlers in `backend/src/websockets/`

## 🚀 Production Deployment

### Backend Deployment
1. Build the application: `npm run build`
2. Set production environment variables
3. Start with: `npm start`
4. Use process manager like PM2 for production

### Frontend Deployment  
1. Build the application: `npm run build`
2. Deploy to Vercel, Netlify, or similar platform
3. Configure environment variables in deployment platform

### Database
- Use MongoDB Atlas for production
- Set up proper indexes for performance
- Configure backup and monitoring

## 🔒 Security Considerations

- Change default JWT secret in production
- Use HTTPS for all communications
- Implement rate limiting for API endpoints
- Validate all user inputs
- Use environment variables for sensitive data
- Regular security updates for dependencies

## 🐛 Troubleshooting

### Common Issues

**MongoDB Connection Failed:**
- Ensure MongoDB is running on port 27017
- Check MONGODB_URL in .env file
- Verify database permissions

**WebSocket Connection Failed:**
- Check if backend server is running on port 3001
- Verify NEXT_PUBLIC_WS_URL in frontend .env
- Check firewall settings

**Build Errors:**
- Run `npm install` in both frontend and backend
- Check Node.js version (18+ required)
- Clear node_modules and reinstall if needed

### Debug Mode
```bash
# Backend with debug logging
DEBUG=* npm run dev

# Frontend with verbose logging
NEXT_PUBLIC_DEBUG=true npm run dev
```

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/new-feature`
3. Commit your changes: `git commit -am 'Add new feature'`
4. Push to the branch: `git push origin feature/new-feature`
5. Submit a pull request

## 📧 Support

For support and questions:
- Create an issue on GitHub
- Check the troubleshooting section above
- Review the API documentation