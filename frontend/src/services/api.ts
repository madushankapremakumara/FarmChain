import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';

// --- Types & Interfaces ---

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
  is_blocked?: boolean;
  wallet_balance?: number; // Farmer's wallet balance in LKR
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface Listing {
  id: number;
  farmer: number; // ID of the farmer
  farmer_name?: string; // Optional if populated by frontend join
  crop_name: string;
  district: string;
  location_detail: string;
  quantity_kg: number;
  price_per_kg: number | null;
  status: 'active' | 'sold' | 'removed';
  created_at: string;
  updated_at: string;
}

export interface MarketPrice {
  id: number;
  crop_name: string;
  market_location: string;
  price_per_kg: number;
  updated_at: string;
}

export interface ContactRequest {
  id: number;
  buyer: number;
  farmer: number;
  listing: number;
  status: 'pending' | 'approved' | 'declined';
  requested_at: string;
  responded_at?: string;
  // Enriched fields for UI convenience (might need manual mapping if API doesn't return them)
  buyer_name?: string;
  farmer_name?: string;
  listing_crop?: string;
}

export interface Message {
  id: number;
  contact_request?: number;
  sender: number;
  sender_name?: string;
  content: string;
  message_type?: 'text' | 'image' | 'final_price';
  timestamp: string;
  is_read?: boolean;
  // Final price offer fields
  final_price_amount?: number;
  quantity?: number;
  final_price_status?: 'pending' | 'accepted' | 'declined';
  payment_tracking_id?: string;
  payment_status?: 'pending' | 'processing' | 'completed' | 'failed';
  // Images attached to message
  images?: ChatImage[];
}

export interface ChatImage {
  id: number;
  image?: string; // File for upload, URL when retrieved
  image_url?: string;
  uploaded_at: string;
  file_size: number;
  original_filename: string;
}

export interface Sale {
  id: number;
  listing: number;
  buyer: number;
  farmer: number;
  final_price: number;
  quantity_sold: number;
  sold_at: string;
  // Enriched fields returned by backend serializers
  crop_name?: string;
  buyer_name?: string;
  farmer_name?: string;
  district?: string;
  location_detail?: string;
  total_value?: number;
  payment_status?: string;
}

export interface Notification {
  id: number;
  user: number;
  type: 'message' | 'request' | 'price' | 'sale';
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface SupportMessage {
  id: number;
  content: string;
  sender: number;
  sender_role: 'admin' | 'user';
  recipient: number;
  timestamp: string;
  is_read: boolean;
}

export interface SupportChatRequest {
  recipient_id: number;
  content: string;
  sender_role: 'admin';
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type PaginatedOrArray<T> = T[] | PaginatedResponse<T>;

export const normalizePaginatedOrArray = <T>(input: PaginatedOrArray<T>): T[] =>
  Array.isArray(input) ? input : input.results || [];

// --- API Configuration ---

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// --- Interceptors ---

// Request Interceptor: Attach Access Token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('accessToken');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

// Response Interceptor: Handle Token Refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // If 401 and we haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          // Attempt to refresh token
          const { data } = await axios.post<AuthTokens>(`${API_BASE_URL}/token/refresh/`, {
            refresh: refreshToken,
          });

          // Save new tokens
          localStorage.setItem('accessToken', data.access);
          // Note: SimpleJWT refresh usually returns a new refresh token too if rotation is enabled
          if (data.refresh) {
            localStorage.setItem('refreshToken', data.refresh);
          }

