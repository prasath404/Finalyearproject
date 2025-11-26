// src/components/farmer/MyListings.jsx
import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import Navbar from '../common/Navbar';
import axios from '../../api/axios';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import '../../styles/farmer/MyListings.css';

const MyListings = () => {
  const [listings, setListings] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    cropType: 'Paddy Straw',
    quantity: '',
    pricePerTon: '',
    description: ''
  });

  useEffect(() => {
    fetchListings();
  }, []);

  const fetchListings = async () => {
    try {
      const response = await axios.get('/marketplace/my/listings');
      if (response.data.success) {
        setListings(response.data.listings || response.data.data || []);
      }
    } catch (error) {
      console.error('Fetch listings error:', error);
      toast.error('Failed to fetch listings');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('/marketplace/create', formData);
      if (response.data.success) {
        toast.success('Listing created successfully!');
        setShowForm(false);
        fetchListings();
        // Reset form
        setFormData({
          cropType: 'Paddy Straw',
          quantity: '',
          pricePerTon: '',
          description: ''
        });
      }
    } catch (error) {
      console.error('Create listing error:', error);
      toast.error(error.response?.data?.message || 'Failed to create listing');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this listing?')) {
      try {
        await axios.delete(`/marketplace/${id}`);
        toast.success('Listing deleted');
        fetchListings();
      } catch (error) {
        console.error('Delete listing error:', error);
        toast.error('Failed to delete listing');
      }
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await axios.put(`/marketplace/status/${id}`, { status: newStatus });
      toast.success('Status updated');
      fetchListings();
    } catch (error) {
      console.error('Status update error:', error);
      toast.error('Failed to update status');
    }
  };

  return (
    <div className="my-listings-page">
      <Navbar />
      <div className="listings-container">
        <div className="listings-header">
          <h1>My Listings</h1>
          <button 
            className="btn-create"
            onClick={() => setShowForm(!showForm)}
          >
            <FaPlus /> Create Listing
          </button>
        </div>

        {/* Create Form */}
        {showForm && (
          <form className="listing-form" onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Crop Type</label>
                <select
                  value={formData.cropType}
                  onChange={(e) => setFormData({...formData, cropType: e.target.value})}
                >
                  <option value="Paddy Straw">Paddy Straw</option>
                  <option value="Husk">Husk</option>
                  <option value="Sugarcane Bagasse">Sugarcane Bagasse</option>
                  <option value="Cotton Stalks">Cotton Stalks</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label>Quantity (tons)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.quantity}
                  onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label>Price per Ton (₹)</label>
                <input
                  type="number"
                  value={formData.pricePerTon}
                  onChange={(e) => setFormData({...formData, pricePerTon: e.target.value})}
                  required
                />
              </div>

              <div className="form-group full-width">
                <label>Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  rows="3"
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-submit">Create Listing</button>
              <button 
                type="button" 
                className="btn-cancel"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Listings Grid */}
        <div className="listings-grid">
          {listings.map((listing) => (
            <div key={listing._id} className="listing-card">
              <div className="listing-header">
                <h3>{listing.cropType}</h3>
                <span className={`status-badge ${listing.status.toLowerCase()}`}>
                  {listing.status}
                </span>
              </div>
              
              <div className="listing-details">
                <div className="detail-item">
                  <span className="label">Quantity:</span>
                  <span className="value">{listing.quantity} tons</span>
                </div>
                <div className="detail-item">
                  <span className="label">Price:</span>
                  <span className="value">₹{listing.pricePerTon}/ton</span>
                </div>
                <div className="detail-item">
                  <span className="label">Views:</span>
                  <span className="value">{listing.viewCount || 0}</span>
                </div>
              </div>

              {listing.description && (
                <p className="listing-description">{listing.description}</p>
              )}

              <div className="listing-actions">
                <select
                  value={listing.status}
                  onChange={(e) => handleStatusChange(listing._id, e.target.value)}
                  className="status-select"
                >
                  <option value="Available">Available</option>
                  <option value="Reserved">Reserved</option>
                  <option value="Sold">Sold</option>
                </select>
                <button
                  className="btn-delete"
                  onClick={() => handleDelete(listing._id)}
                >
                  <FaTrash />
                </button>
              </div>
            </div>
          ))}

          {listings.length === 0 && !showForm && (
            <div className="empty-state">
              <p>No listings yet. Create your first listing!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyListings;
