import { Elysia, t } from 'elysia';
import { gameService } from '../services/database.service';
import { AuthService } from '../services/auth.service';

const DATABASE_NAME = process.env.DATABASE_NAME || 'metaverse-game';

// Middleware to check authentication
const authMiddleware = async ({ headers, set }: any) => {
  const authHeader = headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    set.status = 401;
    return { success: false, error: 'No token provided' };
  }

  const token = authHeader.split(' ')[1];
  const payload = AuthService.verifyToken(token);
  
  if (!payload) {
    set.status = 401;
    return { success: false, error: 'Invalid token' };
  }

  return { userId: payload.userId, role: payload.role };
};

export const avatarRoutes = new Elysia({ prefix: '/api/v1/avatars' })
  .derive(authMiddleware)
  
  .get('/', async ({ userId, set }: any) => {
    try {
      if (!userId) {
        set.status = 401;
        return { success: false, error: 'Authentication required' };
      }

      const result = await gameService.getAllAvatars(DATABASE_NAME);
      
      return { success: true, data: result.data };
    } catch (error: any) {
      set.status = 500;
      return { success: false, error: 'Failed to get avatars' };
    }
  })
  
  .post('/', async ({ body, userId, role, set }: any) => {
    try {
      if (!userId) {
        set.status = 401;
        return { success: false, error: 'Authentication required' };
      }

      // Only admins can create avatars
      if (role !== 'ADMIN') {
        set.status = 403;
        return { success: false, error: 'Admin access required' };
      }

      const result = await gameService.createResource(DATABASE_NAME, 'Avatars', body);
      
      if (!result.success) {
        set.status = 400;
        return { success: false, error: result.error };
      }

      return { success: true, data: result.data };
    } catch (error: any) {
      set.status = 500;
      return { success: false, error: 'Failed to create avatar' };
    }
  }, {
    body: t.Object({
      name: t.String(),
      imageUrl: t.String(),
      color: t.Optional(t.String()),
      description: t.Optional(t.String())
    })
  })
  
  .put('/me', async ({ body, userId, set }: any) => {
    try {
      if (!userId) {
        set.status = 401;
        return { success: false, error: 'Authentication required' };
      }

      // Update user's avatar
      const result = await gameService.searchResource(DATABASE_NAME, 'Users', {
        filter: { _id: userId },
        update: { avatarId: body.avatarId }
      });

      if (!result.success) {
        set.status = 400;
        return { success: false, error: result.error };
      }

      return { success: true, data: result.data };
    } catch (error: any) {
      set.status = 500;
      return { success: false, error: 'Failed to update avatar' };
    }
  }, {
    body: t.Object({
      avatarId: t.String()
    })
  });