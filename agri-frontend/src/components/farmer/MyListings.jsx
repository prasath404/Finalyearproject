// src/components/farmer/MyListings.jsx
import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import Navbar from '../common/Navbar';
import axios from '../../api/axios';
import { FaPlus, FaEdit, FaTrash, FaCamera, FaImage, FaUpload, FaMicrophone } from 'react-icons/fa';
import '../../styles/farmer/MyListings.css';

const MyListings = () => {
  const [listings, setListings] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    cropType: 'Paddy Straw',
    quantity: '',
    pricePerTon: '',
    description: '',
    qualityGrade: 'Standard',
    moistureLevel: 'Unknown',
    collectionMethod: 'Manual',
    isOrganic: false
  });
  const [previewImages, setPreviewImages] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = React.useRef(null);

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

  // Image handling functions
  const handleImageUpload = (files) => {
    const newImages = [];
    Array.from(files).forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          newImages.push({
            url: e.target.result,
            file: file,
            name: file.name
          });
          if (newImages.length === files.length) {
            setPreviewImages(prev => [...prev, ...newImages].slice(0, 5));
          }
        };
        reader.readAsDataURL(file);
      }
    });
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleImageUpload(e.dataTransfer.files);
  };

  const removeImage = (index) => {
    setPreviewImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate images
    if (previewImages.length === 0) {
      toast.error('Please upload at least one image');
      return;
    }
    
    try {
      const formDataToSend = new FormData();
      
      // Add form fields
      Object.keys(formData).forEach(key => {
        formDataToSend.append(key, formData[key]);
      });
      
      // Add images
      previewImages.forEach((image, index) => {
        formDataToSend.append('images', image.file);
      });
      
      const response = await axios.post('/marketplace/create', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (response.data.success) {
        toast.success('Listing created successfully!');
        setShowForm(false);
        setPreviewImages([]);
        fetchListings();
        // Reset form
        setFormData({
          cropType: 'Paddy Straw',
          quantity: '',
          pricePerTon: '',
          description: '',
          qualityGrade: 'Standard',
          moistureLevel: 'Unknown',
          collectionMethod: 'Manual',
          isOrganic: false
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

              {/* Image Upload Section */}
              <div className="form-group full-width">
                <label>Product Images</label>
                <div 
                  className={`drag-drop-area ${isDragging ? 'dragging' : ''}`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FaUpload className="upload-icon" />
                  <p>Drag & drop images here or click to browse</p>
                  <span className="upload-hint">Upload up to 5 images (max 5MB each)</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleImageUpload(e.target.files)}
                  />
                </div>
              </div>

              {/* Image Preview */}
              {previewImages.length > 0 && (
                <div className="form-group full-width">
                  <label>Image Preview</label>
                  <div className="image-preview-container">
                    {previewImages.map((image, index) => (
                      <div key={index} className="image-preview">
                        <img src={image.url} alt={image.name} />
                        <button 
                          type="button"
                          className="remove-image"
                          onClick={() => removeImage(index)}
                        >
                          <FaTrash />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Enhanced Fields */}
              <div className="form-group">
                <label>Quality Grade</label>
                <select
                  value={formData.qualityGrade}
                  onChange={(e) => setFormData({...formData, qualityGrade: e.target.value})}
                >
                  <option value="Premium">Premium</option>
                  <option value="Standard">Standard</option>
                  <option value="Basic">Basic</option>
                </select>
              </div>

              <div className="form-group">
                <label>Moisture Level</label>
                <select
                  value={formData.moistureLevel}
                  onChange={(e) => setFormData({...formData, moistureLevel: e.target.value})}
                >
                  <option value="Low (<10%)">Low (&lt;10%)</option>
                  <option value="Medium (10-15%)">Medium (10-15%)</option>
                  <option value="High (>15%)">High (&gt;15%)</option>
                  <option value="Unknown">Unknown</option>
                </select>
              </div>

              <div className="form-group">
                <label>Collection Method</label>
                <select
                  value={formData.collectionMethod}
                  onChange={(e) => setFormData({...formData, collectionMethod: e.target.value})}
                >
                  <option value="Manual">Manual</option>
                  <option value="Mechanical">Mechanical</option>
                  <option value="Baled">Baled</option>
                  <option value="Chopped">Chopped</option>
                </select>
              </div>

              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formData.isOrganic}
                    onChange={(e) => setFormData({...formData, isOrganic: e.target.checked})}
                  />
                  <span className="checkmark"></span>
                  Organic Product
                </label>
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
