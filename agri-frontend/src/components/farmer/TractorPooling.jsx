import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import Navbar from '../common/Navbar';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import axios from '../../api/axios';
import { 
  FaPlus, 
  FaTractor, 
  FaMapMarkerAlt, 
  FaCalendar,
  FaUsers,
  FaRupeeSign,
  FaTimes,
  FaCheckCircle
} from 'react-icons/fa';
import '../../styles/farmer/TractorPooling.css';

const TractorPooling = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [pools, setPools] = useState([]);
  const [myPools, setMyPools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    date: '',
    from: '',
    to: '',
    fromPincode: '',
    capacity: 4,
    estimatedCost: '',
    notes: ''
  });

  useEffect(() => {
    fetchPools();
    fetchMyPools();
  }, []);

  // Fetch nearby pools
  const fetchPools = async () => {
    try {
      const response = await axios.get('/pooling/nearby', {
        params: { pincode: user?.location?.pincode }
      });
      if (response.data.success) {
        setPools(response.data.data || []); // Backend returns data, not pools
      }
    } catch (error) {
      console.error('Fetch pools error:', error);
      toast.error('Failed to load tractor pools');
    } finally {
      setLoading(false);
    }
  };

  // Fetch user's pools
  const fetchMyPools = async () => {
    try {
      const response = await axios.get('/pooling/my-pools');
      if (response.data.success) {
        // Backend returns { created: [], joined: [] }
        const allMyPools = [
          ...(response.data.data.created || []),
          ...(response.data.data.joined || [])
        ];
        setMyPools(allMyPools);
      }
    } catch (error) {
      console.error('Fetch my pools error:', error);
    }
  };

  // Create new pool
  const handleCreatePool = async (e) => {
    e.preventDefault();
    
    // Build request body to match backend expectations
    const requestBody = {
      date: formData.date,
      route: {
        from: formData.from,
        to: formData.to,
        fromPincode: formData.fromPincode
      },
      capacity: Number(formData.capacity),
      estimatedCost: Number(formData.estimatedCost),
      notes: formData.notes || ''
    };

    try {
      const response = await axios.post('/pooling/create', requestBody);
      
      if (response.data.success) {
        toast.success('Tractor pool created successfully!');
        setShowCreateForm(false);
        setFormData({
          date: '',
          from: '',
          to: '',
          fromPincode: '',
          capacity: 4,
          estimatedCost: '',
          notes: ''
        });
        fetchPools();
        fetchMyPools();
      }
    } catch (error) {
      console.error('Create pool error:', error);
      toast.error(error.response?.data?.message || 'Failed to create pool');
    }
  };

  // Join a pool
  const handleJoinPool = async (poolId) => {
    try {
      const response = await axios.post(`/pooling/join/${poolId}`);
      
      if (response.data.success) {
        toast.success('Successfully joined the pool!');
        fetchPools();
        fetchMyPools();
      }
    } catch (error) {
      console.error('Join pool error:', error);
      toast.error(error.response?.data?.message || 'Failed to join pool');
    }
  };

  // Leave a pool
  const handleLeavePool = async (poolId) => {
    if (!window.confirm('Are you sure you want to leave this pool?')) return;

    try {
      await axios.delete(`/pooling/leave/${poolId}`);
      toast.success('Left the pool successfully');
      fetchPools();
      fetchMyPools();
    } catch (error) {
      console.error('Leave pool error:', error);
      toast.error('Failed to leave pool');
    }
  };

  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case 'Open': return '#4CAF50';
      case 'Full': return '#FF9800';
      case 'Completed': return '#2196F3';
      case 'Cancelled': return '#F44336';
      default: return '#666';
    }
  };

  // Check if user is in pool
  const isUserInPool = (pool) => {
    if (!pool || !user) return false;
    return pool.creatorId?._id === user.id || 
           pool.joinedFarmers?.some(f => f.farmerId?._id === user.id);
  };

  if (loading) {
    return (
      <div className="tractor-pooling-page">
        <Navbar />
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading tractor pools...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="tractor-pooling-page">
      <Navbar />
      
      <div className="pooling-container">
        {/* Header */}
        <div className="pooling-header">
          <div className="header-content">
            <h1>
              <FaTractor className="header-icon" />
              {language === 'ta' ? 'டிராக்டர் பகிர்வு' : 'Tractor Pooling'}
            </h1>
            <p>
              {language === 'ta' 
                ? 'மற்ற விவசாயிகளுடன் டிராக்டர் பயணச்செலவைப் பகிர்ந்து கொள்ளுங்கள்' 
                : 'Share tractor ride costs with other farmers'}
            </p>
          </div>
          <button 
            className="btn-create"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            <FaPlus />
            {language === 'ta' ? 'புதிய பூல்' : 'Create Pool'}
          </button>
        </div>

        {/* Create Pool Form */}
        {showCreateForm && (
          <form className="create-pool-form" onSubmit={handleCreatePool}>
            <h3>{language === 'ta' ? 'புதிய டிராக்டர் பூல் உருவாக்கு' : 'Create New Tractor Pool'}</h3>
            
            <div className="form-grid">
              <div className="form-group">
                <label>{language === 'ta' ? 'தேதி' : 'Date'}</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({...formData, date: e.target.value})}
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>

              <div className="form-group">
                <label>{language === 'ta' ? 'எங்கிருந்து' : 'From'}</label>
                <input
                  type="text"
                  placeholder="Starting location"
                  value={formData.from}
                  onChange={(e) => setFormData({...formData, from: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label>{language === 'ta' ? 'எங்கே' : 'To'}</label>
                <input
                  type="text"
                  placeholder="Destination (e.g., Thanjavur Mandi)"
                  value={formData.to}
                  onChange={(e) => setFormData({...formData, to: e.target.value})}
                  required
                />
              </div>

              <div className="form-group">
                <label>{language === 'ta' ? 'அஞ்சல் குறியீடு' : 'Pincode'}</label>
                <input
                  type="text"
                  placeholder="Starting pincode"
                  value={formData.fromPincode}
                  onChange={(e) => setFormData({...formData, fromPincode: e.target.value})}
                  maxLength="6"
                  pattern="[0-9]{6}"
                  required
                />
              </div>

              <div className="form-group">
                <label>{language === 'ta' ? 'அதிகபட்ச விவசாயிகள்' : 'Max Farmers'}</label>
                <input
                  type="number"
                  value={formData.capacity}
                  onChange={(e) => setFormData({...formData, capacity: e.target.value})}
                  min="2"
                  max="6"
                  required
                />
              </div>

              <div className="form-group">
                <label>{language === 'ta' ? 'மொத்த செலவு (₹)' : 'Total Cost (₹)'}</label>
                <input
                  type="number"
                  placeholder="Estimated trip cost"
                  value={formData.estimatedCost}
                  onChange={(e) => setFormData({...formData, estimatedCost: e.target.value})}
                  required
                />
              </div>

              <div className="form-group full-width">
                <label>{language === 'ta' ? 'குறிப்புகள்' : 'Notes (Optional)'}</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  rows="2"
                  maxLength="300"
                  placeholder="Any additional information..."
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-submit">
                {language === 'ta' ? 'உருவாக்கு' : 'Create Pool'}
              </button>
              <button 
                type="button" 
                className="btn-cancel"
                onClick={() => setShowCreateForm(false)}
              >
                {language === 'ta' ? 'ரத்து' : 'Cancel'}
              </button>
            </div>
          </form>
        )}

        {/* My Pools Section */}
        {myPools.length > 0 && (
          <div className="my-pools-section">
            <h2>{language === 'ta' ? 'என் பூல்கள்' : 'My Pools'}</h2>
            <div className="pools-grid">
              {myPools.map((pool) => (
                <PoolCard 
                  key={pool._id} 
                  pool={pool} 
                  language={language}
                  isUserInPool={true}
                  onLeave={handleLeavePool}
                  getStatusColor={getStatusColor}
                />
              ))}
            </div>
          </div>
        )}

        {/* Available Pools */}
        <div className="available-pools-section">
          <h2>{language === 'ta' ? 'கிடைக்கும் பூல்கள்' : 'Available Pools'}</h2>
          
          {pools.length === 0 ? (
            <div className="empty-state">
              <FaTractor className="empty-icon" />
              <p>{language === 'ta' ? 'தற்போது பூல்கள் இல்லை' : 'No pools available right now'}</p>
              <button 
                className="btn-primary"
                onClick={() => setShowCreateForm(true)}
              >
                {language === 'ta' ? 'முதல் பூலை உருவாக்கு' : 'Create First Pool'}
              </button>
            </div>
          ) : (
            <div className="pools-grid">
              {pools.map((pool) => (
                <PoolCard 
                  key={pool._id} 
                  pool={pool} 
                  language={language}
                  isUserInPool={isUserInPool(pool)}
                  onJoin={handleJoinPool}
                  onLeave={handleLeavePool}
                  getStatusColor={getStatusColor}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Pool Card Component
const PoolCard = ({ pool, language, isUserInPool, onJoin, onLeave, getStatusColor }) => {
  const totalParticipants = (pool.joinedFarmers?.length || 0) + 1; // +1 for creator
  const spotsLeft = pool.capacity - totalParticipants;

  return (
    <div className="pool-card">
      <div 
        className="status-badge"
        style={{ background: getStatusColor(pool.status) }}
      >
        {pool.status}
      </div>

      <div className="pool-header">
        <h3>
          <FaMapMarkerAlt />
          {pool.route?.from} → {pool.route?.to}
        </h3>
      </div>

      <div className="pool-details">
        <div className="detail-row">
          <FaCalendar className="icon" />
          <span>{new Date(pool.date).toLocaleDateString()}</span>
        </div>

        <div className="detail-row">
          <FaUsers className="icon" />
          <span>
            {totalParticipants}/{pool.capacity} {language === 'ta' ? 'விவசாயிகள்' : 'farmers'}
          </span>
        </div>

        <div className="detail-row cost-row">
          <FaRupeeSign className="icon" />
          <div className="cost-breakdown">
            <span className="cost-per-person">₹{pool.costPerFarmer}/person</span>
            <span className="total-cost">Total: ₹{pool.estimatedCost}</span>
          </div>
        </div>

        {pool.notes && (
          <p className="pool-notes">📝 {pool.notes}</p>
        )}
      </div>

      <div className="pool-footer">
        {pool.status === 'Open' && !isUserInPool && spotsLeft > 0 && (
          <button 
            className="btn-join"
            onClick={() => onJoin(pool._id)}
          >
            <FaCheckCircle />
            {language === 'ta' ? 'சேர்' : 'Join Pool'}
          </button>
        )}

        {isUserInPool && pool.status !== 'Completed' && (
          <button 
            className="btn-leave"
            onClick={() => onLeave(pool._id)}
          >
            <FaTimes />
            {language === 'ta' ? 'வெளியேறு' : 'Leave Pool'}
          </button>
        )}

        {pool.status === 'Full' && (
          <div className="full-badge">
            {language === 'ta' ? 'முழுமையானது' : 'Pool Full'}
          </div>
        )}

        {spotsLeft > 0 && spotsLeft <= 2 && pool.status === 'Open' && (
          <span className="spots-warning">
            ⚠️ Only {spotsLeft} {language === 'ta' ? 'இடங்கள் உள்ளன' : 'spots left'}
          </span>
        )}
      </div>
    </div>
  );
};

export default TractorPooling;