          // Retry original request with new token
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${data.access}`;
          }
          return apiClient(originalRequest);
        } catch (refreshError) {
          // Refresh failed - logout user
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          window.location.href = '/login';
          return Promise.reject(refreshError);
        }
      } else {
        // No refresh token - logout
        localStorage.removeItem('accessToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

// --- API Services ---

export const AuthService = {
  login: async (username: string, password: string): Promise<AuthTokens> => {
    const { data } = await apiClient.post<AuthTokens>('/token/', { username, password });
    return data;
  },

  register: async (userData: any): Promise<User> => {
    // Ensure payload matches backend expectations
    // The frontend form sends 'confirmPassword'. The backend expects 'password_confirm'.
    const payload = {
      ...userData,
      // Map the frontend's confirmPassword field to the backend's expected password_confirm
      password_confirm: userData.confirmPassword || userData.password_confirm, 
    };
    
    // Remove confirmPassword from payload if it exists, as backend doesn't expect it
    if (payload.confirmPassword) {
      delete payload.confirmPassword;
    }

    const { data } = await apiClient.post<User>('/users/auth/register/', payload);
    return data;
  },
  
  getProfile: async (): Promise<User> => {
    const { data } = await apiClient.get<User>('/users/auth/profile/');
    return data;
  },

  updateProfile: async (userData: Partial<User>): Promise<User> => {
    const { data } = await apiClient.patch<User>('/users/auth/profile/', userData);
    return data;
  },
};

export const ListingService = {
  getListings: async (params?: {
    status?: string;
    district?: string;
    crop_name?: string;
    min_price?: number;
    max_price?: number;
    page?: number;
  }): Promise<PaginatedOrArray<Listing>> => {
    const { data } = await apiClient.get<PaginatedOrArray<Listing>>('/listings/', { params });
    return data;
  },

  getListingById: async (id: number): Promise<Listing> => {
    const { data } = await apiClient.get<Listing>(`/listings/${id}/`);
    return data;
  },

  createListing: async (listingData: Omit<Listing, 'id' | 'farmer' | 'created_at' | 'updated_at'>): Promise<Listing> => {
    const { data } = await apiClient.post<Listing>('/listings/', listingData);
    return data;
  },

  updateListing: async (id: number, listingData: Partial<Listing>): Promise<Listing> => {
    const { data } = await apiClient.patch<Listing>(`/listings/${id}/`, listingData);
    return data;
  },

  deleteListing: async (id: number): Promise<void> => {
    await apiClient.delete(`/listings/${id}/`);
  },
};

export const PricingService = {
  getMarketPrices: async (params?: { crop_name?: string; market_location?: string; page?: number }): Promise<PaginatedOrArray<MarketPrice>> => {
    const { data } = await apiClient.get<PaginatedOrArray<MarketPrice>>('/pricing/', { params });
    return data;
  },

  updateMarketPrice: async (priceData: { crop_name: string; market_location: string; price_per_kg: number }): Promise<MarketPrice> => {
    const { data } = await apiClient.post<MarketPrice>('/pricing/admin/update/', priceData);
    return data;
  },

  // NEW: Delete a specific price by ID
  deleteMarketPrice: async (id: number): Promise<void> => {
    await apiClient.delete(`/pricing/${id}/`);
  },
};

export const ChatService = {
  getContactRequests: async (): Promise<PaginatedOrArray<ContactRequest>> => {
    const { data } = await apiClient.get<PaginatedOrArray<ContactRequest>>('/chat/requests/my/');
    return data;
  },

  // FIX: Only send listing ID. Backend determines buyer/farmer.
  createContactRequest: async (listingId: number): Promise<ContactRequest> => {
    const { data } = await apiClient.post<ContactRequest>('/chat/requests/', { listing: listingId });
    return data;
  },

  respondToRequest: async (requestId: number, status: 'approved' | 'declined'): Promise<ContactRequest> => {
    // Note: Ensure your backend expects 'action' or 'status'. 
    // The view above expects 'action'.
    const { data } = await apiClient.patch<ContactRequest>(`/chat/requests/${requestId}/respond/`, { action: status });
    return data;
  },

  getMessages: async (requestId: number): Promise<PaginatedOrArray<Message>> => {
    const { data } = await apiClient.get<PaginatedOrArray<Message>>(`/chat/requests/${requestId}/messages/`);
    return data;
  },

  sendMessage: async (requestId: number, content: string): Promise<Message> => {
    const { data } = await apiClient.post<Message>(`/chat/requests/${requestId}/messages/`, { content });
    return data;
  },

  uploadImage: async (requestId: number, imageFile: File): Promise<Message> => {
    const formData = new FormData();
    formData.append('image', imageFile);
    
    const { data } = await apiClient.post<Message>(
      `/chat/requests/${requestId}/upload-image/`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data;
  },

  sendFinalPriceOffer: async (requestId: number, finalPrice: number, quantity: number, description?: string): Promise<Message> => {
    const { data } = await apiClient.post<Message>(`/chat/requests/${requestId}/final-price/`, {
      final_price: finalPrice,
      quantity: quantity,
      description: description || `Final offer: ${quantity}kg at LKR ${finalPrice}/kg`
    });
    return data;
  },

  respondToFinalPrice: async (messageId: number, action: 'accepted' | 'declined'): Promise<Message> => {
    const { data } = await apiClient.patch<Message>(`/chat/messages/${messageId}/respond-final-price/`, { action });
    return data;
  },

  processPayment: async (messageId: number): Promise<{ status: string; sale_id: number; tracking_id: string }> => {
    const { data } = await apiClient.post<{ status: string; sale_id: number; tracking_id: string }>(
      `/chat/messages/${messageId}/process-payment/`
    );
    return data;
  },
};

export const SalesService = {
  // ✅ NEW: Get sales where user is the FARMER (selling)
  getMySales: async (): Promise<Sale[]> => {
    const { data } = await apiClient.get<Sale[]>('/sales/my-sales/');
    return data;
  },
  
  // ✅ NEW: Get sales where user is the BUYER (purchasing)
  getMyPurchases: async (): Promise<Sale[]> => {
    const { data } = await apiClient.get<Sale[]>('/sales/my-purchases/');
    return data;
  },
  
  // ✅ NEW: Get user-specific stats (revenue for farmers, spending for buyers)
  getUserStats: async (): Promise<{
    total_sales?: number;
    total_purchases?: number;
    total_revenue?: number;
    total_spent?: number;
    total_quantity?: number;
    average_price?: number;
  }> => {
    const { data } = await apiClient.get('/sales/user-stats/');
    return data;
  },
  
  logSale: async (saleData: { listing: number; buyer: number; final_price: number; quantity_sold: number }): Promise<Sale> => {
    const { data } = await apiClient.post<Sale>('/sales/log/', saleData);
    return data;
  },

  getSalesHistory: async (params?: { user_id?: number }): Promise<Sale[]> => {
    const { data } = await apiClient.get<Sale[]>('/sales/history/', { params });
    return data;
  },

  getAdminStats: async (): Promise<any> => {
    const { data } = await apiClient.get('/sales/admin/stats/');
    return data;
  },
};

export const AdminService = {
  getUsers: async (): Promise<PaginatedOrArray<User>> => {
    const { data } = await apiClient.get<PaginatedOrArray<User>>('/users/admin/users/');
    return data;
  },

  performUserAction: async (userId: number, action: 'verify' | 'block' | 'unblock'): Promise<any> => {
    const { data } = await apiClient.patch('/users/admin/users/action/', { user_id: userId, action });
    return data;
  },

  getSupportChatHistory: async (userId: number): Promise<PaginatedOrArray<SupportMessage>> => {
    const { data } = await apiClient.get<PaginatedOrArray<SupportMessage>>(`/chat/admin/support/chat/${userId}/`);
    return data;
  },

  sendSupportMessage: async (payload: SupportChatRequest): Promise<SupportMessage> => {
    const { data } = await apiClient.post<SupportMessage>('/chat/admin/support/chat/', payload);
    return data;
  },

  markSupportMessageRead: async (messageId: number): Promise<void> => {
    await apiClient.post('/chat/admin/support/chat/read/', { message_id: messageId });
  },
};

export const NotificationService = {
  // Backend returns an envelope: { notifications: Notification[], unread_count: number }
  getNotifications: async (): Promise<{ notifications: Notification[]; unread_count: number }> => {
    const { data } = await apiClient.get<{ notifications: Notification[]; unread_count: number }>('/notifications/');
    return data;
  },

  markAsRead: async (notificationId: number): Promise<void> => {
    await apiClient.post('/notifications/read/', { notification_id: notificationId });
  },

  markAllAsRead: async (): Promise<void> => {
    await apiClient.post('/notifications/read-all/');
  },
};

export default apiClient;