import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import Navbar from '../common/Navbar';
import RouteMap from '../common/RouteMap';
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
  FaCheckCircle,
  FaCloudSun,
  FaCloudRain,
  FaRoute,
  FaChartLine,
  FaSync,
  FaInfoCircle,
  FaSearch,
  FaFilter
} from 'react-icons/fa';
import '../../styles/farmer/TractorPooling.css';

const TractorPooling = () => {
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const [pools, setPools] = useState([]);
  const [myPools, setMyPools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [searchDestination, setSearchDestination] = useState(''); // Search by destination pincode
  const [isSearching, setIsSearching] = useState(false);
  const [formData, setFormData] = useState({
    date: '',
    from: '',
    to: '',
    fromPincode: user?.location?.pincode || '',
    toPincode: '',
    capacity: 4,
    totalSpace: '',
    creatorSpaceRequired: '',
    estimatedCost: '',
    notes: ''
  });
  const [joinFormData, setJoinFormData] = useState({
    spaceRequired: '',
    fromPincode: '',
    toPincode: ''
  });

  useEffect(() => {
    fetchPools();
    fetchMyPools();
  }, []);

  const fetchPools = async (destinationPincode = null) => {
    try {
      setLoading(true);
      const params = { 
        pincode: user?.location?.pincode
      };
      
      // Add destination pincode if provided (from search or form)
      if (destinationPincode || searchDestination) {
        params.destinationPincode = destinationPincode || searchDestination;
      }
      
      const response = await axios.get('/pooling/nearby-optimized', { params });
      if (response.data.success) {
        setPools(response.data.data || []);
        if (params.destinationPincode) {
          setIsSearching(true);
        }
      }
    } catch (error) {
      console.error('Fetch pools error:', error);
      // Fallback to regular endpoint
      try {
        const fallback = await axios.get('/pooling/nearby', {
          params: { pincode: user?.location?.pincode }
        });
        if (fallback.data.success) {
          setPools(fallback.data.data || []);
        }
      } catch (e) {
        toast.error(language === 'ta' ? 'பூல்களை ஏற்ற முடியவில்லை' : 'Failed to load pools');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    if (searchDestination.trim().length === 6) {
      fetchPools(searchDestination);
    } else if (searchDestination.trim().length > 0) {
      toast.error(language === 'ta' ? 'சரியான 6 இலக்க அஞ்சல் குறியீட்டை உள்ளிடவும்' : 'Please enter a valid 6-digit pincode');
    } else {
      // Clear search - show all pools
      setSearchDestination('');
      setIsSearching(false);
      fetchPools();
    }
  };

  const handleClearSearch = () => {
    setSearchDestination('');
    setIsSearching(false);
    fetchPools();
  };

  const fetchMyPools = async () => {
    try {
      const response = await axios.get('/pooling/my-pools');
      if (response.data.success) {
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

  const handleCreatePool = async (e) => {
    e.preventDefault();
    
    // Validate space requirements
    if (!formData.totalSpace || parseFloat(formData.totalSpace) <= 0) {
      toast.error(language === 'ta' ? 'மொத்த இடம் தேவை' : 'Total space is required');
      return;
    }
    
    if (!formData.creatorSpaceRequired || parseFloat(formData.creatorSpaceRequired) <= 0) {
      toast.error(language === 'ta' ? 'உங்கள் இடத் தேவை தேவை' : 'Your space requirement is required');
      return;
    }
    
    if (parseFloat(formData.creatorSpaceRequired) > parseFloat(formData.totalSpace)) {
      toast.error(language === 'ta' ? 'உங்கள் இடத் தேவை மொத்த இடத்தை விட அதிகமாக இருக்கக்கூடாது' : 'Your space requirement cannot exceed total space');
      return;
    }
    
    const requestBody = {
      date: formData.date,
      route: {
        from: formData.from,
        to: formData.to,
        fromPincode: formData.fromPincode,
        toPincode: formData.toPincode
      },
      capacity: Number(formData.capacity),
      totalSpace: parseFloat(formData.totalSpace),
      creatorSpaceRequired: parseFloat(formData.creatorSpaceRequired),
      estimatedCost: Number(formData.estimatedCost),
      notes: formData.notes || ''
    };

    try {
      const response = await axios.post('/pooling/create-optimized', requestBody);
      
      if (response.data.success) {
        toast.success(language === 'ta' ? 'பூல் வெற்றிகரமாக உருவாக்கப்பட்டது!' : 'Pool created successfully!');
        setShowCreateForm(false);
        setFormData({
          date: '',
          from: '',
          to: '',
          fromPincode: user?.location?.pincode || '',
          toPincode: '',
          capacity: 4,
          totalSpace: '',
          creatorSpaceRequired: '',
          estimatedCost: '',
          notes: ''
        });
        fetchPools();
        fetchMyPools();
      }
    } catch (error) {
      console.error('Create pool error:', error);
      toast.error(error.response?.data?.message || (language === 'ta' ? 'பூல் உருவாக்க முடியவில்லை' : 'Failed to create pool'));
    }
  };

  const [showJoinForm, setShowJoinForm] = useState(false);
  const [selectedPoolId, setSelectedPoolId] = useState(null);

  const handleJoinPool = async (poolId) => {
    setSelectedPoolId(poolId);
    setShowJoinForm(true);
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    
    if (!joinFormData.spaceRequired || parseFloat(joinFormData.spaceRequired) <= 0) {
      toast.error(language === 'ta' ? 'இடத் தேவை தேவை' : 'Space requirement is required');
      return;
    }

    try {
      const response = await axios.post(`/pooling/join-optimized/${selectedPoolId}`, {
        spaceRequired: parseFloat(joinFormData.spaceRequired),
        fromPincode: joinFormData.fromPincode || null,
        toPincode: joinFormData.toPincode || null
      });
      
      if (response.data.success) {
        toast.success(language === 'ta' ? 'பூலில் வெற்றிகரமாக சேர்க்கப்பட்டீர்கள்!' : 'Successfully joined the pool!');
        setShowJoinForm(false);
        setJoinFormData({ spaceRequired: '', fromPincode: '', toPincode: '' });
        setSelectedPoolId(null);
        fetchPools();
        fetchMyPools();
      }
    } catch (error) {
      console.error('Join pool error:', error);
      toast.error(error.response?.data?.message || (language === 'ta' ? 'பூலில் சேர்க்க முடியவில்லை' : 'Failed to join pool'));
    }
  };

  const handleLeavePool = async (poolId) => {
    if (!window.confirm(language === 'ta' ? 'இந்த பூலிலிருந்து வெளியேற விரும்புகிறீர்களா?' : 'Are you sure you want to leave this pool?')) return;

    try {
      await axios.delete(`/pooling/leave/${poolId}`);
      toast.success(language === 'ta' ? 'பூலிலிருந்து வெளியேறியுள்ளீர்கள்' : 'Left the pool successfully');
      fetchPools();
      fetchMyPools();
    } catch (error) {
      console.error('Leave pool error:', error);
      toast.error(language === 'ta' ? 'வெளியேற முடியவில்லை' : 'Failed to leave pool');
    }
  };

  const handleOptimizePool = async (poolId) => {
    try {
      const response = await axios.post(`/pooling/optimize/${poolId}`);
      if (response.data.success) {
        toast.success(language === 'ta' ? 'பாதை மேம்படுத்தப்பட்டது!' : 'Route optimized!');
        fetchPools();
        fetchMyPools();
      }
    } catch (error) {
      console.error('Optimize error:', error);
      toast.error(language === 'ta' ? 'மேம்படுத்த முடியவில்லை' : 'Failed to optimize');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Open': return '#4CAF50';
      case 'Full': return '#FF9800';
      case 'Completed': return '#2196F3';
      case 'Cancelled': return '#F44336';
      case 'Optimizing': return '#9C27B0';
      default: return '#666';
    }
  };

  const isUserInPool = (pool) => {
    if (!pool || !user) return false;
    return pool.creatorId?._id === user.id || 
           pool.joinedFarmers?.some(f => f.farmerId?._id === user.id || f.farmerId === user.id);
  };

  if (loading) {
    return (
      <div className="tractor-pooling-page">
        <Navbar />
        <div className="loading-container">
          <div className="spinner"></div>
          <p>{language === 'ta' ? 'ஏற்றுகிறது..."' : 'Loading...'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="tractor-pooling-page">
      <Navbar />
      
      <div className="pooling-container-modern">
        {/* Modern Header */}
        <div className="pooling-header-modern">
          <div className="header-content-modern">
            <h1>
              <FaTractor className="header-icon" />
              {language === 'ta' ? 'டிராக்டர் பகிர்வு' : 'Tractor Pooling'}
            </h1>
            <p className="subtitle">
              {language === 'ta' 
                ? 'மேம்படுத்தப்பட்ட பாதை மேம்படுத்தல் மற்றும் வானிலை சரிபார்ப்புடன் செலவைப் பகிர்ந்து கொள்ளுங்கள்' 
                : 'Share costs with optimized route planning and weather checks'}
            </p>
          </div>
          <button 
            className="btn-create-modern"
            onClick={() => setShowCreateForm(!showCreateForm)}
          >
            <FaPlus />
            <span>{language === 'ta' ? 'புதிய பூல்' : 'Create Pool'}</span>
          </button>
        </div>

        {/* Create Pool Form */}
        {showCreateForm && (
          <div className="create-pool-modal">
            <div className="modal-content-pool">
              <div className="modal-header-pool">
                <h2>{language === 'ta' ? 'புதிய பூல் உருவாக்கு' : 'Create New Pool'}</h2>
                <button className="close-btn" onClick={() => setShowCreateForm(false)}>
                  <FaTimes />
                </button>
              </div>
              
              <form className="create-pool-form-modern" onSubmit={handleCreatePool}>
                <div className="form-grid-modern">
                  <div className="form-group-modern">
                    <label><FaCalendar /> {language === 'ta' ? 'தேதி' : 'Date'}</label>
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({...formData, date: e.target.value})}
                      min={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>

                  <div className="form-group-modern">
                    <label><FaMapMarkerAlt /> {language === 'ta' ? 'எங்கிருந்து' : 'From'}</label>
                    <input
                      type="text"
                      placeholder={language === 'ta' ? 'தொடக்க இடம்' : 'Starting location'}
                      value={formData.from}
                      onChange={(e) => setFormData({...formData, from: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group-modern">
                    <label><FaMapMarkerAlt /> {language === 'ta' ? 'எங்கே' : 'To'}</label>
                    <input
                      type="text"
                      placeholder={language === 'ta' ? 'இலக்கு (எ.கா., தஞ்சாவூர் மண்டி)' : 'Destination (e.g., Thanjavur Mandi)'}
                      value={formData.to}
                      onChange={(e) => setFormData({...formData, to: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group-modern">
                    <label>{language === 'ta' ? 'தொடக்க அஞ்சல் குறியீடு' : 'From Pincode'}</label>
                    <input
                      type="text"
                      placeholder="6-digit pincode"
                      value={formData.fromPincode}
                      onChange={(e) => setFormData({...formData, fromPincode: e.target.value})}
                      maxLength="6"
                      pattern="[0-9]{6}"
                      required
                    />
                  </div>

                  <div className="form-group-modern">
                    <label>{language === 'ta' ? 'இலக்கு அஞ்சல் குறியீடு' : 'To Pincode'}</label>
                    <input
                      type="text"
                      placeholder="6-digit pincode"
                      value={formData.toPincode}
                      onChange={(e) => setFormData({...formData, toPincode: e.target.value})}
                      maxLength="6"
                      pattern="[0-9]{6}"
                    />
                  </div>

                  <div className="form-group-modern">
                    <label><FaUsers /> {language === 'ta' ? 'அதிகபட்ச விவசாயிகள்' : 'Max Farmers'}</label>
                    <input
                      type="number"
                      value={formData.capacity}
                      onChange={(e) => setFormData({...formData, capacity: e.target.value})}
                      min="2"
                      max="6"
                      required
                    />
                  </div>

                  <div className="form-group-modern">
                    <label>{language === 'ta' ? 'மொத்த இடம் (டன்கள்)' : 'Total Space (Tons)'}</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      placeholder={language === 'ta' ? 'மொத்த கிடைக்கும் இடம்' : 'Total available space'}
                      value={formData.totalSpace}
                      onChange={(e) => setFormData({...formData, totalSpace: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group-modern">
                    <label>{language === 'ta' ? 'உங்கள் இடத் தேவை (டன்கள்)' : 'Your Space Required (Tons)'}</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      placeholder={language === 'ta' ? 'உங்களுக்கு தேவையான இடம்' : 'Space you need'}
                      value={formData.creatorSpaceRequired}
                      onChange={(e) => setFormData({...formData, creatorSpaceRequired: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group-modern">
                    <label><FaRupeeSign /> {language === 'ta' ? 'மொத்த செலவு (₹)' : 'Total Cost (₹)'}</label>
                    <input
                      type="number"
                      placeholder={language === 'ta' ? 'மதிப்பிடப்பட்ட பயண செலவு' : 'Estimated trip cost'}
                      value={formData.estimatedCost}
                      onChange={(e) => setFormData({...formData, estimatedCost: e.target.value})}
                      required
                    />
                  </div>

                  <div className="form-group-modern full-width">
                    <label>{language === 'ta' ? 'குறிப்புகள் (விருப்பமானது)' : 'Notes (Optional)'}</label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({...formData, notes: e.target.value})}
                      rows="2"
                      maxLength="300"
                      placeholder={language === 'ta' ? 'கூடுதல் தகவல்...' : 'Additional information...'}
                    />
                  </div>
                </div>

                <div className="form-actions-modern">
                  <button type="submit" className="btn-submit-modern">
                    <FaCheckCircle />
                    <span>{language === 'ta' ? 'உருவாக்கு' : 'Create Pool'}</span>
                  </button>
                  <button 
                    type="button" 
                    className="btn-cancel-modern"
                    onClick={() => setShowCreateForm(false)}
                  >
                    <span>{language === 'ta' ? 'ரத்து' : 'Cancel'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* My Pools Section */}
        {myPools.length > 0 && (
          <div className="my-pools-section-modern">
            <h2>{language === 'ta' ? 'என் பூல்கள்' : 'My Pools'}</h2>
            <div className="pools-grid-modern">
              {myPools.map((pool) => (
                <PoolCard 
                  key={pool._id} 
                  pool={pool} 
                  language={language}
                  isUserInPool={true}
                  onLeave={handleLeavePool}
                  onOptimize={handleOptimizePool}
                  getStatusColor={getStatusColor}
                  user={user}
                />
              ))}
            </div>
          </div>
        )}

        {/* Search Section */}
        <div className="search-section-modern" style={{
          background: '#f9fafb',
          padding: '20px',
          borderRadius: '12px',
          marginBottom: '30px',
          border: '1px solid #e5e7eb'
        }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ flex: '1', minWidth: '250px' }}>
              <label style={{ 
                display: 'block', 
                marginBottom: '8px', 
                fontWeight: '600',
                color: '#374151',
                fontSize: '14px'
              }}>
                <FaSearch style={{ marginRight: '6px' }} />
                {language === 'ta' ? 'இலக்கு அஞ்சல் குறியீட்டால் தேடு' : 'Search by Destination Pincode'}
              </label>
              <input
                type="text"
                placeholder={language === 'ta' ? 'எ.கா., 560001 (பெங்களூர்)' : 'e.g., 560001 (Bangalore)'}
                value={searchDestination}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setSearchDestination(value);
                }}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && searchDestination.length === 6) {
                    handleSearch();
                  }
                }}
                maxLength="6"
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  border: '2px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '16px',
                  transition: 'all 0.2s'
                }}
              />
              <p style={{ 
                marginTop: '6px', 
                fontSize: '12px', 
                color: '#6b7280',
                marginBottom: '0'
              }}>
                {language === 'ta' 
                  ? 'வெவ்வேறு தொடக்க இடங்களிலிருந்து அதே இலக்குக்குச் செல்லும் பூல்களைக் கண்டறியவும்' 
                  : 'Find pools from different origins going to the same destination'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={handleSearch}
                disabled={searchDestination.length !== 6 && searchDestination.length > 0}
                style={{
                  padding: '12px 24px',
                  background: searchDestination.length === 6 ? '#3b82f6' : '#9ca3af',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: searchDestination.length === 6 ? 'pointer' : 'not-allowed',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  transition: 'all 0.2s'
                }}
              >
                <FaSearch />
                {language === 'ta' ? 'தேடு' : 'Search'}
              </button>
              {isSearching && (
                <button
                  onClick={handleClearSearch}
                  style={{
                    padding: '12px 24px',
                    background: '#ef4444',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <FaTimes />
                  {language === 'ta' ? 'அழி' : 'Clear'}
                </button>
              )}
            </div>
          </div>
          {isSearching && (
            <div style={{
              marginTop: '12px',
              padding: '12px',
              background: '#dbeafe',
              borderRadius: '8px',
              color: '#1e40af',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <FaFilter />
              <span>
                {language === 'ta' 
                  ? `இலக்கு அஞ்சல் குறியீடு ${searchDestination}க்கான பூல்களைக் காட்டுகிறது` 
                  : `Showing pools for destination pincode ${searchDestination}`}
              </span>
            </div>
          )}
        </div>

        {/* Available Pools */}
        <div className="available-pools-section-modern">
          <h2>
            {language === 'ta' ? 'கிடைக்கும் பூல்கள்' : 'Available Pools'}
            {loading && <span style={{ fontSize: '14px', fontWeight: 'normal', color: '#6b7280', marginLeft: '10px' }}>
              ({language === 'ta' ? 'ஏற்றுகிறது...' : 'Loading...'})
            </span>}
          </h2>
          
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <div style={{ fontSize: '18px', color: '#6b7280' }}>
                {language === 'ta' ? 'பூல்களை ஏற்றுகிறது...' : 'Loading pools...'}
              </div>
            </div>
          ) : pools.length === 0 ? (
            <div className="empty-state-modern">
              <FaTractor className="empty-icon" />
              <p>{language === 'ta' ? 'தற்போது பூல்கள் இல்லை' : 'No pools available right now'}</p>
              <button 
                className="btn-primary-modern"
                onClick={() => setShowCreateForm(true)}
              >
                {language === 'ta' ? 'முதல் பூலை உருவாக்கு' : 'Create First Pool'}
              </button>
            </div>
          ) : (
            <div className="pools-grid-modern">
              {pools.map((pool) => (
                <PoolCard 
                  key={pool._id} 
                  pool={pool} 
                  language={language}
                  isUserInPool={isUserInPool(pool)}
                  onJoin={handleJoinPool}
                  onLeave={handleLeavePool}
                  onOptimize={handleOptimizePool}
                  getStatusColor={getStatusColor}
                  user={user}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Join Pool Form Modal */}
      {showJoinForm && (
        <div className="modal-overlay" onClick={() => {
          setShowJoinForm(false);
          setJoinFormData({ spaceRequired: '', fromPincode: '', toPincode: '' });
          setSelectedPoolId(null);
        }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{language === 'ta' ? 'பூலில் சேர்' : 'Join Pool'}</h2>
              <button 
                className="close-btn"
                onClick={() => {
                  setShowJoinForm(false);
                  setJoinFormData({ spaceRequired: '', fromPincode: '', toPincode: '' });
                  setSelectedPoolId(null);
                }}
              >
                <FaTimes />
              </button>
            </div>
            <form onSubmit={handleJoinSubmit} className="join-pool-form">
              <div className="form-group-modern">
                <label>{language === 'ta' ? 'இடத் தேவை (டன்கள்) *' : 'Space Required (Tons) *'}</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  placeholder={language === 'ta' ? 'உங்களுக்கு தேவையான இடம்' : 'Space you need'}
                  value={joinFormData.spaceRequired}
                  onChange={(e) => setJoinFormData({...joinFormData, spaceRequired: e.target.value})}
                  required
                />
              </div>

              <div className="form-group-modern">
                <label>{language === 'ta' ? 'தொடக்க அஞ்சல் குறியீடு (விருப்பமானது)' : 'From Pincode (Optional)'}</label>
                <input
                  type="text"
                  placeholder={language === 'ta' ? 'வேறு தொடக்க இடம்' : 'Different pickup location'}
                  value={joinFormData.fromPincode}
                  onChange={(e) => setJoinFormData({...joinFormData, fromPincode: e.target.value})}
                  maxLength="6"
                  pattern="[0-9]{6}"
                />
                <small>{language === 'ta' ? 'விட்டுவிட்டால் உங்கள் தற்போதைய இடம் பயன்படுத்தப்படும்' : 'Leave empty to use your current location'}</small>
              </div>

              <div className="form-group-modern">
                <label>{language === 'ta' ? 'இலக்கு அஞ்சல் குறியீடு (விருப்பமானது)' : 'To Pincode (Optional)'}</label>
                <input
                  type="text"
                  placeholder={language === 'ta' ? 'வேறு இலக்கு' : 'Different destination'}
                  value={joinFormData.toPincode}
                  onChange={(e) => setJoinFormData({...joinFormData, toPincode: e.target.value})}
                  maxLength="6"
                  pattern="[0-9]{6}"
                />
                <small>{language === 'ta' ? 'விட்டுவிட்டால் பூல் இலக்கு பயன்படுத்தப்படும்' : 'Leave empty to use pool destination'}</small>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary-modern" onClick={() => {
                  setShowJoinForm(false);
                  setJoinFormData({ spaceRequired: '', fromPincode: '', toPincode: '' });
                  setSelectedPoolId(null);
                }}>
                  {language === 'ta' ? 'ரத்துசெய்' : 'Cancel'}
                </button>
                <button type="submit" className="btn-primary-modern">
                  {language === 'ta' ? 'சேர்' : 'Join'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// Modern Pool Card Component
const PoolCard = ({ pool, language, isUserInPool, onJoin, onLeave, onOptimize, getStatusColor, user }) => {
  const totalParticipants = (pool.joinedFarmers?.length || 0) + 1;
  const spotsLeft = pool.capacity - totalParticipants;
  const weather = pool.weather || {};
  const optimizedRoute = pool.route?.optimizedRoute;
  const costBreakdown = pool.costBreakdown;
  
  // Calculate space usage
  const creatorSpace = pool.creatorSpaceRequired || 0;
  const joinedSpace = pool.joinedFarmers?.reduce((sum, farmer) => sum + (farmer.spaceRequired || 0), 0) || 0;
  const totalSpaceUsed = creatorSpace + joinedSpace;
  const totalSpace = pool.totalSpace || 0;
  const availableSpace = Math.max(0, totalSpace - totalSpaceUsed);

  return (
    <div className="pool-card-modern">
      <div 
        className="status-badge-modern"
        style={{ background: getStatusColor(pool.status) }}
      >
        {pool.status}
      </div>

      <div className="pool-header-modern">
        <h3>
          <FaMapMarkerAlt />
          {pool.route?.from} → {pool.route?.to}
        </h3>
      </div>

      {/* Weather Info */}
      {weather.condition && (
        <div className={`weather-info ${weather.isSuitable ? 'suitable' : 'unsuitable'}`}>
          {weather.isRainy ? <FaCloudRain /> : <FaCloudSun />}
          <span>{weather.description || weather.condition}</span>
          {!weather.isSuitable && (
            <span className="warning-badge">
              {language === 'ta' ? '⚠️ பயணத்திற்கு பொருத்தமற்றது' : '⚠️ Not suitable for travel'}
            </span>
          )}
        </div>
      )}

      <div className="pool-details-modern">
        <div className="detail-row-modern">
          <FaCalendar className="icon" />
          <span>{new Date(pool.date).toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-US')}</span>
        </div>

        <div className="detail-row-modern">
          <FaUsers className="icon" />
          <span>
            {totalParticipants}/{pool.capacity} {language === 'ta' ? 'விவசாயிகள்' : 'farmers'}
          </span>
        </div>

        {/* Space Usage */}
        {totalSpace > 0 && (
          <div className="detail-row-modern">
            <FaTractor className="icon" />
            <span>
              {language === 'ta' ? 'இடம்:' : 'Space:'} {totalSpaceUsed.toFixed(2)}/{totalSpace.toFixed(2)} {language === 'ta' ? 'டன்கள்' : 'tons'}
              {availableSpace > 0 && (
                <span style={{ color: '#10b981', marginLeft: '8px' }}>
                  ({availableSpace.toFixed(2)} {language === 'ta' ? 'கிடைக்கும்' : 'available'})
                </span>
              )}
            </span>
          </div>
        )}

        {/* Route Optimization Info */}
        {optimizedRoute && (
          <div className="optimization-info">
            <FaRoute className="icon" />
            <div className="route-details">
              <span className="route-distance">
                {language === 'ta' ? 'தூரம்:' : 'Distance:'} {optimizedRoute.distance?.toFixed(1) || 'N/A'} km
              </span>
              {optimizedRoute.duration && (
                <span className="route-duration">
                  {language === 'ta' ? 'நேரம்:' : 'Duration:'} {Math.round(optimizedRoute.duration)} min
                </span>
              )}
            </div>
          </div>
        )}

        {/* Route Map Visualization */}
        {optimizedRoute && optimizedRoute.waypoints && optimizedRoute.waypoints.length > 0 && (
          <div className="route-map-container" style={{ marginTop: '15px', marginBottom: '15px' }}>
            <RouteMap 
              route={pool.route}
              waypoints={optimizedRoute.waypoints}
              height="250px"
            />
          </div>
        )}

        {/* Cost Breakdown */}
        <div className="cost-breakdown-modern">
          <FaRupeeSign className="icon" />
          <div className="cost-details">
            {costBreakdown && typeof costBreakdown === 'object' && Object.keys(costBreakdown).length > 0 ? (
              <div className="shapley-cost">
                <div className="cost-label">{language === 'ta' ? 'நியாயமான பங்கு (Shapley):' : 'Fair Share (Shapley):'}</div>
                {Object.entries(costBreakdown).map(([farmerId, cost]) => {
                  // Show current user's share if they're in the pool, otherwise show first share
                  const isCurrentUser = farmerId === user?.id;
                  if (isCurrentUser || Object.keys(costBreakdown).indexOf(farmerId) === 0) {
                    return (
                      <div key={farmerId} className="cost-value">
                        ₹{typeof cost === 'number' ? cost.toFixed(0) : parseFloat(cost || 0).toFixed(0)}
                        {isCurrentUser && <span className="your-share"> ({language === 'ta' ? 'உங்கள் பங்கு' : 'Your Share'})</span>}
                      </div>
                    );
                  }
                  return null;
                })}
                {Object.keys(costBreakdown).length > 1 && (
                  <div className="cost-note">
                    {language === 'ta' 
                      ? `${Object.keys(costBreakdown).length} விவசாயிகளுக்கு நியாயமான பங்கு` 
                      : `Fair share for ${Object.keys(costBreakdown).length} farmers`}
                  </div>
                )}
              </div>
            ) : (
              <span className="cost-per-person">
                ₹{(() => {
                  // For single farmer, show full cost
                  if (totalParticipants === 1) {
                    return (pool.optimizedCost || pool.estimatedCost).toFixed(0);
                  }
                  // For multiple, show per person
                  return (pool.costPerFarmer?.toFixed(0) || ((pool.optimizedCost || pool.estimatedCost) / totalParticipants).toFixed(0));
                })()}/{language === 'ta' ? 'நபர்' : 'person'}
              </span>
            )}
            <span className="total-cost">
              {language === 'ta' ? 'மொத்தம்:' : 'Total:'} ₹{(pool.optimizedCost || pool.estimatedCost).toFixed(0)}
            </span>
          </div>
        </div>

        {/* Optimization Savings */}
        {pool.optimization?.savings && pool.optimization.savings > 0 && (
          <div className="savings-badge">
            <FaChartLine />
            <span>
              {language === 'ta' ? 'சேமிப்பு:' : 'Savings:'} ₹{pool.optimization.savings.toFixed(0)}
            </span>
          </div>
        )}

        {pool.notes && (
          <p className="pool-notes-modern">📝 {pool.notes}</p>
        )}
      </div>

      <div className="pool-footer-modern">
        {pool.status === 'Open' && !isUserInPool && spotsLeft > 0 && (
          <button 
            className="btn-join-modern"
            onClick={() => onJoin(pool._id)}
          >
            <FaCheckCircle />
            {language === 'ta' ? 'சேர்' : 'Join Pool'}
          </button>
        )}

        {isUserInPool && pool.status !== 'Completed' && (
          <>
            {pool.joinedFarmers && pool.joinedFarmers.length > 0 && (
              <button 
                className="btn-optimize-modern"
                onClick={() => onOptimize(pool._id)}
                title={language === 'ta' ? 'பாதையை மேம்படுத்து' : 'Optimize Route'}
              >
                <FaSync />
                {language === 'ta' ? 'மேம்படுத்து' : 'Optimize'}
              </button>
            )}
            <button 
              className="btn-leave-modern"
              onClick={() => onLeave(pool._id)}
            >
              <FaTimes />
              {language === 'ta' ? 'வெளியேறு' : 'Leave Pool'}
            </button>
          </>
        )}

        {pool.status === 'Full' && (
          <div className="full-badge-modern">
            {language === 'ta' ? 'முழுமையானது' : 'Pool Full'}
          </div>
        )}

        {spotsLeft > 0 && spotsLeft <= 2 && pool.status === 'Open' && (
          <span className="spots-warning-modern">
            ⚠️ {language === 'ta' ? `மட்டும் ${spotsLeft} இடங்கள் உள்ளன` : `Only ${spotsLeft} spots left`}
          </span>
        )}
      </div>
    </div>
  );
};

export default TractorPooling;
