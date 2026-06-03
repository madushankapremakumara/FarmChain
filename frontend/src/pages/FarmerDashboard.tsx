import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Alert from '../components/Alert';
import PostListingForm from '../components/PostListingForm';
// ✅ Import SalesService and Sale interface
import { ListingService, ChatService, SalesService, Listing, ContactRequest, Sale } from '../services/api';

export default function FarmerDashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  
  const [activeListings, setActiveListings] = useState<Listing[]>([]);
  const [soldListings, setSoldListings] = useState<Listing[]>([]);
  const [contactRequests, setContactRequests] = useState<ContactRequest[]>([]);
  
  // ✅ New state for Sales History from the backend
  const [sales, setSales] = useState<Sale[]>([]);
  
  const [showPostForm, setShowPostForm] = useState(false);
  const [activeTab, setActiveTab] = useState<'listings' | 'requests' | 'sales'>('listings');
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      setIsLoading(true);
      try {
        // 1. Fetch Listings
        const responseData = await ListingService.getListings();
        const allListings = Array.isArray(responseData) 
          ? responseData 
          : (responseData.results && Array.isArray(responseData.results) ? responseData.results : []);
        const myListings = allListings.filter((l: Listing) => l.farmer === user.id);
        setActiveListings(myListings.filter((l: Listing) => l.status === 'active'));
        setSoldListings(myListings.filter((l: Listing) => l.status === 'sold'));

        // 2. Fetch Contact Requests
        const requestsData = await ChatService.getContactRequests();
        const allRequests = Array.isArray(requestsData)
          ? requestsData
          : (requestsData.results && Array.isArray(requestsData.results) ? requestsData.results : []);
        const myRequests = allRequests.filter((r: ContactRequest) => r.farmer === user.id);
        setContactRequests(myRequests);

        // ✅ 3. Fetch Sales History from the new endpoint
        const salesData = await SalesService.getMySales();
        setSales(Array.isArray(salesData) ? salesData : []);
        
      } catch (error) {
        console.error("Failed to fetch dashboard data", error);
        setAlert({ type: 'error', message: 'Failed to load dashboard data.' });
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const handleApproveContact = async (requestId: number) => {
    try {
      await ChatService.respondToRequest(requestId, 'approved');
      setContactRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'approved' } : r));
      setAlert({ type: 'success', message: 'Contact request approved!' });
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to approve request.' });
    }
  };

  const handleDeclineContact = async (requestId: number) => {
    try {
      await ChatService.respondToRequest(requestId, 'declined');
      setContactRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'declined' } : r));
      setAlert({ type: 'success', message: 'Contact request declined.' });
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to decline request.' });
    }
  };

  const handleMarkAsSold = async (id: number) => {
    try {
      await ListingService.updateListing(id, { status: 'sold' });
      const listing = activeListings.find(l => l.id === id);
      if (listing) {
        setActiveListings(prev => prev.filter(l => l.id !== id));
        setSoldListings(prev => [...prev, { ...listing, status: 'sold' }]);
        setAlert({ type: 'success', message: 'Listing marked as sold!' });
      }
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to update listing status.' });
    }
  };

  const handleDeleteListing = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this listing?')) return;
    try {
      await ListingService.deleteListing(id);
      setActiveListings(prev => prev.filter(l => l.id !== id));
      setAlert({ type: 'success', message: 'Listing deleted!' });
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to delete listing.' });
    }
  };

  const handleListingPosted = (newListing: Listing) => {
    setActiveListings(prev => [newListing, ...prev]);
    setShowPostForm(false);
    setAlert({ type: 'success', message: 'Listing posted successfully!' });
  };

  if (user?.role !== 'farmer') {
    return (
      <div className="page-container">
        <div className="card text-center py-12">
          <p className="text-gray-600">Access denied. This page is for farmers only.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <div className="page-container text-center py-12">Loading Dashboard...</div>;
  }

  const pendingRequests = contactRequests.filter(r => r.status === 'pending').length;
  const approvedContacts = contactRequests.filter(r => r.status === 'approved').length;
  // Calculate total revenue from the sales array
  const totalRevenue = sales.reduce((sum, sale) => sum + (Number(sale.total_value) || 0), 0);

  return (
    <div className="page-container">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">👨‍🌾 Farmer Dashboard</h1>
          <p className="text-gray-600">Manage your listings and track sales</p>
        </div>
        <button 
          onClick={() => setShowPostForm(!showPostForm)} 
          className="btn-primary self-start"
        >
          📝 {t('postListing')}
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
          <div className="text-4xl font-bold mb-1">{activeListings.length}</div>
          <div className="text-blue-100 text-sm font-medium">Active Listings</div>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
          <div className="text-4xl font-bold mb-1">{soldListings.length}</div>
          <div className="text-green-100 text-sm font-medium">Deals Completed</div>
        </div>
        <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl p-6 text-white shadow-lg">
          <div className="text-4xl font-bold mb-1">{pendingRequests}</div>
          <div className="text-amber-100 text-sm font-medium">Pending Requests</div>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
          <div className="text-4xl font-bold mb-1">{approvedContacts}</div>
          <div className="text-purple-100 text-sm font-medium">Approved Contacts</div>
        </div>
      </div>

      {/* Wallet Balance Display for Farmers */}
      {user?.wallet_balance !== undefined && user.wallet_balance > 0 && (
        <div className="mb-8 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl p-6 flex items-center justify-between text-white shadow-lg">
          <div>
            <h3 className="font-bold text-lg flex items-center gap-2">
              💰 Farmer Wallet
            </h3>
            <p className="text-emerald-100 text-sm">Available balance from sales</p>
          </div>
          <div className="text-3xl font-bold">LKR {Number(user.wallet_balance).toLocaleString()}</div>
        </div>
      )}

      {/* Revenue Stat */}
      {sales.length > 0 && (
        <div className="mb-8 bg-emerald-50 border border-emerald-200 rounded-xl p-6 flex items-center justify-between">
          <div>
            <h3 className="text-emerald-900 font-bold text-lg">Total Revenue</h3>
            <p className="text-emerald-700 text-sm">Lifetime earnings from sales</p>
          </div>
          <div className="text-3xl font-bold text-emerald-600">LKR {totalRevenue.toLocaleString()}</div>
        </div>
      )}

      {/* Post Listing Form */}
      {showPostForm && (
        <div className="mb-8">
          <PostListingForm
            onSuccess={handleListingPosted}
            onCancel={() => setShowPostForm(false)}
            defaultValues={{
              district: user?.district || '',
              location_detail: user?.location || ''
            }}
            userId={user?.id}
            compact={true}
          />
        </div>
      )}

      <div className="card mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="inline-flex rounded-full border border-slate-200 bg-white shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setActiveTab('listings')}
              className={`px-5 py-3 text-sm font-medium transition ${activeTab === 'listings' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-slate-50'}`}
            >
              Listings
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('requests')}
              className={`px-5 py-3 text-sm font-medium transition ${activeTab === 'requests' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-slate-50'}`}
            >
              Contact Requests
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sales')}
              className={`px-5 py-3 text-sm font-medium transition ${activeTab === 'sales' ? 'bg-primary text-white' : 'text-gray-600 hover:bg-slate-50'}`}
            >
              Sales History
            </button>
          </div>
          <div className="text-sm text-gray-500">Organize your farming workflow by switching between the main dashboard views.</div>
        </div>
      </div>

      {activeTab === 'listings' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">📝 Active Listings</h2>
              <span className="bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full">
                {activeListings.length} Active
              </span>
            </div>
            
            {activeListings.length > 0 ? (
              <div className="space-y-3">
                {activeListings.map(listing => (
                  <div key={listing.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <span className="inline-block bg-primary text-white px-3 py-1 rounded-lg text-sm font-semibold mb-2">
                          {listing.crop_name}
                        </span>
                        <p className="text-gray-700 font-medium">{listing.quantity_kg} kg</p>
                        <p className="text-sm text-gray-500">{listing.location_detail}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-primary font-bold text-lg">
                          LKR {listing.price_per_kg ? Number(listing.price_per_kg).toFixed(2) : 'N/A'}
                        </p>
                        <p className="text-xs text-gray-400">/kg</p>
                      </div>
                    </div>
                    
                    <div className="flex gap-2 pt-3 border-t border-gray-100">
                      <button 
                        onClick={() => handleMarkAsSold(listing.id)} 
                        className="btn-success flex-1 text-sm py-2"
                      >
                        ✓ Mark as Sold
                      </button>
                      <button 
                        onClick={() => handleDeleteListing(listing.id)} 
                        className="bg-red-50 hover:bg-red-100 text-red-600 px-4 py-2 rounded-lg font-medium transition-colors"
                      >
                        🗑
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <div className="text-5xl mb-3">📝</div>
                <p className="font-medium">No active listings</p>
                <p className="text-sm text-gray-400 mt-1">Post your first listing to start selling</p>
              </div>
            )}
          </div>

          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">✅ Sold Listings</h2>
              <span className="bg-green-100 text-green-800 text-xs font-bold px-3 py-1 rounded-full">
                {soldListings.length} Sold
              </span>
            </div>
            {soldListings.length > 0 ? (
              <div className="space-y-3">
                {soldListings.map(listing => (
                  <div key={listing.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <span className="inline-block bg-green-500 text-white px-3 py-1 rounded-lg text-sm font-semibold mb-2">
                          {listing.crop_name}
                        </span>
                        <p className="text-gray-700 font-medium">{listing.quantity_kg} kg</p>
                        <p className="text-sm text-gray-500">{listing.location_detail}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-green-700 font-bold text-lg">
                          LKR {listing.price_per_kg ? Number(listing.price_per_kg).toFixed(2) : 'N/A'}
                        </p>
                        <p className="text-xs text-gray-400">/kg</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <div className="text-5xl mb-3">✅</div>
                <p className="font-medium">No sold listings yet</p>
                <p className="text-sm text-gray-400 mt-1">Your sold items will appear here</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'requests' && (
        <div className="card mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">💬 Contact Requests</h2>
            {pendingRequests > 0 && (
              <span className="bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1 rounded-full">
                {pendingRequests} Pending
              </span>
            )}
          </div>
          
          {contactRequests.length > 0 ? (
            <div className="space-y-3">
              {contactRequests.map(request => (
                <div key={request.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-semibold text-gray-900">Buyer ID: {request.buyer}</p>
                      <p className="text-sm text-gray-500">Listing #{request.listing}</p>
                    </div>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                      request.status === 'approved' ? 'bg-green-100 text-green-800' :
                      request.status === 'declined' ? 'bg-red-100 text-red-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {request.status.toUpperCase()}
                    </span>
                  </div>
                  
                  {request.status === 'pending' && (
                    <div className="flex gap-2 pt-3 border-t border-gray-100">
                      <button 
                        onClick={() => handleApproveContact(request.id)} 
                        className="btn-primary flex-1 text-sm py-2"
                      >
                        ✓ Approve
                      </button>
                      <button 
                        onClick={() => handleDeclineContact(request.id)} 
                        className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm py-2 px-4 rounded-lg font-medium transition-colors"
                      >
                        ✕ Decline
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <div className="text-5xl mb-3">💬</div>
              <p className="font-medium">No contact requests yet</p>
              <p className="text-sm text-gray-400 mt-1">Buyers will appear here when they request to contact you</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'sales' && (
        <div className="card mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">📊 Sales History</h2>
            {sales.length > 0 && (
              <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full">
                {sales.length} Sales
              </span>
            )}
          </div>
          
          {sales.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Crop</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Buyer</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Quantity</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Price/kg</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-700">Total</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {sales.map(sale => (
                    <tr key={sale.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium text-gray-900">{sale.crop_name}</td>
                      <td className="py-3 px-4 text-gray-600">{sale.buyer_name}</td>
                      <td className="py-3 px-4 text-gray-600">{sale.quantity_sold} kg</td>
                      <td className="py-3 px-4 text-right text-gray-600">
                        LKR {Number(sale.final_price).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-primary">
                        LKR {Number(sale.total_value).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-gray-600 text-sm">
                        {new Date(sale.sold_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <div className="text-5xl mb-3">📊</div>
              <p className="font-medium">No sales yet</p>
              <p className="text-sm text-gray-400 mt-1">Your completed sales will appear here</p>
            </div>
          )}
        </div>
      )}

    </div>
  );
}