import axios from 'axios';
import type { 
  ApiResponse, 
  AuthResponse, 
  LoginCredentials, 
  RegisterCredentials,
  User,
  Space,
  Element,
  Avatar
} from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  register: async (credentials: RegisterCredentials): Promise<AuthResponse> => {
    const response = await api.post<ApiResponse<AuthResponse>>('/api/v1/auth/register', credentials);
    return response.data.data!;
  },

  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    const response = await api.post<ApiResponse<AuthResponse>>('/api/v1/auth/login', credentials);
    return response.data.data!;
  },

  getMe: async (): Promise<User> => {
    const response = await api.get<ApiResponse<User>>('/api/v1/auth/me');
    return response.data.data!;
  },
};

// Space API
export const spaceApi = {
  getMySpaces: async (): Promise<Space[]> => {
    const response = await api.get<ApiResponse<Space[]>>('/api/v1/spaces');
    return response.data.data!;
  },

  getSpace: async (id: string): Promise<Space> => {
    const response = await api.get<ApiResponse<Space>>(`/api/v1/spaces/${id}`);
    return response.data.data!;
  },

  createSpace: async (spaceData: Partial<Space>): Promise<Space> => {
    const response = await api.post<ApiResponse<Space>>('/api/v1/spaces', spaceData);
    return response.data.data!;
  },

  updateSpaceElements: async (id: string, elements: any[]): Promise<Space> => {
    const response = await api.put<ApiResponse<Space>>(`/api/v1/spaces/${id}/elements`, { elements });
    return response.data.data!;
  },
};

// Element API
export const elementApi = {
  getAllElements: async (): Promise<Element[]> => {
    const response = await api.get<ApiResponse<Element[]>>('/api/v1/elements');
    return response.data.data!;
  },

  createElement: async (elementData: Partial<Element>): Promise<Element> => {
    const response = await api.post<ApiResponse<Element>>('/api/v1/elements', elementData);
    return response.data.data!;
  },
};

// Avatar API
export const avatarApi = {
  getAllAvatars: async (): Promise<Avatar[]> => {
    const response = await api.get<ApiResponse<Avatar[]>>('/api/v1/avatars');
    return response.data.data!;
  },

  createAvatar: async (avatarData: Partial<Avatar>): Promise<Avatar> => {
    const response = await api.post<ApiResponse<Avatar>>('/api/v1/avatars', avatarData);
    return response.data.data!;
  },

  updateMyAvatar: async (avatarId: string): Promise<User> => {
    const response = await api.put<ApiResponse<User>>('/api/v1/avatars/me', { avatarId });
    return response.data.data!;
  },
};

export default api;