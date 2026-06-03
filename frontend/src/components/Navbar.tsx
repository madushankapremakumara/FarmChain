import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LanguageToggle from './LanguageToggle';
import NotificationBell from './NotificationBell';
import type { TranslationKey } from '../context/LanguageContext';

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => location.pathname === path;

  // Helper to get full name safely
  const getFullName = () => {
    if (!user) return '';
    return `${user.first_name} ${user.last_name}`.trim() || user.username;
  };

  const navLinks = user
    ? [
        { path: '/', label: t('home'), icon: '🏠' },
        { path: '/prices', label: t('marketPrices'), icon: '📊' }, // Fixed key
        { path: '/listings', label: t('listings'), icon: '📝' },
        ...(user.role === 'farmer' ? [{ path: '/farmer/dashboard', label: 'Dashboard', icon: '👨‍🌾' }] : []), // Fixed route
        ...(user.role === 'buyer' ? [{ path: '/buyer/dashboard', label: 'Dashboard', icon: '🛒' }] : []), // Fixed route
        ...(user.role === 'admin' ? [{ path: '/admin/dashboard', label: 'Admin', icon: '⚙️' }] : []), // Fixed route
        ...(user.role !== 'admin' ? [{ path: '/chat', label: t('chat'), icon: '💬' }] : []),
        { path: '/profile', label: t('profile'), icon: '👤' },
      ]
    : [];

  const handleLogout = () => {
    logout();
    navigate('/login'); // Redirect to login after logout
  };

  return (
    <nav className="bg-white shadow-lg sticky top-0 z-50">
      <div className="page-container">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-2xl">🌾</span>
            <span className="text-xl font-bold text-primary">FarmChain</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  isActive(link.path)
                    ? 'bg-primary text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span className="mr-2">{link.icon}</span>
                {link.label}
              </Link>
            ))}
          </div>

          {/* Right side actions */}
          <div className="flex items-center space-x-3">
            {/* Notification Bell */}
            {isAuthenticated && <NotificationBell />}
            <LanguageToggle />
            
            {isAuthenticated ? (
              <>
                <span className="hidden sm:block text-sm text-gray-600">
                  {/* Fixed: Use first_name/last_name instead of non-existent 'name' */}
                  {getFullName()} ({t(user?.role as TranslationKey)})
                </span>
                <button
                  onClick={handleLogout}
                  className="btn-outline py-2 px-4 text-sm"
                >
                  {t('logout')}
                </button>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <Link to="/login" className="btn-outline py-2 px-4 text-sm">
                  {t('login')}
                </Link>
                <Link to="/signup" className="btn-primary py-2 px-4 text-sm">
                  {t('signup')}
                </Link>
              </div>
            )}

            {/* Mobile menu button */}
            <div className="md:hidden">
              <details className="relative">
                <summary className="list-none cursor-pointer p-2 rounded-lg hover:bg-gray-100">
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </summary>
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 border border-gray-200">
                  {navLinks.map((link) => (
                    <Link
                      key={link.path}
                      to={link.path}
                      className={`block px-4 py-2 text-sm font-medium ${
                        isActive(link.path)
                          ? 'bg-primary text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <span className="mr-2">{link.icon}</span>
                      {link.label}
                    </Link>
                  ))}
                  {isAuthenticated && (
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      🚪 {t('logout')}
                    </button>
                  )}
                </div>
              </details>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}