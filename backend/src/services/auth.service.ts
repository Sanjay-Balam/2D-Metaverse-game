import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { gameService } from './database.service';
import type { JWTPayload, AuthResponse, LoginCredentials, RegisterCredentials } from '../../../shared/types';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
const SALT_ROUNDS = 10;

export class AuthService {
  static generateToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  }

  static verifyToken(token: string): JWTPayload | null {
    try {
      return jwt.verify(token, JWT_SECRET) as JWTPayload;
    } catch (error) {
      return null;
    }
  }

  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, SALT_ROUNDS);
  }

  static async comparePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  static async register(database: string, credentials: RegisterCredentials): Promise<{
    success: boolean;
    data?: AuthResponse;
    error?: string;
  }> {
    try {
      // Check if user already exists
      const existingUser = await gameService.findUserByUsername(database, credentials.username);
      if (existingUser.success) {
        return { success: false, error: 'Username already exists' };
      }

      // Hash password
      const hashedPassword = await this.hashPassword(credentials.password);

      // Create user
      const userResult = await gameService.createUser(database, {
        username: credentials.username,
        email: credentials.email,
        password: hashedPassword,
        role: 'USER'
      });

      if (!userResult.success) {
        return { success: false, error: userResult.error || 'Failed to create user' };
      }

      const user = userResult.data.toObject();
      delete user.password;

      // Generate token
      const token = this.generateToken({
        userId: user._id,
        username: user.username,
        role: user.role
      });

      return {
        success: true,
        data: { user, token }
      };
    } catch (error: any) {
      return { success: false, error: error.message || 'Registration failed' };
    }
  }

  static async login(database: string, credentials: LoginCredentials): Promise<{
    success: boolean;
    data?: AuthResponse;
    error?: string;
  }> {
    try {
      // Find user
      const userResult = await gameService.findUserByUsername(database, credentials.username);
      if (!userResult.success) {
        return { success: false, error: 'Invalid username or password' };
      }

      const user = userResult.data;

      // Verify password
      const isPasswordValid = await this.comparePassword(credentials.password, user.password);
      if (!isPasswordValid) {
        return { success: false, error: 'Invalid username or password' };
      }

      // Remove password from response
      const userObject = user.toObject();
      delete userObject.password;

      // Generate token
      const token = this.generateToken({
        userId: user._id,
        username: user.username,
        role: user.role
      });

      return {
        success: true,
        data: { user: userObject, token }
      };
    } catch (error: any) {
      return { success: false, error: error.message || 'Login failed' };
    }
  }

  static async validateUser(database: string, userId: string): Promise<{
    success: boolean;
    data?: any;
    error?: string;
  }> {
    try {
      const userResult = await gameService.findUserById(database, userId);
      return userResult;
    } catch (error: any) {
      return { success: false, error: error.message || 'User validation failed' };
    }
  }
}

export default AuthService;