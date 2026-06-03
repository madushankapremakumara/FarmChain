import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AuthService } from '../services/api';

// Define the internal User interface for the Context
export interface User {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  role: 'farmer' | 'buyer' | 'admin';
  phone: string;
  province: string;
  district: string;
  location: string;
  preferred_language: string;
  is_verified: boolean;
}

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  // Update login to return the User object so we can check the role immediately
  login: (username: string, password: string) => Promise<User>; 
  signup: (formData: any) => Promise<void>;
  logout: () => void;
  updateUser: (data: Partial<User>) => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize auth state from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('accessToken');
    const storedUser = localStorage.getItem('user');
    
    if (storedToken && storedUser) {
      setAccessToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    setIsLoading(false);
  }, []);

  const login = async (username: string, password: string): Promise<User> => {
    setError(null);
    try {
      // 1. Get Tokens
      const tokens = await AuthService.login(username, password);
      
      // 2. Save Tokens
      setAccessToken(tokens.access);
      localStorage.setItem('accessToken', tokens.access);
      if (tokens.refresh) {
        localStorage.setItem('refreshToken', tokens.refresh);
      }

      // 3. Fetch User Profile immediately after login
      const userProfile = await AuthService.getProfile();
      
      // 4. Save User to State and LocalStorage
      setUser(userProfile);
      localStorage.setItem('user', JSON.stringify(userProfile));

      // Return the user profile so the calling component can check the role
      return userProfile;

    } catch (err: any) {
      const errorMessage = err.response?.data?.detail || err.message || 'Login failed';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const signup = async (formData: any) => {
    setError(null);
    try {
      const payload = {
        username: formData.username,
        password: formData.password,
        password_confirm: formData.confirmPassword, // Matches backend field
        email: formData.email,
        first_name: formData.first_name,
        last_name: formData.last_name,
        role: formData.role,
        phone: formData.phone,
        province: formData.province,
        district: formData.district,
        location: formData.location,
        preferred_language: formData.preferred_language || 'en',
      };

      // Basic validation
      if (!payload.email || !payload.first_name || !payload.last_name) {
        throw new Error("All fields are required");
      }

      await AuthService.register(payload);
      await login(formData.username, formData.password);

    } catch (err: any) {
      const errorData = err.response?.data;
      let errorMessage = 'Signup failed';
      
      if (errorData) {
        const messages = Object.values(errorData).flat().join(', ');
        if (messages) errorMessage = messages;
      } else if (err.message) {
        errorMessage = err.message;
      }

      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const logout = () => {
    setUser(null);
    setAccessToken(null);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  const updateUser = (data: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...data };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      accessToken,
      login,
      signup,
      logout,
      updateUser,
      isAuthenticated: !!user,
      isLoading,
      error,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}