import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import { ChatService, ListingService, SalesService, Listing, Sale, normalizePaginatedOrArray } from '../services/api';

export default function BuyerDashboard() {
  const { user } = useAuth();
  // language helper not used in buyer dashboard
  
  const [listings, setListings] = useState<Listing[]>([]);
  const [purchases, setPurchases] = useState<Sale[]>([]);
  
  const [filterCrop, setFilterCrop] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [activeTab, setActiveTab] = useState<'browse' | 'purchases'>('browse');
  
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      setIsLoading(true);
      try {
        // 1. Fetch Active Listings
        const data = await ListingService.getListings({ status: 'active' });
        setListings(normalizePaginatedOrArray(data));

        // ✅ UPDATED: Use the new endpoint for buyer's purchases only
        const salesData = await SalesService.getMyPurchases(); 
        setPurchases(Array.isArray(salesData) ? salesData : []);

      } catch (error) {
        console.error("Failed to fetch dashboard data", error);
        setAlert({ type: 'error', message: 'Failed to load dashboard data.' });
        setListings([]);
        setPurchases([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const parsePrice = (price: number | null | string | undefined) => {
    const value = Number(price);
    return Number.isFinite(value) ? value : 0;
  };

  const formatPrice = (price: number | null | string | undefined) => {
    const value = Number(price);
    return Number.isFinite(value) ? value.toFixed(2) : 'N/A';
  };

  const filteredListings = (listings || [])
    .filter(l => {
      if (!filterCrop) return true;
      return l.crop_name && l.crop_name.toLowerCase().includes(filterCrop.toLowerCase());
    })
    .filter(l => {
      if (!filterLocation) return true;
      return l.district && l.district.toLowerCase().includes(filterLocation.toLowerCase());
    })
    .sort((a, b) => {
      if (sortBy === 'price-low') return parsePrice(a.price_per_kg) - parsePrice(b.price_per_kg);
      if (sortBy === 'price-high') return parsePrice(b.price_per_kg) - parsePrice(a.price_per_kg);
      return 0; 
    });

  const handleRequestContact = async (listing: Listing) => {
    if (!user) {
      setAlert({ type: 'error', message: 'Please login to contact farmers' });
      return;
    }

    try {
      await ChatService.createContactRequest(listing.id);
      setAlert({ type: 'success', message: `Contact request sent for ${listing.crop_name}!` });
    } catch (error: any) {
      const msg = error.response?.data?.detail || 'Failed to send request';
      setAlert({ type: 'error', message: msg });
    }
  };

  if (user?.role !== 'buyer') {
    return (
      <div className="page-container">
        <div className="card text-center py-12">
          <p className="text-gray-600">Access denied. This page is for buyers only.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <div className="page-container text-center py-12">Loading Dashboard...</div>;
  }

  const totalSpent = (purchases || []).reduce((sum, p) => sum + (Number(p.total_value) || 0), 0);

  return (
    <div className="page-container">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-1">🛒 Buyer Dashboard</h1>
        <p className="text-gray-600">Browse listings and track your purchases</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
          <div className="text-4xl font-bold mb-1">{(purchases || []).length}</div>
          <div className="text-blue-100 text-sm font-medium">Total Purchases</div>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
          <div className="text-4xl font-bold mb-1">LKR {totalSpent.toLocaleString()}</div>
          <div className="text-green-100 text-sm font-medium">Total Spent</div>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
          <div className="text-4xl font-bold mb-1">{(listings || []).length}</div>
          <div className="text-purple-100 text-sm font-medium">Active Listings</div>
        </div>
      </div>

      <div className="card mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="inline-flex rounded-full border border-slate-200 bg-white shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setActiveTab('browse')}
              className={`px-5 py-3 text-sm font-medium transition ${activeTab === 'browse' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-slate-50'}`}
            >
              Browse Listings
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('purchases')}
              className={`px-5 py-3 text-sm font-medium transition ${activeTab === 'purchases' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-slate-50'}`}
            >
              Purchase History
            </button>
          </div>
          <div className="text-sm text-gray-500">Switch between listing discovery and your purchase records.</div>
        </div>
      </div>

      {activeTab === 'browse' ? (
        <>
          <div className="card mb-8">
            <h2 className="text-lg font-bold text-gray-900 mb-4">🔍 Browse Listings</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Crop Type</label>
                <input 
                  type="text" 
                  value={filterCrop} 
                  onChange={(e) => setFilterCrop(e.target.value)} 
                  className="input-field"
                  placeholder="Search crops..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
                <input 
                  type="text" 
                  value={filterLocation} 
                  onChange={(e) => setFilterLocation(e.target.value)} 
                  className="input-field"
                  placeholder="Search districts..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input-field">
                  <option value="latest">Latest</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                </select>
              </div>
              <div className="flex items-end">
                <button 
                  onClick={() => { setFilterCrop(''); setFilterLocation(''); setSortBy('latest'); }} 
                  className="btn-outline w-full"
                >
                  🔄 Reset Filters
                </button>
              </div>
            </div>
          </div>

          <div className="card mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">📝 Available Produce</h2>
              <span className="bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full">
                {filteredListings.length} Listings
              </span>
            </div>
            
            {filteredListings.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredListings.map(listing => (
                  <div key={listing.id} className="border border-gray-200 rounded-xl p-5 hover:shadow-lg transition-all hover:-translate-y-1">
                    <div className="flex justify-between items-start mb-3">
                      <span className="bg-primary text-white px-3 py-1.5 rounded-lg text-sm font-semibold">
                        {listing.crop_name}
                      </span>
                      <div className="text-right">
                        <p className="text-primary font-bold text-lg">
                          {formatPrice(listing.price_per_kg) !== 'N/A' ? `LKR ${formatPrice(listing.price_per_kg)}` : 'N/A'}
                        </p>
                        <p className="text-xs text-gray-400">/kg</p>
                      </div>
                    </div>
                    
                    <p className="text-gray-700 font-medium mb-2">{listing.quantity_kg} kg available</p>
                    
                    <div className="flex items-center text-sm text-gray-500 mb-4 space-x-2">
                      <span className="flex items-center">
                        <span className="mr-1">📍</span> {listing.district}
                      </span>
                    </div>
                    
                    <div className="text-xs text-gray-400 mb-4">
                      Farmer ID: {listing.farmer}
                    </div>
                    
                    <button 
                      onClick={() => handleRequestContact(listing)} 
                      className="btn-secondary w-full py-2.5 font-medium"
                    >
                      💬 Request Contact
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 text-gray-500">
                <div className="text-6xl mb-4">🔍</div>
                <p className="font-medium text-lg">No listings match your filters</p>
                <p className="text-sm text-gray-400 mt-1">Try adjusting your search criteria</p>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">📊 Purchase History</h2>
            {(purchases || []).length > 0 && (
              <span className="bg-green-100 text-green-800 text-xs font-bold px-3 py-1 rounded-full">
                {(purchases || []).length} Purchases
              </span>
            )}
          </div>
          
          {(purchases || []).length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Crop</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Farmer</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Quantity</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Total</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {(purchases || []).map(purchase => (
                    <tr key={purchase.id} className="hover:bg-gray-50">
                      <td className="py-4 px-4 font-medium text-gray-900">{purchase.crop_name}</td>
                      <td className="py-4 px-4 text-gray-600">{purchase.farmer_name}</td>
                      <td className="py-4 px-4 text-gray-600">{purchase.quantity_sold} kg</td>
                      <td className="py-4 px-4 text-right font-bold text-primary text-lg">
                        LKR {Number(purchase.total_value || purchase.final_price).toLocaleString()}
                      </td>
                      <td className="py-4 px-4 text-gray-600 text-sm">
                        {purchase.sold_at ? new Date(purchase.sold_at).toLocaleDateString() : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-16 text-gray-500">
              <div className="text-6xl mb-4">📊</div>
              <p className="font-medium text-lg">No purchases yet</p>
              <p className="text-sm text-gray-400 mt-1">Your purchase history will appear here</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}