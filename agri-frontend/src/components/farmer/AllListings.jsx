import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import axios from '../../api/axios';
import Navbar from '../common/Navbar';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { FaMapMarkerAlt, FaPhone, FaLeaf, FaRupeeSign, FaEye, FaStore, FaList } from 'react-icons/fa';
import '../../styles/buyer/MarketplaceFeed.css';

const AllListings = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchListings();
  }, []);

  const fetchListings = async () => {
    try {
      const response = await axios.get('/marketplace/feed');
      if (response.data.success) {
        setListings(response.data.data || []);
      }
    } catch (error) {
      toast.error('Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="marketplace-page">
        <Navbar />
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading all listings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="marketplace-page">
      <Navbar />
      <div className="marketplace-container">
        {/* Header with My Listings Link */}
        <div className="marketplace-header">
          <h1>
            <FaStore className="header-icon" />
            All Marketplace Listings
          </h1>
          <div className="header-actions">
            <button
              className="my-listings-btn"
              onClick={() => navigate('/farmer/listings')}
            >
              <FaList /> My Listings
            </button>
          </div>
        </div>

        {/* Listings Grid */}
        <div className="listings-grid">
          {listings.map((listing) => (
            <div key={listing._id} className="listing-card">
              <div className="card-header">
                <h3>{listing.cropType}</h3>
                <span className="status-badge available">
                  {listing.status || 'Available'}
                </span>
              </div>
              
              <div className="card-body">
                <div className="price-section">
                  <FaRupeeSign className="icon" />
                  <span className="price">{listing.pricePerTon}</span>
                  <span className="per-ton">/ton</span>
                </div>
                
                <div className="quantity-section">
                  <span className="quantity">{listing.quantity}</span>
                  <span className="unit">tons available</span>
                </div>
                
                <p className="description">{listing.description}</p>
                
                <div className="location-section">
                  <FaMapMarkerAlt className="icon" />
                  <span>
                    {listing.location?.district}, {listing.location?.state}
                  </span>
                </div>
                
                <div className="contact-section">
                  <FaPhone className="icon" />
                  <span>{listing.contactNumber}</span>
                </div>
                
                {listing.qualityGrade && (
                  <div className="quality-section">
                    <span className="quality-badge">Grade: {listing.qualityGrade}</span>
                  </div>
                )}
              </div>
              
              <div className="card-footer">
                <div className="view-count">
                  <FaEye className="icon" />
                  <span>{listing.viewCount || 0} views</span>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {listings.length === 0 && (
          <div className="no-listings">
            <FaStore className="empty-icon" />
            <h3>No listings available</h3>
            <p>Check back later for new marketplace listings</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllListings;
