// frontend/src/pages/Home.tsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
// removed unused language import
import { ListingService, MarketPrice, PricingService, Listing, normalizePaginatedOrArray } from '../services/api';
import { getCropImage } from '../config/crops';

export default function Home() {
  // language helper not used in this page
  const navigate = useNavigate();
  const [latestPrices, setLatestPrices] = useState<MarketPrice[]>([]);
  const [latestListings, setLatestListings] = useState<Listing[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prices, listings] = await Promise.all([
          PricingService.getMarketPrices(),
          ListingService.getListings({ status: 'active' })
        ]);
        
        setLatestPrices(normalizePaginatedOrArray(prices).slice(0, 10));
        setLatestListings(normalizePaginatedOrArray(listings).slice(0, 10));
      } catch (error) {
        console.error("Failed to fetch home data", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section with Video Background */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 w-full h-full">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover"
            poster="https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1920"
          >
            <source src="https://videos.pexels.com/video-files/2722271/2722271-hd_1920_1080_25fps.mp4" type="video/mp4" />
            <source src="https://videos.pexels.com/video-files/1546177/1546177-hd_1920_1080_24fps.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/70"></div>
        </div>

        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto">
          <div className="mb-6 animate-fade-in">
            <div className="flex justify-center mb-4">
              <div className="bg-white/10 backdrop-blur-md rounded-full p-4">
                <span className="text-6xl">🌾</span>
              </div>
            </div>
            <h1 className="text-5xl md:text-7xl font-bold text-white mb-4 drop-shadow-lg">
              FarmChain
            </h1>
            <p className="text-xl md:text-2xl text-gray-200 mb-8 max-w-3xl mx-auto leading-relaxed">
              Empowering rural farmers with direct market access and transparent pricing
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-4 mb-12">
            <button onClick={() => navigate('/signup')} className="bg-green-600 hover:bg-green-700 text-white px-8 py-4 rounded-lg font-semibold text-lg transition-all transform hover:scale-105 shadow-xl">
              Sign Up
            </button>
            <button onClick={() => navigate('/login')} className="bg-white/10 backdrop-blur-md hover:bg-white/20 text-white border-2 border-white px-8 py-4 rounded-lg font-semibold text-lg transition-all">
              Login
            </button>
            <button onClick={() => scrollToSection('market-prices')} className="bg-amber-600 hover:bg-amber-700 text-white px-8 py-4 rounded-lg font-semibold text-lg transition-all transform hover:scale-105 shadow-xl">
              Market Prices
            </button>
            <button onClick={() => scrollToSection('listings')} className="bg-white/10 backdrop-blur-md hover:bg-white/20 text-white border-2 border-white px-8 py-4 rounded-lg font-semibold text-lg transition-all">
              Listings
            </button>
          </div>

          <div className="animate-bounce">
            <button onClick={() => scrollToSection('features')} className="text-white text-3xl hover:scale-110 transition-transform">↓</button>
          </div>
        </div>
      </section>

      {/* Why Choose FarmChain Section */}
      <section id="features" className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-12 text-gray-900">Why Choose FarmChain?</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow text-center">
              <div className="text-4xl mb-4">📊</div>
              <h3 className="font-semibold text-lg mb-2">Market Prices</h3>
              <p className="text-gray-600 text-sm">Last Updated daily from major economic centers</p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow text-center">
              <div className="text-4xl mb-4">📝</div>
              <h3 className="font-semibold text-lg mb-2">Post Listing</h3>
              <p className="text-gray-600 text-sm">List your produce directly to buyers without middlemen</p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow text-center">
              <div className="text-4xl mb-4">💬</div>
              <h3 className="font-semibold text-lg mb-2">Chat</h3>
              <p className="text-gray-600 text-sm">Connect with buyers/farmers securely via our chat system</p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow text-center">
              <div className="text-4xl mb-4">🔒</div>
              <h3 className="font-semibold text-lg mb-2">Privacy First</h3>
              <p className="text-gray-600 text-sm">Phone numbers hidden until you approve contact requests</p>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Market Prices Section */}
      <section id="market-prices" className="py-20 px-4 bg-gradient-to-br from-amber-50 to-orange-50">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-4xl font-bold text-gray-900">Latest Market Prices</h2>
            <button onClick={() => navigate('/prices')} className="text-amber-600 hover:text-amber-700 font-semibold">View All →</button>
          </div>

          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto"></div>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {latestPrices.map((price, index) => (
                <div key={price.id || index} className="relative group bg-white rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all transform hover:-translate-y-1">
                  <div className="absolute top-0 left-0 bg-amber-600 text-white px-3 py-1 text-sm font-bold rounded-br-lg z-10">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  
                  {/* Card Image with Real Crop Photo */}
                  <div className="h-32 bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center overflow-hidden relative">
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
                    <h3 className="font-bold text-gray-900 mb-1 truncate">{price.crop_name}</h3>
                    <p className="text-sm text-gray-600 mb-2 truncate">📍 {price.market_location}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-amber-600 font-bold text-lg">LKR {Number(price.price_per_kg).toFixed(2)}</span>
                      <span className="text-xs text-gray-500">/kg</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-2">{new Date(price.updated_at).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {latestPrices.length === 0 && !isLoading && (
            <div className="text-center py-12 bg-white rounded-xl">
              <p className="text-gray-600">No price updates available yet.</p>
            </div>
          )}
        </div>
      </section>

      {/* Latest Listings Section */}
      <section id="listings" className="py-20 px-4 bg-gradient-to-br from-green-50 to-emerald-50">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-4xl font-bold text-gray-900">Latest Listings</h2>
            <button onClick={() => navigate('/listings')} className="text-green-600 hover:text-green-700 font-semibold">View All →</button>
          </div>

          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {latestListings.map((listing, index) => (
                <div key={listing.id || index} className="relative group bg-white rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all transform hover:-translate-y-1 cursor-pointer" onClick={() => navigate('/listings')}>
                  <div className="absolute top-0 left-0 bg-green-600 text-white px-3 py-1 text-sm font-bold rounded-br-lg z-10">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  
                  {/* Card Image with Real Crop Photo */}
                  <div className="h-32 bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center overflow-hidden relative">
                    <img 
                      src={getCropImage(listing.crop_name)} 
                      alt={listing.crop_name}
                      className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-300"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    <div className="absolute inset-0 opacity-10 pointer-events-none">
                      <div className="absolute top-2 left-2 text-6xl">🥬</div>
                      <div className="absolute bottom-2 right-2 text-6xl">🥬</div>
                    </div>
                  </div>
                  
                  <div className="p-4">
                    <h3 className="font-bold text-gray-900 mb-1 truncate">{listing.crop_name}</h3>
                    <p className="text-sm text-gray-600 mb-2">📦 {listing.quantity_kg} kg</p>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-green-600 font-bold">{listing.price_per_kg ? `LKR ${Number(listing.price_per_kg).toFixed(2)}` : 'Negotiable'}</span>
                    </div>
                    <p className="text-xs text-gray-500 mb-1">📍 {listing.district}</p>
                    <p className="text-xs text-gray-400">{new Date(listing.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {latestListings.length === 0 && !isLoading && (
            <div className="text-center py-12 bg-white rounded-xl">
              <p className="text-gray-600">No active listings yet.</p>
            </div>
          )}
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center p-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl">
              <div className="text-4xl font-bold text-green-600 mb-2">0</div>
              <div className="text-gray-600">Active Listings</div>
            </div>
            <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl">
              <div className="text-4xl font-bold text-blue-600 mb-2">500+</div>
              <div className="text-gray-600">Registered Farmers</div>
            </div>
            <div className="text-center p-6 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl">
              <div className="text-4xl font-bold text-purple-600 mb-2">200+</div>
              <div className="text-gray-600">Active Buyers</div>
            </div>
            <div className="text-center p-6 bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl">
              <div className="text-4xl font-bold text-amber-600 mb-2">1</div>
              <div className="text-gray-600">Market Centers Tracked</div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 px-4 bg-gray-100">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-12 text-gray-900">How It Works</h2>
          <div className="space-y-6">
            <div className="flex items-start gap-4 bg-white p-6 rounded-xl shadow-md">
              <div className="bg-green-600 text-white w-10 h-10 rounded-full flex items-center justify-center font-bold flex-shrink-0">1</div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Sign Up</h3>
                <p className="text-gray-600">Create your account as a farmer or buyer</p>
              </div>
            </div>
            <div className="flex items-start gap-4 bg-white p-6 rounded-xl shadow-md">
              <div className="bg-green-600 text-white w-10 h-10 rounded-full flex items-center justify-center font-bold flex-shrink-0">2</div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Browse or Post</h3>
                <p className="text-gray-600">Farmers post listings, buyers browse available produce</p>
              </div>
            </div>
            <div className="flex items-start gap-4 bg-white p-6 rounded-xl shadow-md">
              <div className="bg-green-600 text-white w-10 h-10 rounded-full flex items-center justify-center font-bold flex-shrink-0">3</div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Connect</h3>
                <p className="text-gray-600">Request contact, chat directly, negotiate terms</p>
              </div>
            </div>
            <div className="flex items-start gap-4 bg-white p-6 rounded-xl shadow-md">
              <div className="bg-green-600 text-white w-10 h-10 rounded-full flex items-center justify-center font-bold flex-shrink-0">4</div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Complete Deal</h3>
                <p className="text-gray-600">Mark as sold and track your sales history</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}