// frontend/src/pages/MarketPrices.tsx
import { useState, useEffect } from 'react';
// removed unused language import
import { useAuth } from '../context/AuthContext';
import { PricingService, MarketPrice, normalizePaginatedOrArray } from '../services/api';
import { DEC_LIST } from '../config/dec_list';
import { getCropImage } from '../config/crops';

export default function MarketPrices() {
  // language helper not used in this page
  const { user } = useAuth();
  const [prices, setPrices] = useState<MarketPrice[]>([]);
  const [filteredPrices, setFilteredPrices] = useState<MarketPrice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;
  
  const [searchCrop, setSearchCrop] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  
  // Edit modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingPrice, setEditingPrice] = useState<MarketPrice | null>(null);
  const [editFormData, setEditFormData] = useState({
    crop_name: '',
    market_location: '',
    price_per_kg: ''
  });
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const data = await PricingService.getMarketPrices();
        let pricesArray = normalizePaginatedOrArray(data);

        if (!Array.isArray(data) && 'count' in data && data.count > pricesArray.length) {
          const totalPages = Math.ceil(data.count / 20);
          const remainingPages = Array.from(
            { length: totalPages - 1 },
            (_, i) => i + 2
          );

          const additionalPages = await Promise.all(
            remainingPages.map(page => PricingService.getMarketPrices({ page }))
          );

          additionalPages.forEach(pageData => {
            pricesArray.push(...normalizePaginatedOrArray(pageData));
          });
        }

        setPrices(pricesArray);
        setFilteredPrices(pricesArray);
      } catch (error) {
        console.error("Failed to fetch market prices", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPrices();
  }, []);

  useEffect(() => {
    let filtered = prices;

    if (searchCrop) {
      filtered = filtered.filter(price => 
        price.crop_name.toLowerCase().includes(searchCrop.toLowerCase())
      );
    }

    if (searchLocation) {
      filtered = filtered.filter(price => 
        price.market_location.toLowerCase().includes(searchLocation.toLowerCase())
      );
    }

    setFilteredPrices(filtered);
    setCurrentPage(1);
  }, [searchCrop, searchLocation, prices]);

  // Calculate pagination
  const totalPages = Math.max(1, Math.ceil(filteredPrices.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, filteredPrices.length);
  const currentPrices = filteredPrices.slice(startIndex, endIndex);

  // Generate page numbers to display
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
      window.scrollTo({ top: 300, behavior: 'smooth' });
    }
  };

  const handleEditClick = (price: MarketPrice) => {
    setEditingPrice(price);
    setEditFormData({
      crop_name: price.crop_name,
      market_location: price.market_location,
      price_per_kg: price.price_per_kg.toString()
    });
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPrice) return;
    
    setIsUpdating(true);
    try {
      await PricingService.updateMarketPrice({
        crop_name: editFormData.crop_name,
        market_location: editFormData.market_location,
        price_per_kg: parseFloat(editFormData.price_per_kg)
      });
      
      // Update local state
      setPrices(prev => prev.map(p => 
        p.id === editingPrice.id 
          ? { ...p, price_per_kg: parseFloat(editFormData.price_per_kg) }
          : p
      ));
      
      setFilteredPrices(prev => prev.map(p =>
        p.id === editingPrice.id
          ? { ...p, price_per_kg: parseFloat(editFormData.price_per_kg) }
          : p
      ));
      
      setIsEditModalOpen(false);
      setEditingPrice(null);
    } catch (error) {
      console.error("Failed to update price", error);
      alert("Failed to update price. Please try again.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="page-container">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">Market Prices</h1>
        <p className="text-gray-600">Daily updated prices from major economic centers across Sri Lanka</p>
      </div>

      <div className="card mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Search by Crop</label>
            <input
              type="text"
              value={searchCrop}
              onChange={(e) => setSearchCrop(e.target.value)}
              placeholder="e.g., Rice, Onion, Potato..."
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Location</label>
            <select
              value={searchLocation}
              onChange={(e) => setSearchLocation(e.target.value)}
              className="input-field"
            >
              <option value="">All Locations</option>
              {DEC_LIST.map(dec => (
                <option key={dec} value={dec}>{dec}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="mb-6 flex items-center justify-between">
        <p className="text-gray-600">
          Showing <span className="font-semibold text-gray-900">{currentPrices.length}</span> price updates out of{' '}
          <span className="font-semibold text-gray-900">{filteredPrices.length}</span>
          {totalPages > 1 && (
            <span className="ml-2 text-sm text-gray-500">
              (Page {currentPage} of {totalPages})
            </span>
          )}
        </p>
        {(searchCrop || searchLocation) && (
          <button
            onClick={() => {
              setSearchCrop('');
              setSearchLocation('');
            }}
            className="text-amber-600 hover:text-amber-700 font-medium text-sm"
          >
            Clear Filters
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600"></div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {currentPrices.map((price, index) => (
              <div
                key={price.id || index}
                className="relative group bg-white rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1"
              >
                {/* Admin Edit Button */}
                {user?.role === 'admin' && (
                  <button
                    onClick={() => handleEditClick(price)}
                    className="absolute top-2 right-2 z-20 bg-black/30 hover:bg-black/60 backdrop-blur-sm text-white p-2 rounded-lg transition-all duration-200 opacity-40 hover:opacity-100"
                    title="Edit Price"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                )}

                <div className="absolute top-0 left-0 bg-amber-600 text-white px-3 py-1 text-sm font-bold rounded-br-lg z-10">
                  {String(startIndex + index + 1).padStart(2, '0')}
                </div>

                <div className="h-32 bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center relative overflow-hidden">
                  <img 
                    src={getCropImage(price.crop_name)} 
                    alt={price.crop_name}
                    className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-300"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  <div className="absolute inset-0 opacity-10 pointer-events-none">
                    <div className="absolute top-2 left-2 text-6xl">🌾</div>
                    <div className="absolute bottom-2 right-2 text-6xl">🌾</div>
                  </div>
                </div>

                <div className="p-4">
                  <h3 className="font-bold text-gray-900 mb-2 text-lg truncate">{price.crop_name}</h3>
                  <div className="flex items-center text-sm text-gray-600 mb-3">
                    <span className="text-pink-500 mr-1">📍</span>
                    <span className="truncate">{price.market_location}</span>
                  </div>
                  <div className="flex items-baseline justify-between mb-2">
                    <span className="text-amber-600 font-bold text-xl">LKR {Number(price.price_per_kg).toFixed(2)}</span>
                    <span className="text-gray-400 text-sm">/kg</span>
                  </div>
                  <div className="pt-3 border-t border-gray-100">
                    <p className="text-xs text-gray-400">
                      Updated: {new Date(price.updated_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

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
                      : 'bg-white text-gray-700 hover:bg-amber-50 hover:text-amber-600 shadow'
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
                      : 'bg-white text-gray-700 hover:bg-amber-50 hover:text-amber-600 shadow'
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
                          ? 'bg-amber-600 text-white shadow-lg scale-105' 
                          : page === '...'
                          ? 'text-gray-400 cursor-default bg-transparent'
                          : 'bg-white text-gray-700 hover:bg-amber-50 hover:text-amber-600 shadow'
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
                      : 'bg-white text-gray-700 hover:bg-amber-50 hover:text-amber-600 shadow'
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
                      : 'bg-white text-gray-700 hover:bg-amber-50 hover:text-amber-600 shadow'
                  }`}
                  title="Last Page"
                >
                  »»
                </button>
              </div>
              
              <div className="w-full max-w-xl h-2 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500 ease-out"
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

      {!isLoading && filteredPrices.length === 0 && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📊</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Prices Found</h3>
          <p className="text-gray-600 mb-4">Try adjusting your search filters</p>
          <button
            onClick={() => {
              setSearchCrop('');
              setSearchLocation('');
            }}
            className="btn-primary"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && editingPrice && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Edit Price</h2>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Crop Name
                </label>
                <input
                  type="text"
                  value={editFormData.crop_name}
                  disabled
                  className="input-field bg-gray-100 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Market Location
                </label>
                <input
                  type="text"
                  value={editFormData.market_location}
                  disabled
                  className="input-field bg-gray-100 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price per kg (LKR) *
                </label>
                <input
                  type="number"
                  value={editFormData.price_per_kg}
                  onChange={(e) => setEditFormData({ ...editFormData, price_per_kg: e.target.value })}
                  className="input-field"
                  min="0"
                  step="0.01"
                  required
                  autoFocus
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUpdating ? 'Updating...' : 'Update Price'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="btn-outline flex-1"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}