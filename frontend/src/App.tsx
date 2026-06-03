import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import LoadingSpinner from './components/LoadingSpinner';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import MarketPrices from './pages/MarketPrices';
import Listings from './pages/Listings';
import Chat from './pages/Chat';
import Profile from './pages/Profile';
import FarmerDashboard from './pages/FarmerDashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import AdminDashboard from './pages/AdminDashboard';

// ✅ NEW: Home Route with Auth-Based Redirection
function HomeRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner size="lg" text={true} />;
  }

  // If authenticated, redirect to role-based dashboard
  if (isAuthenticated && user) {
    switch (user.role) {
      case 'farmer':
        return <Navigate to="/farmer/dashboard" replace />;
      case 'buyer':
        return <Navigate to="/buyer/dashboard" replace />;
      case 'admin':
        return <Navigate to="/admin/dashboard" replace />;
      default:
        return <Home />;
    }
  }

  // If not authenticated, show public Home page
  return <Home />;
}

// Protected Route Component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner size="lg" text={true} />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

// Role-based Route Component
function RoleRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles: string[] }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner size="lg" text={true} />;
  }

  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

// ✅ OPTIONAL: AuthRoute to redirect logged-in users away from login/signup
function AuthRoute({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner size="lg" text={true} />;
  }

  // If already authenticated, redirect to appropriate dashboard
  if (isAuthenticated && user) {
    switch (user.role) {
      case 'farmer':
        return <Navigate to="/farmer/dashboard" replace />;
      case 'buyer':
        return <Navigate to="/buyer/dashboard" replace />;
      case 'admin':
        return <Navigate to="/admin/dashboard" replace />;
      default:
        return <>{children}</>;
    }
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Router>
      <div className="flex flex-col min-h-screen bg-gray-50">
        <Navbar />
        <main className="flex-1">
          <Routes>
            {/* ✅ Use HomeRoute instead of Home directly */}
            <Route path="/" element={<HomeRoute />} />
            
            {/* ✅ Use AuthRoute to prevent logged-in users from seeing login/signup */}
            <Route path="/login" element={<AuthRoute><Login /></AuthRoute>} />
            <Route path="/signup" element={<AuthRoute><Signup /></AuthRoute>} />
            
            <Route path="/prices" element={<MarketPrices />} />
            <Route path="/listings" element={<Listings />} />
            
            <Route
              path="/chat"
              element={
                <ProtectedRoute>
                  <Chat />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/farmer/dashboard"
              element={
                <RoleRoute allowedRoles={['farmer']}>
                  <FarmerDashboard />
                </RoleRoute>
              }
            />
            <Route
              path="/buyer/dashboard"
              element={
                <RoleRoute allowedRoles={['buyer']}>
                  <BuyerDashboard />
                </RoleRoute>
              }
            />
            <Route
              path="/admin/dashboard"
              element={
                <RoleRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </RoleRoute>
              }
            />
          </Routes>
        </main>
        {/* Footer */}
        <footer className="bg-gray-900 text-white py-8 px-4 text-center">
          <p className="mb-2">🌾 FarmChain - Empowering Rural Farmers</p>
          <p className="text-gray-400 text-sm">© 2026 Supply Chain System for Rural Farmers</p>
        </footer>
      </div>
    </Router>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;