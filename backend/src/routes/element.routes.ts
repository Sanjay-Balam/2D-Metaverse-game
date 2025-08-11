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

export const elementRoutes = new Elysia({ prefix: '/api/v1/elements' })
  .derive(authMiddleware)
  
  .get('/', async ({ userId, set }: any) => {
    try {
      if (!userId) {
        set.status = 401;
        return { success: false, error: 'Authentication required' };
      }

      const result = await gameService.getAllElements(DATABASE_NAME);
      
      return { success: true, data: result.data };
    } catch (error: any) {
      set.status = 500;
      return { success: false, error: 'Failed to get elements' };
    }
  })
  
  .post('/', async ({ body, userId, role, set }: any) => {
    try {
      if (!userId) {
        set.status = 401;
        return { success: false, error: 'Authentication required' };
      }

      // Only admins can create elements
      if (role !== 'ADMIN') {
        set.status = 403;
        return { success: false, error: 'Admin access required' };
      }

      const result = await gameService.createResource(DATABASE_NAME, 'Elements', body);
      
      if (!result.success) {
        set.status = 400;
        return { success: false, error: result.error };
      }

      return { success: true, data: result.data };
    } catch (error: any) {
      set.status = 500;
      return { success: false, error: 'Failed to create element' };
    }
  }, {
    body: t.Object({
      name: t.String(),
      width: t.Number(),
      height: t.Number(),
      static: t.Boolean(),
      imageUrl: t.String(),
      description: t.Optional(t.String())
    })
  });