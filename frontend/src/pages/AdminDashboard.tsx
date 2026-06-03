import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import { AdminService, ListingService, PricingService, SalesService, normalizePaginatedOrArray, User, Listing, MarketPrice } from '../services/api';
import { CROP_LIST } from '../config/crops';
import { DEC_LIST } from '../config/dec_list';

type AdminTab = 'overview' | 'users' | 'listings' | 'prices' | 'sales' | 'support';

export default function AdminDashboard() {
  const { user } = useAuth();
  // language helper not used in admin dashboard
  
  // Tab state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  
  // Data state
  const [users, setUsers] = useState<User[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [marketPrices, setMarketPrices] = useState<MarketPrice[]>([]);
  const [stats, setStats] = useState({ 
    totalUsers: 0, 
    activeListings: 0, 
    totalSales: 0,
    pendingVerifications: 0,
    flaggedListings: 0
  });
  
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Search/Filter state
  const [userSearch, setUserSearch] = useState('');
  const [listingSearch, setListingSearch] = useState('');
  const [priceSearch, setPriceSearch] = useState('');
  
  // Price edit state
  const [editingPrice, setEditingPrice] = useState<MarketPrice | null>(null);
  const [priceFormData, setPriceFormData] = useState({
    crop_name: '',
    market_location: '',
    price_per_kg: ''
  });

  //support state
  const [supportUsers, setSupportUsers] = useState<User[]>([]);
  const [selectedSupportUser, setSelectedSupportUser] = useState<User | null>(null);
  const [supportMessages, setSupportMessages] = useState<any[]>([]);
  const [supportMessageInput, setSupportMessageInput] = useState('');
  const [supportSocket, setSupportSocket] = useState<WebSocket | null>(null);
  const [isSupportLoading, setIsSupportLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch Data on Mount
  useEffect(() => {
    const fetchData = async () => {
      if (!user || user.role !== 'admin') return;
      setIsLoading(true);
      try {
        const [fetchedUsers, fetchedListings, fetchedPrices, fetchedStats] = await Promise.all([
          AdminService.getUsers(),
          ListingService.getListings(),
          PricingService.getMarketPrices(),
          SalesService.getAdminStats().catch(() => ({ total_sales: 0, pending_verifications: 0 }))
        ]);

        const usersArray = normalizePaginatedOrArray(fetchedUsers);
        const listingsArray = normalizePaginatedOrArray(fetchedListings);
        const pricesArray = normalizePaginatedOrArray(fetchedPrices);

        setUsers(usersArray);
        setListings(listingsArray);
        setMarketPrices(pricesArray);
        
        setStats({
          totalUsers: usersArray.length,
          activeListings: listingsArray.filter((l: any) => l.status === 'active').length,
          totalSales: fetchedStats.total_sales || 0,
          pendingVerifications: usersArray.filter((u: User) => !u.is_verified && !u.is_blocked).length,
          flaggedListings: 0 // Could be extended with a 'flagged' status
        });

      } catch (error) {
        console.error("Failed to fetch admin data", error);
        setAlert({ type: 'error', message: 'Failed to load dashboard data.' });
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user]);

  // User Actions
  const handleVerifyUser = async (userId: number) => {
    try {
      await AdminService.performUserAction(userId, 'verify');
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_verified: true } : u));
      setAlert({ type: 'success', message: 'User verified successfully!' });
      setStats(prev => ({ ...prev, pendingVerifications: Math.max(0, prev.pendingVerifications - 1) }));
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to verify user.' });
    }
  };

  const handleBlockUser = async (userId: number) => {
    try {
      const userObj = users.find(u => u.id === userId);
      const action: 'block' | 'unblock' = userObj?.is_blocked ? 'unblock' : 'block';
      await AdminService.performUserAction(userId, action);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_blocked: !u.is_blocked } : u));
      setAlert({ type: 'success', message: 'User status updated!' });
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to update user status.' });
    }
  };

  // Listing Actions
  const handleRemoveListing = async (listingId: number) => {
    if (!window.confirm('Are you sure you want to remove this listing?')) return;
    try {
      await ListingService.deleteListing(listingId);
      setListings(prev => prev.filter(l => l.id !== listingId));
      setAlert({ type: 'success', message: 'Listing removed!' });
      setStats(prev => ({ ...prev, activeListings: Math.max(0, prev.activeListings - 1) }));
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to remove listing.' });
    }
  };

  // Price Actions
  const handleEditPrice = (price: MarketPrice) => {
    setEditingPrice(price);
    setPriceFormData({
      crop_name: price.crop_name,
      market_location: price.market_location,
      price_per_kg: price.price_per_kg.toString()
    });
  };

  const handleUpdatePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPrice) return;
    
    try {
      await PricingService.updateMarketPrice({
        crop_name: priceFormData.crop_name,
        market_location: priceFormData.market_location,
        price_per_kg: parseFloat(priceFormData.price_per_kg)
      });
      
      setMarketPrices(prev => prev.map(p => 
        p.id === editingPrice.id 
          ? { ...p, price_per_kg: parseFloat(priceFormData.price_per_kg) }
          : p
      ));
      
      setEditingPrice(null);
      setAlert({ type: 'success', message: 'Market price updated!' });
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to update price.' });
    }
  };

  const handleCancelEdit = () => {
    setEditingPrice(null);
    setPriceFormData({ crop_name: '', market_location: '', price_per_kg: '' });
  };

  // Filter helpers
  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.district.toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredListings = listings.filter(l => 
    l.crop_name.toLowerCase().includes(listingSearch.toLowerCase()) ||
    l.district.toLowerCase().includes(listingSearch.toLowerCase())
  );

  const filteredPrices = marketPrices.filter(p => 
    p.crop_name.toLowerCase().includes(priceSearch.toLowerCase()) ||
    p.market_location.toLowerCase().includes(priceSearch.toLowerCase())
  );

  // Fetch users available for support chat
  const fetchSupportUsers = async () => {
    try {
      // Fetch all users (you can filter to only verified/active if needed)
      const data = await AdminService.getUsers();
      setSupportUsers(normalizePaginatedOrArray(data).filter((u: User) => !u.is_blocked));
    } catch (error) {
      console.error("Failed to fetch support users", error);
    }
  };

  // Fetch support chat history
  const fetchSupportChatHistory = async (userId: number) => {
    try {
      const data = await AdminService.getSupportChatHistory(userId);
      setSupportMessages(normalizePaginatedOrArray(data));
      scrollToBottom();
    } catch (error) {
      console.error("Failed to fetch support chat", error);
    }
  };

  // Handle sending support messages
  const handleSendSupportMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMessageInput.trim() || !selectedSupportUser) return;
    const messageContent = supportMessageInput.trim();

    try {
      await AdminService.sendSupportMessage({
        recipient_id: selectedSupportUser.id,
        content: messageContent,
        sender_role: 'admin'
      });

      // Optimistic update
      const newMessage = {
        id: Date.now(),
        content: messageContent,
        sender: user?.id,
        sender_role: 'admin',
        recipient: selectedSupportUser.id,
        timestamp: new Date().toISOString(),
        is_read: false
      };
      
      setSupportMessages(prev => [...prev, newMessage]);
      setSupportMessageInput('');
      scrollToBottom();

      // If using WebSocket, also send via socket
      if (supportSocket?.readyState === WebSocket.OPEN) {
        supportSocket.send(JSON.stringify({
          type: 'support_message',
          recipient_id: selectedSupportUser.id,
          content: messageContent
        }));
      }
    } catch (error) {
      console.error("Failed to send support message", error);
      setAlert({ type: 'error', message: 'Failed to send message.' });
    }
  };

  
  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Add WebSocket connection for real-time support chat
  useEffect(() => {
    if (!selectedSupportUser || !user) return;

    // Connect to support chat WebSocket
    const token = localStorage.getItem('accessToken');
    const wsUrl = `ws://localhost:8000/ws/support/chat/?admin_id=${user.id}&user_id=${selectedSupportUser.id}&token=${token}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log("✅ Support WebSocket Connected");
      setSupportSocket(ws);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'support_message') {
          setSupportMessages(prev => {
            // Prevent duplicates
            if (prev.some(m => m.id === data.message.id)) return prev;
            return [...prev, data.message];
          });
          scrollToBottom();
        }
      } catch (err) {
        console.error("Error parsing support WS message", err);
      }
    };

    ws.onerror = (err) => {
      console.error("❌ Support WebSocket Error:", err);
    };

    ws.onclose = () => {
      console.log("🔌 Support WebSocket Disconnected");
      setSupportSocket(null);
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [selectedSupportUser, user]);

  // Fetch support users when tab is activated
  useEffect(() => {
    if (activeTab === 'support') {
      fetchSupportUsers();
    }
  }, [activeTab]);

  // Fetch chat history when user is selected
  useEffect(() => {
    if (selectedSupportUser) {
      setIsSupportLoading(true);
      fetchSupportChatHistory(selectedSupportUser.id).finally(() => {
        setIsSupportLoading(false);
      });
    }
  }, [selectedSupportUser]);

  // Tab content components
  const renderOverviewTab = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card text-center p-4 bg-gradient-to-br from-blue-50 to-cyan-50">
          <div className="text-3xl font-bold text-blue-600">{stats.totalUsers}</div>
          <div className="text-sm text-gray-600">Total Users</div>
        </div>
        <div className="card text-center p-4 bg-gradient-to-br from-green-50 to-emerald-50">
          <div className="text-3xl font-bold text-green-600">{stats.activeListings}</div>
          <div className="text-sm text-gray-600">Active Listings</div>
        </div>
        <div className="card text-center p-4 bg-gradient-to-br from-amber-50 to-orange-50">
          <div className="text-3xl font-bold text-amber-600">{stats.totalSales}</div>
          <div className="text-sm text-gray-600">Completed Sales</div>
        </div>
        <div className="card text-center p-4 bg-gradient-to-br from-yellow-50 to-amber-50">
          <div className="text-3xl font-bold text-yellow-600">{stats.pendingVerifications}</div>
          <div className="text-sm text-gray-600">Pending Verifications</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4">⚡ Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button 
            onClick={() => setActiveTab('users')}
            className="btn-outline text-sm py-2 hover:bg-blue-50 hover:text-blue-600"
          >
            👥 Manage Users
          </button>
          <button 
            onClick={() => setActiveTab('listings')}
            className="btn-outline text-sm py-2 hover:bg-green-50 hover:text-green-600"
          >
            📝 Moderate Listings
          </button>
          <button 
            onClick={() => setActiveTab('prices')}
            className="btn-outline text-sm py-2 hover:bg-amber-50 hover:text-amber-600"
          >
            📊 Update Prices
          </button>
          <button 
            onClick={() => setActiveTab('sales')}
            className="btn-outline text-sm py-2 hover:bg-purple-50 hover:text-purple-600"
          >
            💰 View Sales
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-4">📋 Recent Activity</h3>
        <div className="space-y-3">
          {users.slice(0, 5).map(u => (
            <div key={u.id} className="flex items-center justify-between py-2 border-b last:border-0">
              <div>
                <p className="font-medium">{u.username}</p>
                <p className="text-xs text-gray-500">{u.email} • {u.district}</p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full ${
                u.is_blocked ? 'bg-red-100 text-red-800' : 
                u.is_verified ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
              }`}>
                {u.is_blocked ? 'Blocked' : u.is_verified ? 'Verified' : 'Pending'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderUsersTab = () => (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <input
            type="text"
            placeholder="Search users by name, email, or location..."
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            className="input-field flex-1"
          />
          <div className="flex gap-2">
            <button className="btn-outline text-sm">Filter</button>
            <button className="btn-primary text-sm">Export CSV</button>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">User</th>
                <th className="px-4 py-3 text-left font-semibold">Role</th>
                <th className="px-4 py-3 text-left font-semibold">Location</th>
                <th className="px-4 py-3 text-center font-semibold">Status</th>
                <th className="px-4 py-3 text-center font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map(user => (
                <tr key={user.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium">{user.username}</p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                  </td>
                  <td className="px-4 py-3 capitalize">{user.role}</td>
                  <td className="px-4 py-3">{user.district}, {user.province}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-block px-2 py-1 rounded-full text-xs ${
                      user.is_blocked ? 'bg-red-100 text-red-800' : 
                      user.is_verified ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {user.is_blocked ? 'Blocked' : user.is_verified ? 'Verified' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex justify-center gap-2">
                      {!user.is_verified && !user.is_blocked && (
                        <button 
                          onClick={() => handleVerifyUser(user.id)} 
                          className="text-green-600 hover:text-green-700 text-xs font-medium"
                        >
                          ✓ Verify
                        </button>
                      )}
                      <button 
                        onClick={() => handleBlockUser(user.id)} 
                        className={`text-xs font-medium ${
                          user.is_blocked ? 'text-green-600 hover:text-green-700' : 'text-red-600 hover:text-red-700'
                        }`}
                      >
                        {user.is_blocked ? 'Unblock' : 'Block'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredUsers.length === 0 && (
          <div className="text-center py-8 text-gray-500">No users found</div>
        )}
      </div>
    </div>
  );

  const renderListingsTab = () => (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <input
            type="text"
            placeholder="Search listings by crop or location..."
            value={listingSearch}
            onChange={(e) => setListingSearch(e.target.value)}
            className="input-field flex-1"
          />
          <select className="input-field sm:w-48">
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="sold">Sold</option>
            <option value="removed">Removed</option>
          </select>
          <button className="btn-primary text-sm">Filter</button>
        </div>
      </div>

      {/* Listings Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Crop</th>
                <th className="px-4 py-3 text-left font-semibold">Quantity</th>
                <th className="px-4 py-3 text-left font-semibold">Price</th>
                <th className="px-4 py-3 text-left font-semibold">Farmer</th>
                <th className="px-4 py-3 text-left font-semibold">Location</th>
                <th className="px-4 py-3 text-center font-semibold">Status</th>
                <th className="px-4 py-3 text-center font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredListings.map(listing => (
                <tr key={listing.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{listing.crop_name}</td>
                  <td className="px-4 py-3">{listing.quantity_kg} kg</td>
                  <td className="px-4 py-3 text-primary font-semibold">
                    LKR {listing.price_per_kg ? Number(listing.price_per_kg).toFixed(2) : 'N/A'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-gray-100 px-2 py-1 rounded">ID: {listing.farmer}</span>
                  </td>
                  <td className="px-4 py-3">{listing.district}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-block px-2 py-1 rounded-full text-xs ${
                      listing.status === 'active' ? 'bg-green-100 text-green-800' :
                      listing.status === 'sold' ? 'bg-blue-100 text-blue-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {listing.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button 
                      onClick={() => handleRemoveListing(listing.id)} 
                      className="text-red-600 hover:text-red-700 text-xs font-medium"
                    >
                      🗑 Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredListings.length === 0 && (
          <div className="text-center py-8 text-gray-500">No listings found</div>
        )}
      </div>
    </div>
  );

  const renderPricesTab = () => (
    <div className="space-y-4">
      {/* Search */}
      <div className="card p-4">
        <input
          type="text"
          placeholder="Search prices by crop or location..."
          value={priceSearch}
          onChange={(e) => setPriceSearch(e.target.value)}
          className="input-field"
        />
      </div>

      {/* Prices Table with Inline Edit */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Crop</th>
                <th className="px-4 py-3 text-left font-semibold">Location</th>
                <th className="px-4 py-3 text-left font-semibold">Price (LKR/kg)</th>
                <th className="px-4 py-3 text-left font-semibold">Last Updated</th>
                <th className="px-4 py-3 text-center font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPrices.map(price => (
                <tr key={price.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{price.crop_name}</td>
                  <td className="px-4 py-3">{price.market_location}</td>
                  
                  {/* Edit Mode */}
                  {editingPrice?.id === price.id ? (
                    <td className="px-4 py-3">
                      <form onSubmit={handleUpdatePrice} className="flex items-center gap-2">
                        <input
                          type="number"
                          value={priceFormData.price_per_kg}
                          onChange={(e) => setPriceFormData({...priceFormData, price_per_kg: e.target.value})}
                          className="input-field w-24 text-sm py-1"
                          min="0"
                          step="0.01"
                          autoFocus
                        />
                        <button type="submit" className="text-green-600 hover:text-green-700 text-xs">✓</button>
                        <button type="button" onClick={handleCancelEdit} className="text-gray-400 hover:text-gray-600 text-xs">✕</button>
                      </form>
                    </td>
                  ) : (
                    <td className="px-4 py-3 text-amber-600 font-semibold">
                      LKR {Number(price.price_per_kg).toFixed(2)}
                    </td>
                  )}
                  
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {new Date(price.updated_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {editingPrice?.id !== price.id && (
                      <button 
                        onClick={() => handleEditPrice(price)} 
                        className="text-blue-600 hover:text-blue-700 text-xs font-medium"
                      >
                        ✏️ Edit
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredPrices.length === 0 && (
          <div className="text-center py-8 text-gray-500">No prices found</div>
        )}
      </div>

      {/* Add New Price Form */}
      <div className="card p-6 bg-blue-50 border border-blue-200">
        <h3 className="text-lg font-semibold mb-4">➕ Add New Price Entry</h3>
        <form onSubmit={handleUpdatePrice} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Crop</label>
            <select 
              value={priceFormData.crop_name}
              onChange={(e) => setPriceFormData({...priceFormData, crop_name: e.target.value})}
              className="input-field" 
              required 
            >
              <option value="">Select Crop</option>
              {CROP_LIST.map(crop => (
                <option key={crop} value={crop}>{crop}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">DEC/Location</label>
            <select
              value={priceFormData.market_location}
              onChange={(e) => setPriceFormData({...priceFormData, market_location: e.target.value})}
              className="input-field"
              required
            >
              <option value="">Select Location</option>
              {DEC_LIST.map(dec => (
                <option key={dec} value={dec}>{dec}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Price (LKR/kg)</label>
            <input 
              type="number" 
              value={priceFormData.price_per_kg}
              onChange={(e) => setPriceFormData({...priceFormData, price_per_kg: e.target.value})}
              className="input-field" 
              min="0" 
              step="0.01" 
              required 
            />
          </div>
          <button type="submit" className="btn-primary">Add Price</button>
        </form>
      </div>
    </div>
  );

  const renderSalesTab = () => (
    <div className="space-y-4">
      <div className="card p-6 text-center">
        <div className="text-4xl mb-4">💰</div>
        <h3 className="text-lg font-semibold mb-2">Sales Management</h3>
        <p className="text-gray-600 mb-4">Track completed transactions and export reports</p>
        <button className="btn-primary">View Sales Report</button>
      </div>
      
      <div className="card p-6">
        <h4 className="font-semibold mb-3">📊 Quick Stats</h4>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-green-600">{stats.totalSales}</div>
            <div className="text-xs text-gray-600">Total Sales</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-600">LKR 0</div>
            <div className="text-xs text-gray-600">Revenue</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-amber-600">0</div>
            <div className="text-xs text-gray-600">Pending</div>
          </div>
        </div>
      </div>
    </div>
  );

  // Add this new tab renderer function (add it before the return statement)
  const renderSupportTab = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-300px)]">
      {/* User List Sidebar */}
      <div className="card overflow-hidden flex flex-col">
        <div className="p-4 border-b bg-gray-50">
          <h3 className="font-semibold text-gray-900">🎧 Support Users</h3>
          <input
            type="text"
            placeholder="Search users..."
            className="input-field mt-2 text-sm"
            onChange={(e) => {
              const term = e.target.value.toLowerCase();
              const filtered = supportUsers.filter(u => 
                u.username.toLowerCase().includes(term) ||
                u.email.toLowerCase().includes(term)
              );
              setSupportUsers(filtered);
            }}
          />
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {supportUsers.map(u => (
            <button
              key={u.id}
              onClick={() => setSelectedSupportUser(u)}
              className={`w-full p-3 text-left border-b hover:bg-gray-50 transition-colors ${
                selectedSupportUser?.id === u.id ? 'bg-blue-50 border-blue-200' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                  u.role === 'farmer' ? 'bg-green-500' : 'bg-blue-500'
                }`}>
                  {u.username.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{u.username}</p>
                  <p className="text-xs text-gray-500 truncate">{u.email}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  u.is_verified ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {u.is_verified ? '✓' : '⏳'}
                </span>
              </div>
            </button>
          ))}
          
          {supportUsers.length === 0 && (
            <div className="p-4 text-center text-gray-500 text-sm">
              No users found
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="lg:col-span-2 card flex flex-col">
        {selectedSupportUser ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                  selectedSupportUser.role === 'farmer' ? 'bg-green-500' : 'bg-blue-500'
                }`}>
                  {selectedSupportUser.username.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">{selectedSupportUser.username}</h4>
                  <p className="text-xs text-gray-500">
                    {selectedSupportUser.role} • {selectedSupportUser.district}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedSupportUser(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {isSupportLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                </div>
              ) : supportMessages.length > 0 ? (
                supportMessages.map((msg, index) => {
                  const isAdmin = msg.sender_role === 'admin' || msg.sender === user?.id;
                  const isConsecutive = index > 0 && 
                    supportMessages[index - 1].sender_role === msg.sender_role;
                  
                  return (
                    <div
                      key={msg.id || index}
                      className={`flex ${isAdmin ? 'justify-end' : 'justify-start'} ${
                        isConsecutive ? 'mt-1' : 'mt-3'
                      }`}
                    >
                      <div
                        className={`max-w-[75%] px-4 py-2 rounded-2xl ${
                          isAdmin
                            ? 'bg-blue-600 text-white rounded-br-md'
                            : 'bg-gray-100 text-gray-900 rounded-bl-md'
                        }`}
                      >
                        {!isConsecutive && !isAdmin && (
                          <p className="text-xs font-medium text-gray-500 mb-1">
                            {selectedSupportUser.username}
                          </p>
                        )}
                        <p className="text-sm">{msg.content}</p>
                        <p className={`text-xs mt-1 ${
                          isAdmin ? 'text-blue-100' : 'text-gray-400'
                        }`}>
                          {new Date(msg.timestamp).toLocaleTimeString([], { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <div className="text-4xl mb-3">💬</div>
                  <p className="font-medium">Start a conversation</p>
                  <p className="text-sm">Send a message to begin support chat</p>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendSupportMessage} className="p-4 border-t bg-gray-50">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={supportMessageInput}
                  onChange={(e) => setSupportMessageInput(e.target.value)}
                  placeholder="Type your support message..."
                  className="input-field flex-1"
                  disabled={isSupportLoading}
                />
                <button
                  type="submit"
                  disabled={!supportMessageInput.trim() || isSupportLoading}
                  className="btn-primary px-6 disabled:opacity-50"
                >
                  Send
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2 text-center">
                🎧 You're chatting as <strong>FarmChain Support</strong>
              </p>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <div className="text-5xl mb-4">🎧</div>
              <h4 className="font-semibold text-gray-900 mb-2">FarmChain Support</h4>
              <p className="text-sm">Select a user from the list to start chatting</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (user?.role !== 'admin') {
    return (
      <div className="page-container">
        <div className="card text-center py-12">
          <p className="text-gray-600">Access denied. This page is for administrators only.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <div className="page-container text-center py-12">Loading Dashboard...</div>;
  }

  return (
    <div className="page-container">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <h1 className="section-title mb-0">⚙️ Admin Dashboard</h1>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full">
            👤 {user?.username}
          </span>
          <span>•</span>
          <span>Last login: {new Date().toLocaleDateString()}</span>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="card mb-6 p-1 bg-gray-100 rounded-lg">
        <div className="flex flex-wrap gap-1">
          {[
            { id: 'overview', label: '📊 Overview', count: null },
            { id: 'users', label: '👥 Users', count: stats.pendingVerifications },
            { id: 'listings', label: '📝 Listings', count: stats.activeListings },
            { id: 'prices', label: '📈 Prices', count: marketPrices.length },
            { id: 'sales', label: '💰 Sales', count: stats.totalSales },
            { id: 'support', label: '🎧 Support', count: stats.pendingVerifications }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as AdminTab)}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-md font-medium text-sm transition-all
                ${activeTab === tab.id 
                  ? 'bg-white text-gray-900 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                }
              `}
            >
              {tab.label}
              {tab.count !== null && tab.count > 0 && (
                <span className={`
                  text-xs px-2 py-0.5 rounded-full
                  ${activeTab === tab.id ? 'bg-blue-100 text-blue-800' : 'bg-gray-200 text-gray-700'}
                `}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {activeTab === 'overview' && renderOverviewTab()}
        {activeTab === 'users' && renderUsersTab()}
        {activeTab === 'listings' && renderListingsTab()}
        {activeTab === 'prices' && renderPricesTab()}
        {activeTab === 'sales' && renderSalesTab()}
        {activeTab === 'support' && renderSupportTab()}
      </div>
    </div>
  );
}