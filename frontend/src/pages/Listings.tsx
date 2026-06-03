// frontend/src/pages/Listings.tsx
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Alert from '../components/Alert';
import PostListingForm from '../components/PostListingForm';
import { ListingService, ChatService, Listing, normalizePaginatedOrArray } from '../services/api';
import { getCropImage } from '../config/crops';

export default function Listings() {
  const { user } = useAuth();
  const { t } = useLanguage();
  
  const [listings, setListings] = useState<Listing[]>([]);
  const [filterCrop, setFilterCrop] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;
  
  const [showPostForm, setShowPostForm] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchListings = async () => {
      setIsLoading(true);
      try {
        const data = await ListingService.getListings();
        let listingsArray = normalizePaginatedOrArray(data);

        if (!Array.isArray(data) && 'count' in data && data.count > listingsArray.length) {
          const totalPages = Math.ceil(data.count / 20);
          const remainingPages = Array.from(
            { length: totalPages - 1 },
            (_, i) => i + 2
          );

          const additionalPages = await Promise.all(
            remainingPages.map(page => ListingService.getListings({ page }))
          );

          additionalPages.forEach(pageData => {
            listingsArray.push(...normalizePaginatedOrArray(pageData));
          });
        }

        setListings(listingsArray);
      } catch (error) {
        console.error("Failed to fetch listings", error);
        setAlert({ type: 'error', message: 'Failed to load listings.' });
      } finally {
        setIsLoading(false);
      }
    };
    fetchListings();
  }, []);

  // Apply filters and sorting
  const filteredAndSortedListings = (listings || [])
    .filter(l => filterCrop ? l.crop_name.toLowerCase().includes(filterCrop.toLowerCase()) : true)
    .filter(l => filterLocation ? l.district.toLowerCase().includes(filterLocation.toLowerCase()) : true)
    .sort((a, b) => {
      if (sortBy === 'latest') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      const priceA = Number(a.price_per_kg) || 0;
      const priceB = Number(b.price_per_kg) || 0;
      if (sortBy === 'price-low') return priceA - priceB;
      if (sortBy === 'price-high') return priceB - priceA;
      return 0;
    });

  // Calculate pagination
  const totalPages = Math.max(1, Math.ceil(filteredAndSortedListings.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, filteredAndSortedListings.length);
  const currentListings = filteredAndSortedListings.slice(startIndex, endIndex);

  // Reset to page 1 when filters/sort change
  useEffect(() => {
    setCurrentPage(1);
  }, [filterCrop, filterLocation, sortBy]);

  // Generate page numbers
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      
      if (currentPage > 3) {
        pages.push('...');
      }
      
      const startPage = Math.max(2, currentPage - 1);
      const endPage = Math.min(totalPages - 1, currentPage + 1);
      
      for (let i = startPage; i <= endPage; i++) {
        if (!pages.includes(i)) {
          pages.push(i);
        }
      }
      
      if (currentPage < totalPages - 2) {
        pages.push('...');
      }
      
      if (!pages.includes(totalPages)) {
        pages.push(totalPages);
      }
    }
    
    return pages;
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages && page !== currentPage) {
      setCurrentPage(page);
      window.scrollTo({ top: 400, behavior: 'smooth' });
    }
  };

  const handleRequestContact = async (listing: Listing) => {
    if (!user) {
      setAlert({ type: 'error', message: 'Please login to contact farmers' });
      return;
    }
    if (listing.farmer === user.id) {
      setAlert({ type: 'error', message: 'You cannot contact your own listing.' });
      return;
    }
    try {
      await ChatService.createContactRequest(listing.id);
      setAlert({ type: 'success', message: `Contact request sent for ${listing.crop_name}!` });
    } catch (error: any) {
      const msg = error.response?.data?.detail || error.response?.data?.error || 'Failed to send request';
      setAlert({ type: 'error', message: Array.isArray(msg) ? msg.join(', ') : msg });
    }
  };

  const handleMarkAsSold = async (id: number) => {
    try {
      await ListingService.updateListing(id, { status: 'sold' });
      setListings(prev => prev.map(l => l.id === id ? { ...l, status: 'sold' } : l));
      setAlert({ type: 'success', message: 'Listing marked as sold!' });
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to update listing.' });
    }
  };

  const handleDeleteListing = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this listing?')) return;
    try {
      await ListingService.deleteListing(id);
      setListings(prev => prev.filter(l => l.id !== id));
      setAlert({ type: 'success', message: 'Listing deleted!' });
    } catch (error) {
      setAlert({ type: 'error', message: 'Failed to delete listing.' });
    }
  };

  const handleListingPosted = (newListing: Listing) => {
    setListings(prev => [newListing, ...prev]);
    setShowPostForm(false);
    setAlert({ type: 'success', message: 'Listing posted successfully!' });
    setCurrentPage(1);
  };

  return (
    <div className="page-container">
      {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <h1 className="section-title mb-0">{t('listings')}</h1>
        {user?.role === 'farmer' && (
          <button onClick={() => setShowPostForm(!showPostForm)} className="btn-primary">
            📝 {t('postListing')}
          </button>
        )}
      </div>

      <div className="card mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('cropType')}</label>
            <input
              type="text"
              value={filterCrop}
              onChange={(e) => setFilterCrop(e.target.value)}
              className="input-field"
              placeholder="Search crops..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('location')}</label>
            <input
              type="text"
              value={filterLocation}
              onChange={(e) => setFilterLocation(e.target.value)}
              className="input-field"
              placeholder="Search districts..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('sortBy')}</label>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input-field">
              <option value="latest">{t('latest')}</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {showPostForm && (
        <PostListingForm
          onSuccess={handleListingPosted}
          onCancel={() => setShowPostForm(false)}
          defaultValues={{
            district: user?.district || '',
            location_detail: user?.location || ''
          }}
          userId={user?.id}
        />
      )}

      {user?.role === 'farmer' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-yellow-800">
            💡 <strong>{t('poolingSuggestion')}</strong>
          </p>
        </div>
      )}

      {/* Results Count */}
      <div className="mb-6 flex items-center justify-between">
        <p className="text-gray-600">
          Showing <span className="font-semibold text-gray-900">{currentListings.length}</span> listings out of{' '}
          <span className="font-semibold text-gray-900">{filteredAndSortedListings.length}</span>
          {totalPages > 1 && (
            <span className="ml-2 text-sm text-gray-500">
              (Page {currentPage} of {totalPages})
            </span>
          )}
        </p>
      </div>

      {isLoading ? (
        <div className="text-center py-12"><p className="text-gray-600">{t('loading')}</p></div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {currentListings.map((listing) => (
              <div key={listing.id} className="card relative overflow-hidden">
                {/* Card Image */}
                <div className="h-48 bg-gradient-to-br from-green-400 to-emerald-500 overflow-hidden">
                  <img 
                    src={getCropImage(listing.crop_name)} 
                    alt={listing.crop_name}
                    className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
                
                {listing.status === 'sold' && (
                  <div className="absolute top-2 right-2 bg-red-500 text-white px-3 py-1 rounded-full text-xs font-semibold">SOLD</div>
                )}
                
                <div className="p-4">
                  <div className="mb-3">
                    <span className="inline-block bg-primary text-white px-3 py-1 rounded-full text-sm font-medium">
                      {listing.crop_name}
                    </span>
                  </div>
                  <h3 className="font-semibold text-lg text-gray-900 mb-2">{listing.quantity_kg} kg</h3>
                  {listing.price_per_kg && (
                    <p className="text-primary font-bold text-xl mb-2">
                      LKR {Number(listing.price_per_kg).toFixed(2)} / kg
                    </p>
                  )}
                  <div className="flex items-center text-sm text-gray-500 mb-4">
                    <span>📍 {listing.district}</span>
                    <span className="mx-2">•</span>
                    <span>👤 ID: {listing.farmer}</span>
                  </div>
                  <div className="border-t pt-3">
                    {user?.role === 'buyer' && listing.status === 'active' ? (
                      <button onClick={() => handleRequestContact(listing)} className="btn-secondary w-full text-sm py-2">
                        💬 {t('contactRequest')}
                      </button>
                    ) : user?.role === 'farmer' && user.id === listing.farmer && listing.status === 'active' ? (
                      <div className="flex gap-2">
                        <button onClick={() => handleMarkAsSold(listing.id)} className="btn-primary flex-1 text-sm py-2">
                          ✓ {t('markAsSold')}
                        </button>
                        <button onClick={() => handleDeleteListing(listing.id)} className="bg-red-500 hover:bg-red-600 text-white px-3 py-2 rounded-lg text-sm">🗑</button>
                      </div>
                    ) : listing.status === 'sold' ? (
                      <p className="text-center text-gray-500 text-sm">Deal Completed</p>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="mt-12 flex flex-col items-center justify-center space-y-4">
              <div className="flex items-center gap-2">
                {/* First Page Button */}
                <button
                  onClick={() => handlePageChange(1)}
                  disabled={currentPage === 1}
                  className={`px-3 py-2 rounded-lg font-semibold transition-all ${
                    currentPage === 1
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-white text-gray-700 hover:bg-green-50 hover:text-green-600 shadow'
                  }`}
                  title="First Page"
                >
                  ««
                </button>

                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                    currentPage === 1
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-white text-gray-700 hover:bg-green-50 hover:text-green-600 shadow'
                  }`}
                >
                  ← Previous
                </button>

                <div className="flex items-center gap-2">
                  {getPageNumbers().map((page, index) => (
                    <button
                      key={index}
                      onClick={() => typeof page === 'number' && handlePageChange(page)}
                      disabled={page === '...'}
                      className={`
                        min-w-[40px] h-10 flex items-center justify-center rounded-lg font-semibold transition-all
                        ${page === currentPage 
                          ? 'bg-green-600 text-white shadow-lg scale-105' 
                          : page === '...'
                          ? 'text-gray-400 cursor-default bg-transparent'
                          : 'bg-white text-gray-700 hover:bg-green-50 hover:text-green-600 shadow'
                        }
                      `}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                    currentPage === totalPages
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-white text-gray-700 hover:bg-green-50 hover:text-green-600 shadow'
                  }`}
                >
                  Next →
                </button>

                {/* Last Page Button */}
                <button
                  onClick={() => handlePageChange(totalPages)}
                  disabled={currentPage === totalPages}
                  className={`px-3 py-2 rounded-lg font-semibold transition-all ${
                    currentPage === totalPages
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-white text-gray-700 hover:bg-green-50 hover:text-green-600 shadow'
                  }`}
                  title="Last Page"
                >
                  »»
                </button>
              </div>
              
              {/* Progress Bar */}
              <div className="w-full max-w-xl h-2 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-green-500 to-emerald-500 transition-all duration-500 ease-out"
                  style={{ width: `${(currentPage / totalPages) * 100}%` }}
                />
              </div>
              
              <p className="text-sm text-gray-600 font-medium">
                Showing page {currentPage} of {totalPages}
              </p>
            </div>
          )}
        </>
      )}

      {filteredAndSortedListings.length === 0 && !isLoading && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📦</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Listings Found</h3>
          <p className="text-gray-600 mb-4">Try adjusting your filters or check back later</p>
          <button
            onClick={() => {
              setFilterCrop('');
              setFilterLocation('');
              setSortBy('latest');
            }}
            className="btn-primary"
          >
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
}