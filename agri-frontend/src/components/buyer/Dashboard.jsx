import React from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../common/Navbar';
import { useLanguage } from '../../context/LanguageContext';
import { FaShoppingCart, FaHistory, FaSearch } from 'react-icons/fa';
import '../../styles/buyer/Dashboard.css';

const BuyerDashboard = () => {
  const { language } = useLanguage();
  const navigate = useNavigate();

  return (
    <div className="buyer-dashboard">
      <Navbar />
      
      <div className="dashboard-container">
        <div className="welcome-section">
          <h1>{language === 'ta' ? 'வாங்குபவர் டாஷ்போர்டு' : 'Buyer Dashboard'}</h1>
          <p>{language === 'ta' ? 'வரவேற்கிறோம்' : 'Welcome back!'}</p>
        </div>

        <div className="quick-actions">
          <div 
            className="action-card"
            onClick={() => navigate('/buyer/marketplace')}
          >
            <FaShoppingCart className="action-icon" />
            <h3>{language === 'ta' ? 'சந்தை' : 'Browse Marketplace'}</h3>
            <p>{language === 'ta' ? 'பயிர் கழிவுகளை வாங்கவும்' : 'Browse available agricultural waste'}</p>
          </div>

          <div 
            className="action-card"
            onClick={() => navigate('/buyer/history')}
          >
            <FaHistory className="action-icon" />
            <h3>{language === 'ta' ? 'வாங்கல் வரலாறு' : 'Purchase History'}</h3>
            <p>{language === 'ta' ? 'முந்தைய வாங்கல்களைப் பார்க்கவும்' : 'View your past purchases'}</p>
          </div>

          <div 
            className="action-card"
            onClick={() => navigate('/buyer/marketplace')}
          >
            <FaSearch className="action-icon" />
            <h3>{language === 'ta' ? 'தேடல்' : 'Search Listings'}</h3>
            <p>{language === 'ta' ? 'குறிப்பிட்ட பயிர்களை தேடுங்கள்' : 'Find specific crop waste'}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BuyerDashboard;
