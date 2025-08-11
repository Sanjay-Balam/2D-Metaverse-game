import { Elysia, t } from 'elysia';
import { AuthService } from '../services/auth.service';
import type { LoginCredentials, RegisterCredentials } from '../../../shared/types';

const DATABASE_NAME = process.env.DATABASE_NAME || 'metaverse-game';

export const authRoutes = new Elysia({ prefix: '/api/v1/auth' })
  .post('/register', async ({ body, set }) => {
    try {
      const credentials = body as RegisterCredentials;
      
      // Basic validation
      if (!credentials.username || !credentials.email || !credentials.password) {
        set.status = 400;
        return { success: false, error: 'Missing required fields' };
      }

      if (credentials.username.length < 3 || credentials.username.length > 20) {
        set.status = 400;
        return { success: false, error: 'Username must be between 3 and 20 characters' };
      }

      if (credentials.password.length < 6) {
        set.status = 400;
        return { success: false, error: 'Password must be at least 6 characters' };
      }

      const result = await AuthService.register(DATABASE_NAME, credentials);
      
      if (!result.success) {
        set.status = 400;
        return { success: false, error: result.error };
      }

      return { success: true, data: result.data };
    } catch (error: any) {
      set.status = 500;
      return { success: false, error: 'Registration failed' };
    }
  }, {
    body: t.Object({
      username: t.String(),
      email: t.String(),
      password: t.String()
    })
  })
  
  .post('/login', async ({ body, set }) => {
    try {
      const credentials = body as LoginCredentials;
      
      if (!credentials.username || !credentials.password) {
        set.status = 400;
        return { success: false, error: 'Missing username or password' };
      }

      const result = await AuthService.login(DATABASE_NAME, credentials);
      
      if (!result.success) {
        set.status = 401;
        return { success: false, error: result.error };
      }

      return { success: true, data: result.data };
    } catch (error: any) {
      set.status = 500;
      return { success: false, error: 'Login failed' };
    }
  }, {
    body: t.Object({
      username: t.String(),
      password: t.String()
    })
  })
  
  .get('/me', async ({ headers, set }) => {
    try {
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

      const result = await AuthService.validateUser(DATABASE_NAME, payload.userId);
      
      if (!result.success) {
        set.status = 404;
        return { success: false, error: result.error };
      }

      return { success: true, data: result.data };
    } catch (error: any) {
      set.status = 500;
      return { success: false, error: 'Authentication failed' };
    }
  });