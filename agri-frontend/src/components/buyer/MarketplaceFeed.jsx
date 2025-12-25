import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import axios from '../../api/axios';
import Navbar from '../common/Navbar';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  FaMapMarkerAlt, 
  FaPhone, 
  FaLeaf,
  FaRupeeSign,
  FaEye,
  FaFilter,
  FaShoppingCart,
  FaHeart,
  FaShare,
  FaStar,
  FaTruck,
  FaCalendar,
  FaCheckCircle,
  FaImage,
  FaSearch,
  FaPlus
} from 'react-icons/fa';
import '../../styles/buyer/MarketplaceFeed.css';

const MarketplaceFeed = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    cropType: 'All',
    district: '',
    status: 'Available'
  });

  useEffect(() => {
    fetchListings();
  }, []);

  const fetchListings = async () => {
    try {
      const response = await axios.get('/marketplace/feed');
      console.log('Marketplace response:', response.data);
      
      if (response.data.success) {
        setListings(response.data.listings || response.data.data || []);
      } else {
        toast.error('Failed to load marketplace listings');
      }
    } catch (error) {
      console.error('Fetch marketplace error:', error);
      toast.error('Failed to load marketplace');
    } finally {
      setLoading(false);
    }
  };

  // Filter listings based on selected filters
  const filteredListings = listings.filter(listing => {
    const matchesCrop = filters.cropType === 'All' || listing.cropType === filters.cropType;
    const matchesDistrict = !filters.district || listing.location?.district?.toLowerCase().includes(filters.district.toLowerCase());
    const matchesStatus = listing.status === filters.status;
    
    return matchesCrop && matchesDistrict && matchesStatus;
  });

  // Handle purchase
  const handlePurchase = async (listingId) => {
    try {
      const response = await axios.post(`/marketplace/purchase/${listingId}`);
      if (response.data.success) {
        toast.success('Purchase request sent successfully!');
        fetchListings(); // Refresh listings
      } else {
        toast.error('Failed to process purchase');
      }
    } catch (error) {
      console.error('Purchase error:', error);
      toast.error('Error processing purchase');
    }
  };

  // Handle like/save
  const handleLike = (listingId) => {
    // Implement like functionality
    toast.info('Added to favorites!');
  };

  // Handle share
  const handleShare = (listing) => {
    if (navigator.share) {
      navigator.share({
        title: `${listing.cropType} - ${listing.quantity} tons`,
        text: `Check out this ${listing.cropType} listing: ${listing.quantity} tons for ₹${listing.pricePerTon}/ton`,
        url: window.location.href
      });
    } else {
      // Fallback - copy to clipboard
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <div className="marketplace-page">
        <Navbar />
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading marketplace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="marketplace-page">
      <Navbar />
      
      <div className="marketplace-container">
        {/* Header */}
        <div className="marketplace-header">
          <h1>
            <FaLeaf className="header-icon" />
            {language === 'ta' ? 'வேளாண் கழிவு சந்தை' : 'Agricultural Waste Marketplace'}
          </h1>
          <p>
            {language === 'ta' 
              ? 'விவசாயிகளிடமிருந்து நேரடியாக பயிர் கழிவுகளை வாங்கவும்' 
              : 'Buy agricultural waste directly from farmers'}
          </p>
        </div>

        {/* Create Listing Button for Farmers */}
        {user?.role === 'farmer' && (
          <div className="create-listing-section">
            <button 
              className="create-listing-btn"
              onClick={() => navigate('/farmer/listings')}
            >
              <FaPlus /> Create Listing
            </button>
          </div>
        )}

        {/* Filters */}
        <div className="filters-section">
          <div className="filter-item">
            <label>
              <FaFilter /> {language === 'ta' ? 'பயிர் வகை' : 'Crop Type'}
            </label>
            <select
              value={filters.cropType}
              onChange={(e) => setFilters({...filters, cropType: e.target.value})}
            >
              <option value="All">All Types</option>
              <option value="Paddy Straw">Paddy Straw</option>
              <option value="Husk">Husk</option>
              <option value="Sugarcane Bagasse">Sugarcane Bagasse</option>
              <option value="Cotton Stalks">Cotton Stalks</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="filter-item">
            <label>
              <FaMapMarkerAlt /> {language === 'ta' ? 'மாவட்டம்' : 'District'}
            </label>
            <input
              type="text"
              placeholder="Search by district..."
              value={filters.district}
              onChange={(e) => setFilters({...filters, district: e.target.value})}
            />
          </div>

          <div className="filter-item">
            <label>{language === 'ta' ? 'நிலை' : 'Status'}</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({...filters, status: e.target.value})}
            >
              <option value="Available">Available</option>
              <option value="Reserved">Reserved</option>
            </select>
          </div>
        </div>

        {/* Listings Count */}
        <div className="listings-count">
          <p>{filteredListings.length} {language === 'ta' ? 'பட்டியல்கள் கிடைக்கின்றன' : 'listings available'}</p>
        </div>

        {/* Listings Grid */}
        {filteredListings.length === 0 ? (
          <div className="empty-state">
            <FaLeaf className="empty-icon" />
            <h3>{language === 'ta' ? 'பட்டியல்கள் இல்லை' : 'No listings found'}</h3>
            <p>{language === 'ta' ? 'உங்கள் தேடலுக்கு பொருந்தும் பட்டியல்கள் இல்லை' : 'No listings match your search criteria'}</p>
          </div>
        ) : (
          <div className="listings-grid">
            {filteredListings.map((listing) => (
              <div key={listing._id} className="marketplace-card">
                {/* Status Badge */}
                <div className={`status-badge ${listing.status.toLowerCase()}`}>
                  {listing.status}
                </div>

                {/* Card Header */}
                <div className="card-header">
                  <h3>{listing.cropType}</h3>
                  <div className="view-count">
                    <FaEye />
                    <span>{listing.viewCount || 0}</span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="card-body">
                  <div className="info-row highlight">
                    <FaRupeeSign className="icon" />
                    <div className="price-info">
                      <span className="price">₹{listing.pricePerTon}</span>
                      <span className="unit">/Ton</span>
                    </div>
                  </div>

                  <div className="info-row">
                    <FaLeaf className="icon" />
                    <span>
                      <strong>{listing.quantity}</strong> Tons available
                    </span>
                  </div>

                  <div className="info-row">
                    <FaMapMarkerAlt className="icon" />
                    <span>
                      {listing.location?.village && `${listing.location.village}, `}
                      {listing.location?.district}
                      {listing.location?.pincode && ` - ${listing.location.pincode}`}
                    </span>
                  </div>

                  {listing.description && (
                    <p className="description">{listing.description}</p>
                  )}
                </div>

                {/* Card Footer - Contact */}
                <div className="card-footer">
                  <a 
                    href={`tel:${listing.contactNumber}`}
                    className="contact-btn"
                  >
                    <FaPhone />
                    {language === 'ta' ? 'விவசாயியை தொடர்பு கொள்ளுங்கள்' : 'Contact Farmer'}
                  </a>
                  <span className="contact-number">{listing.contactNumber}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MarketplaceFeed;
