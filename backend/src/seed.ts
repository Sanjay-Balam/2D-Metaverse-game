import mongoose from 'mongoose';
import { gameService } from './services/database.service';
import AuthService from './services/auth.service';

const MONGODB_URL = process.env.MONGODB_URL || 'mongodb://localhost:27017/metaverse-game';
const DATABASE_NAME = process.env.DATABASE_NAME || 'metaverse-game';

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seed...');
    
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URL);
    console.log('✅ Connected to MongoDB');

    // Create demo avatars
    console.log('Creating demo avatars...');
    const avatars = [
      {
        name: 'Blue Circle',
        imageUrl: '/avatars/blue-circle.png',
        color: '#3B82F6',
        description: 'A friendly blue avatar'
      },
      {
        name: 'Red Circle',
        imageUrl: '/avatars/red-circle.png',
        color: '#EF4444',
        description: 'An energetic red avatar'
      },
      {
        name: 'Green Circle',
        imageUrl: '/avatars/green-circle.png',
        color: '#10B981',
        description: 'A nature-loving green avatar'
      },
      {
        name: 'Purple Circle',
        imageUrl: '/avatars/purple-circle.png',
        color: '#8B5CF6',
        description: 'A mysterious purple avatar'
      }
    ];

    const createdAvatars = [];
    for (const avatar of avatars) {
      const result = await gameService.createResource(DATABASE_NAME, 'Avatars', avatar);
      if (result.success) {
        createdAvatars.push(result.data);
        console.log(`✅ Created avatar: ${avatar.name}`);
      }
    }

    // Create demo elements
    console.log('Creating demo elements...');
    const elements = [
      {
        name: 'Tree',
        width: 50,
        height: 80,
        static: true,
        imageUrl: '/elements/tree.png',
        description: 'A beautiful tree for decoration'
      },
      {
        name: 'Rock',
        width: 40,
        height: 30,
        static: true,
        imageUrl: '/elements/rock.png',
        description: 'A solid rock obstacle'
      },
      {
        name: 'Flower',
        width: 25,
        height: 30,
        static: false,
        imageUrl: '/elements/flower.png',
        description: 'A colorful flower'
      },
      {
        name: 'Bench',
        width: 80,
        height: 40,
        static: true,
        imageUrl: '/elements/bench.png',
        description: 'A place to sit and rest'
      }
    ];

    const createdElements = [];
    for (const element of elements) {
      const result = await gameService.createResource(DATABASE_NAME, 'Elements', element);
      if (result.success) {
        createdElements.push(result.data);
        console.log(`✅ Created element: ${element.name}`);
      }
    }

    // Create demo admin user
    console.log('Creating demo admin user...');
    const adminResult = await AuthService.register(DATABASE_NAME, {
      username: 'admin',
      email: 'admin@metaverse.local',
      password: 'admin123'
    });

    if (adminResult.success) {
      console.log('✅ Created admin user (username: admin, password: admin123)');
      
      // Update admin role
      await gameService.searchResource(DATABASE_NAME, 'Users', {
        filter: { _id: adminResult.data!.user._id },
        update: { role: 'ADMIN' }
      });
      console.log('✅ Updated admin user role');
    }

    // Create demo regular user
    console.log('Creating demo user...');
    const userResult = await AuthService.register(DATABASE_NAME, {
      username: 'player1',
      email: 'player1@metaverse.local',
      password: 'player123'
    });

    if (userResult.success) {
      console.log('✅ Created demo user (username: player1, password: player123)');
      
      // Assign first avatar to user
      if (createdAvatars.length > 0) {
        await gameService.searchResource(DATABASE_NAME, 'Users', {
          filter: { _id: userResult.data!.user._id },
          update: { avatarId: createdAvatars[0]._id }
        });
        console.log('✅ Assigned avatar to demo user');
      }

      // Create a demo space for the user
      const spaceResult = await gameService.createSpace(DATABASE_NAME, {
        name: 'Welcome Plaza',
        width: 1000,
        height: 800,
        creatorId: userResult.data!.user._id,
        elements: [
          { elementId: createdElements[0]._id, x: 200, y: 150 }, // Tree
          { elementId: createdElements[0]._id, x: 600, y: 300 }, // Another tree
          { elementId: createdElements[1]._id, x: 400, y: 400 }, // Rock
          { elementId: createdElements[2]._id, x: 300, y: 200 }, // Flower
          { elementId: createdElements[3]._id, x: 500, y: 250 }, // Bench
        ]
      });

      if (spaceResult.success) {
        console.log('✅ Created demo space: Welcome Plaza');
      }
    }

    // Create another demo space
    console.log('Creating public demo space...');
    if (adminResult.success) {
      const publicSpaceResult = await gameService.createSpace(DATABASE_NAME, {
        name: 'Central Park',
        width: 1200,
        height: 1000,
        creatorId: adminResult.data!.user._id,
        elements: [
          // Create a small park layout
          { elementId: createdElements[0]._id, x: 100, y: 100 },
          { elementId: createdElements[0]._id, x: 900, y: 100 },
          { elementId: createdElements[0]._id, x: 100, y: 800 },
          { elementId: createdElements[0]._id, x: 900, y: 800 },
          { elementId: createdElements[3]._id, x: 300, y: 400 },
          { elementId: createdElements[3]._id, x: 700, y: 400 },
          { elementId: createdElements[2]._id, x: 500, y: 200 },
          { elementId: createdElements[2]._id, x: 500, y: 600 },
          { elementId: createdElements[1]._id, x: 200, y: 300 },
          { elementId: createdElements[1]._id, x: 800, y: 700 },
        ]
      });

      if (publicSpaceResult.success) {
        console.log('✅ Created demo space: Central Park');
      }
    }

    console.log('🎉 Database seed completed successfully!');
    console.log('\n📋 Demo Accounts:');
    console.log('  Admin: username=admin, password=admin123');
    console.log('  User:  username=player1, password=player123');
    console.log('\n🚀 Start the servers and visit http://localhost:3000');

  } catch (error) {
    console.error('❌ Seed failed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
  }
}

// Run seed if this file is executed directly
if (require.main === module) {
  seedDatabase().then(() => process.exit(0));
}

export default seedDatabase;