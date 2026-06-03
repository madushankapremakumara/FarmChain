import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Alert from '../components/Alert';
import { AuthService, ListingService, SalesService, normalizePaginatedOrArray } from '../services/api';

// Sri Lankan Data for Dropdowns
const PROVINCES = [
  "Western", "Central", "Southern", "Northern", "Eastern",
  "North Western", "North Central", "Uva", "Sabaragamuwa"
];

const DISTRICTS: Record<string, string[]> = {
  "Western": ["Colombo", "Gampaha", "Kalutara"],
  "Central": ["Kandy", "Matale", "Nuwara Eliya"],
  "Southern": ["Galle", "Matara", "Hambantota"],
  "Northern": ["Jaffna", "Kilinochchi", "Mannar", "Vavuniya", "Mullaitivu"],
  "Eastern": ["Batticaloa", "Ampara", "Trincomalee"],
  "North Western": ["Kurunegala", "Puttalam"],
  "North Central": ["Anuradhapura", "Polonnaruwa"],
  "Uva": ["Badulla", "Monaragala"],
  "Sabaragamuwa": ["Kegalle", "Ratnapura"]
};

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { t } = useLanguage();
  
  const [isEditing, setIsEditing] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Stats State
  const [stats, setStats] = useState({
    activeListings: 0,
    totalSales: 0
  });

  // Form State
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    province: '',
    district: '',
    location: '',
    preferred_language: 'en',
  });

  // Initialize Form Data when user loads
  useEffect(() => {
    if (user) {
      setFormData({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        phone: user.phone || '',
        province: user.province || 'Western',
        district: user.district || 'Colombo',
        location: user.location || '',
        preferred_language: user.preferred_language || 'en',
      });
    }
  }, [user]);

  // Fetch Stats
  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;
      try {
        // Fetch Listings
        const listingsData = await ListingService.getListings();
        const listingsArray = normalizePaginatedOrArray(listingsData);
        const myListings = listingsArray.filter((l: any) => l.farmer === user.id);
        const activeCount = myListings.filter((l: any) => l.status === 'active').length;

        // Fetch Sales
        const salesData = await SalesService.getSalesHistory({ user_id: user.id });
        const salesArray = Array.isArray(salesData) ? salesData : [];
        
        setStats({
          activeListings: activeCount,
          totalSales: salesArray.length
        });
      } catch (error) {
        console.error("Failed to fetch profile stats", error);
      }
    };

    fetchStats();
  }, [user]);

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const updatedUser = await AuthService.updateProfile(formData);
      updateUser(updatedUser); // Update local context
      setAlert({ type: 'success', message: 'Profile updated successfully!' });
      setIsEditing(false);
    } catch (error: any) {
      const msg = error.response?.data ? JSON.stringify(error.response.data) : 'Failed to update profile';
      setAlert({ type: 'error', message: msg });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Reset district if province changes
    if (name === 'province') {
      setFormData(prev => ({ ...prev, province: value, district: DISTRICTS[value]?.[0] || '' }));
    }
  };

  if (!user) {
    return (
      <div className="page-container">
        <div className="card text-center py-12">
          <p className="text-gray-600 mb-4">Please login to view your profile</p>
          <a href="/login" className="btn-primary inline-block">
            {t('login')}
          </a>
        </div>
      </div>
    );
  }

  const availableDistricts = DISTRICTS[formData.province] || [];

  return (
    <div className="page-container max-w-2xl mx-auto">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <h1 className="section-title text-center mb-6">{t('profile')}</h1>

      {/* Profile Card */}
      <div className="card mb-6">
        <div className="flex items-center space-x-4 mb-6">
          <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center text-white text-3xl font-bold">
            {(user.first_name?.[0] || user.username?.[0] || 'U').toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{user.first_name} {user.last_name}</h2>
            <p className="text-gray-600 capitalize">@{user.username} • {user.role}</p>
            <span className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-medium ${
              user.is_verified ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
            }`}>
              {user.is_verified ? '✓ Verified' : '⏳ Pending Verification'}
            </span>
          </div>
        </div>

        {/* Profile Details */}
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                First Name
              </label>
              {isEditing ? (
                <input
                  type="text"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900 font-medium">{user.first_name}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Last Name
              </label>
              {isEditing ? (
                <input
                  type="text"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900 font-medium">{user.last_name}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('username')}
            </label>
            <input
              type="text"
              value={user.username}
              disabled
              className="input-field bg-gray-100 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={user.email || ''}
              disabled
              className="input-field bg-gray-100 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('phone')}
            </label>
            {isEditing ? (
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="input-field"
                placeholder="+94XXXXXXXXX"
              />
            ) : (
              <p className="text-gray-900 font-medium">
                {user.phone || <span className="text-gray-400">Not provided</span>}
              </p>
            )}
          </div>

          {isEditing ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Province</label>
                <select name="province" value={formData.province} onChange={handleChange} className="input-field">
                  {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">District</label>
                <select name="district" value={formData.district} onChange={handleChange} className="input-field">
                  {availableDistricts.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Province</label>
                <p className="text-gray-900 font-medium">{user.province}</p>
               </div>
               <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">District</label>
                <p className="text-gray-900 font-medium">{user.district}</p>
               </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              City / Location
            </label>
            {isEditing ? (
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                className="input-field"
              />
            ) : (
              <p className="text-gray-900 font-medium">{user.location}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Language
            </label>
            {isEditing ? (
              <select
                name="preferred_language"
                value={formData.preferred_language}
                onChange={handleChange}
                className="input-field"
              >
                <option value="en">English</option>
                <option value="si">සිංහල</option>
                <option value="ta">தமிழ்</option>
              </select>
            ) : (
              <p className="text-gray-900 font-medium capitalize">{user.preferred_language}</p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          {isEditing ? (
            <>
              <button onClick={handleSave} disabled={isLoading} className="btn-primary flex-1">
                {isLoading ? t('loading') : t('save')}
              </button>
              <button
                onClick={() => setIsEditing(false)}
                disabled={isLoading}
                className="btn-outline flex-1"
              >
                {t('cancel')}
              </button>
            </>
          ) : (
            <button onClick={() => setIsEditing(true)} className="btn-primary w-full">
              ✏️ {t('edit')}
            </button>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="card text-center">
          <div className="text-2xl font-bold text-primary">{stats.activeListings}</div>
          <div className="text-sm text-gray-600">Active Listings</div>
        </div>
        <div className="card text-center">
          <div className="text-2xl font-bold text-primary">{stats.totalSales}</div>
          <div className="text-sm text-gray-600">Deals Completed</div>
        </div>
      </div>

      {/* Account Actions */}
      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Account Actions</h3>
        <div className="space-y-2">
          <button className="w-full text-left px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors">
            🔔 Notification Settings
          </button>
          <button className="w-full text-left px-4 py-3 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors">
            🔒 Change Password
          </button>
          <button
            onClick={() => window.location.href = '/login'} 
            className="w-full text-left px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium"
          >
            🚪 {t('logout')}
          </button>
        </div>
      </div>
    </div>
  );
}