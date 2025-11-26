import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import axios from '../../api/axios';
import Navbar from '../common/Navbar';
import { useLanguage } from '../../context/LanguageContext';
import { 
  FaUsers, 
  FaChartLine, 
  FaShoppingCart, 
  FaTractor,
  FaLeaf,
  FaRupeeSign,
  FaComments
} from 'react-icons/fa';
import '../../styles/admin/Dashboard.css';

const AdminDashboard = () => {
  const { language } = useLanguage();
  const [stats, setStats] = useState({
    users: { total: 0, farmers: 0, buyers: 0, admins: 0 },
    msp: { totalPredictions: 0, avgPriceOverall: 0, gradeDistribution: [] },
    marketplace: { totalListings: 0, availableListings: 0, soldListings: 0, wasteStats: [] },
    community: { totalPosts: 0, totalComments: 0, totalLikes: 0 },
    pooling: { totalPools: 0, activePools: 0 }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllStats();
  }, []);

  const fetchAllStats = async () => {
    try {
      // Fetch analytics with better error handling
      const results = await Promise.allSettled([
        axios.get('/auth/admin/users'),
        axios.get('/msp/stats'),
        axios.get('/marketplace/admin/stats'),
        axios.get('/community/feed'),
        axios.get('/pooling/nearby')
      ]);

      console.log('Raw API Results:', results);

      // Process Users - count from actual user list
      let userStats = { total: 0, farmers: 0, buyers: 0, admins: 0 };
      if (results[0].status === 'fulfilled') {
        const usersData = results[0].value.data;
        const users = usersData.users || usersData.data || [];
        
        console.log('Users array:', users);
        
        userStats.total = users.length;
        userStats.farmers = users.filter(u => u.role === 'farmer').length;
        userStats.buyers = users.filter(u => u.role === 'buyer').length;
        userStats.admins = users.filter(u => u.role === 'admin').length;
      }

      // Process MSP stats
      let mspStats = { totalPredictions: 0, avgPriceOverall: 0, gradeDistribution: [] };
      if (results[1].status === 'fulfilled') {
        const mspData = results[1].value.data.data || results[1].value.data;
        mspStats = {
          totalPredictions: mspData.totalPredictions || 0,
          avgPriceOverall: mspData.avgPriceOverall || 0,
          gradeDistribution: mspData.gradeDistribution || []
        };
      }

      // Process Marketplace stats
      let marketStats = { totalListings: 0, availableListings: 0, soldListings: 0, wasteStats: [] };
      if (results[2].status === 'fulfilled') {
        const marketData = results[2].value.data.data || results[2].value.data;
        marketStats = {
          totalListings: marketData.totalListings || 0,
          availableListings: marketData.availableListings || 0,
          soldListings: marketData.soldListings || 0,
          wasteStats: marketData.wasteStats || []
        };
      }

      // Process Community stats
      let communityStats = { totalPosts: 0, totalComments: 0, totalLikes: 0 };
      if (results[3].status === 'fulfilled') {
        const communityData = results[3].value.data;
        const posts = communityData.posts || communityData.data || [];
        
        communityStats.totalPosts = posts.length;
        communityStats.totalComments = posts.reduce((sum, post) => sum + (post.comments?.length || 0), 0);
        communityStats.totalLikes = posts.reduce((sum, post) => sum + (post.likes?.length || 0), 0);
      }

      // Process Pooling stats
      let poolingStats = { totalPools: 0, activePools: 0 };
      if (results[4].status === 'fulfilled') {
        const poolingData = results[4].value.data;
        const pools = poolingData.pools || poolingData.data || [];
        
        poolingStats.totalPools = pools.length;
        poolingStats.activePools = pools.filter(p => p.status === 'Open').length;
      }

      setStats({
        users: userStats,
        msp: mspStats,
        marketplace: marketStats,
        community: communityStats,
        pooling: poolingStats
      });

    } catch (error) {
      console.error('Fetch analytics error:', error);
      toast.error('Failed to load some analytics data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-dashboard">
        <Navbar />
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <Navbar />
      
      <div className="dashboard-container">
        <div className="dashboard-header">
          <h1>{language === 'ta' ? 'நிர்வாக டாஷ்போர்டு' : 'Admin Dashboard'}</h1>
          <p>{language === 'ta' ? 'அமைப்பு மேலோட்டம்' : 'System Overview'}</p>
        </div>

        {/* Stats Cards Grid */}
        <div className="stats-grid">
          {/* Total Users */}
          <div className="stat-card primary">
            <div className="stat-icon">
              <FaUsers />
            </div>
            <div className="stat-content">
              <h3>{stats.users.total}</h3>
              <p>{language === 'ta' ? 'மொத்த பயனர்கள்' : 'Total Users'}</p>
            </div>
          </div>

          {/* Farmers */}
          <div className="stat-card success">
            <div className="stat-icon">
              <FaLeaf />
            </div>
            <div className="stat-content">
              <h3>{stats.users.farmers}</h3>
              <p>{language === 'ta' ? 'விவசாயிகள்' : 'Farmers'}</p>
            </div>
          </div>

          {/* Buyers */}
          <div className="stat-card info">
            <div className="stat-icon">
              <FaShoppingCart />
            </div>
            <div className="stat-content">
              <h3>{stats.users.buyers}</h3>
              <p>{language === 'ta' ? 'வாங்குபவர்கள்' : 'Buyers'}</p>
            </div>
          </div>

          {/* Community Posts */}
          <div className="stat-card warning">
            <div className="stat-icon">
              <FaComments />
            </div>
            <div className="stat-content">
              <h3>{stats.community.totalPosts}</h3>
              <p>{language === 'ta' ? 'சமூக இடுகைகள்' : 'Community Posts'}</p>
            </div>
          </div>

          {/* MSP Predictions */}
          <div className="stat-card purple">
            <div className="stat-icon">
              <FaChartLine />
            </div>
            <div className="stat-content">
              <h3>{stats.msp.totalPredictions}</h3>
              <p>{language === 'ta' ? 'MSP கணிப்புகள்' : 'MSP Predictions'}</p>
            </div>
          </div>

          {/* Active Listings */}
          <div className="stat-card success-light">
            <div className="stat-icon">
              <FaLeaf />
            </div>
            <div className="stat-content">
              <h3>{stats.marketplace.availableListings}</h3>
              <p>{language === 'ta' ? 'செயலில் உள்ள பட்டியல்கள்' : 'Active Listings'}</p>
            </div>
          </div>

          {/* Tractor Pools */}
          <div className="stat-card tractor">
            <div className="stat-icon">
              <FaTractor />
            </div>
            <div className="stat-content">
              <h3>{stats.pooling.activePools}</h3>
              <p>{language === 'ta' ? 'செயலில் உள்ள பூல்கள்' : 'Active Pools'}</p>
            </div>
          </div>

          {/* Total Comments */}
          <div className="stat-card info-light">
            <div className="stat-icon">
              <FaComments />
            </div>
            <div className="stat-content">
              <h3>{stats.community.totalComments}</h3>
              <p>{language === 'ta' ? 'மொத்த கருத்துகள்' : 'Total Comments'}</p>
            </div>
          </div>
        </div>

        {/* Detailed Sections */}
        <div className="details-grid">
          {/* MSP Stats */}
          {stats.msp.totalPredictions > 0 && (
            <div className="detail-card">
              <h3>
                <FaChartLine /> {language === 'ta' ? 'MSP புள்ளிவிவரங்கள்' : 'MSP Statistics'}
              </h3>
              {stats.msp.gradeDistribution && stats.msp.gradeDistribution.length > 0 && (
                <div className="grade-stats">
                  {stats.msp.gradeDistribution.map((grade, idx) => (
                    <div key={idx} className="grade-item">
                      <span className="grade-name">{grade._id}</span>
                      <span className="grade-count">{grade.count} predictions</span>
                      <span className="grade-price">₹{grade.avgPrice}/quintal</span>
                    </div>
                  ))}
                </div>
              )}
              {stats.msp.avgPriceOverall > 0 && (
                <div className="avg-price">
                  <strong>Average Price:</strong> ₹{stats.msp.avgPriceOverall.toFixed(2)}/quintal
                </div>
              )}
            </div>
          )}

          {/* Marketplace Stats */}
          {stats.marketplace.totalListings > 0 && (
            <div className="detail-card">
              <h3>
                <FaShoppingCart /> {language === 'ta' ? 'சந்தை புள்ளிவிவரங்கள்' : 'Marketplace Statistics'}
              </h3>
              <div className="market-stats">
                <div className="market-item">
                  <span>Total Listings:</span>
                  <strong>{stats.marketplace.totalListings}</strong>
                </div>
                <div className="market-item">
                  <span>Available:</span>
                  <strong className="success">{stats.marketplace.availableListings}</strong>
                </div>
                <div className="market-item">
                  <span>Sold:</span>
                  <strong className="danger">{stats.marketplace.soldListings}</strong>
                </div>
              </div>
              
              {stats.marketplace.wasteStats && stats.marketplace.wasteStats.length > 0 && (
                <div className="waste-breakdown">
                  <h4>Waste Type Breakdown:</h4>
                  {stats.marketplace.wasteStats.map((waste, idx) => (
                    <div key={idx} className="waste-item">
                      <span>{waste._id}</span>
                      <span>{waste.totalQuantity} tons ({waste.count} listings)</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Community Stats */}
          {stats.community.totalPosts > 0 && (
            <div className="detail-card">
              <h3>
                <FaComments /> {language === 'ta' ? 'சமூக செயல்பாடு' : 'Community Activity'}
              </h3>
              <div className="community-stats">
                <div className="community-item">
                  <span>Total Posts:</span>
                  <strong>{stats.community.totalPosts}</strong>
                </div>
                <div className="community-item">
                  <span>Total Comments:</span>
                  <strong className="info">{stats.community.totalComments}</strong>
                </div>
                <div className="community-item">
                  <span>Total Likes:</span>
                  <strong className="success">{stats.community.totalLikes}</strong>
                </div>
                <div className="community-item">
                  <span>Avg Comments/Post:</span>
                  <strong>{(stats.community.totalComments / stats.community.totalPosts).toFixed(1)}</strong>
                </div>
              </div>
            </div>
          )}

          {/* Pooling Stats */}
          {stats.pooling.totalPools > 0 && (
            <div className="detail-card">
              <h3>
                <FaTractor /> {language === 'ta' ? 'டிராக்டர் பூலிங்' : 'Tractor Pooling'}
              </h3>
              <div className="pooling-stats">
                <div className="pooling-item">
                  <span>Total Pools:</span>
                  <strong>{stats.pooling.totalPools}</strong>
                </div>
                <div className="pooling-item">
                  <span>Active Pools:</span>
                  <strong className="success">{stats.pooling.activePools}</strong>
                </div>
                <div className="pooling-item">
                  <span>Completed:</span>
                  <strong className="info">{stats.pooling.totalPools - stats.pooling.activePools}</strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
