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

export const spaceRoutes = new Elysia({ prefix: '/api/v1/spaces' })
  .derive(authMiddleware)
  
  .post('/', async ({ body, userId, set }: any) => {
    try {
      if (!userId) {
        set.status = 401;
        return { success: false, error: 'Authentication required' };
      }

      const spaceData = {
        ...body,
        creatorId: userId
      };

      const result = await gameService.createSpace(DATABASE_NAME, spaceData);
      
      if (!result.success) {
        set.status = 400;
        return { success: false, error: result.error };
      }

      return { success: true, data: result.data };
    } catch (error: any) {
      set.status = 500;
      return { success: false, error: 'Failed to create space' };
    }
  }, {
    body: t.Object({
      name: t.String(),
      width: t.Optional(t.Number()),
      height: t.Optional(t.Number()),
      thumbnail: t.Optional(t.String())
    })
  })
  
  .get('/', async ({ userId, query, set }: any) => {
    try {
      if (!userId) {
        set.status = 401;
        return { success: false, error: 'Authentication required' };
      }

      const result = await gameService.getUserSpaces(DATABASE_NAME, userId);
      
      return { success: true, data: result.data };
    } catch (error: any) {
      set.status = 500;
      return { success: false, error: 'Failed to get spaces' };
    }
  })
  
  .get('/:id', async ({ params, userId, set }: any) => {
    try {
      if (!userId) {
        set.status = 401;
        return { success: false, error: 'Authentication required' };
      }

      const result = await gameService.getSpaceById(DATABASE_NAME, params.id);
      
      if (!result.success) {
        set.status = result.status || 404;
        return { success: false, error: result.error };
      }

      return { success: true, data: result.data };
    } catch (error: any) {
      set.status = 500;
      return { success: false, error: 'Failed to get space' };
    }
  })
  
  .put('/:id/elements', async ({ params, body, userId, set }: any) => {
    try {
      if (!userId) {
        set.status = 401;
        return { success: false, error: 'Authentication required' };
      }

      // First check if user owns the space
      const spaceResult = await gameService.getSpaceById(DATABASE_NAME, params.id);
      if (!spaceResult.success) {
        set.status = 404;
        return { success: false, error: 'Space not found' };
      }

      if (spaceResult.data.creatorId !== userId) {
        set.status = 403;
        return { success: false, error: 'Not authorized to modify this space' };
      }

      // Update space elements
      const updateResult = await gameService.searchResource(DATABASE_NAME, 'Spaces', {
        filter: { _id: params.id },
        update: { elements: body.elements }
      });

      return { success: true, data: updateResult.data };
    } catch (error: any) {
      set.status = 500;
      return { success: false, error: 'Failed to update space elements' };
    }
  }, {
    body: t.Object({
      elements: t.Array(t.Object({
        elementId: t.String(),
        x: t.Number(),
        y: t.Number()
      }))
    })
  });