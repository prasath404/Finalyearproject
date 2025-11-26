import React, { useState, useRef } from 'react';
import { toast } from 'react-toastify';
import Navbar from '../common/Navbar';
import { useLanguage } from '../../context/LanguageContext';
import axios from '../../api/axios';
import { 
  FaCamera, 
  FaUpload, 
  FaChartLine, 
  FaTimes,
  FaCheckCircle,
  FaInfoCircle
} from 'react-icons/fa';
import '../../styles/farmer/MSPTool.css';

/**
 * MSP Tool Component
 * Allows farmers to upload rice/paddy images and get MSP predictions
 */
const MSPTool = () => {
  const { t, language } = useLanguage();
  const fileInputRef = useRef(null);

  // State
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [showModal, setShowModal] = useState(false);

  /**
   * Handle file selection
   */
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size must be less than 5MB');
        return;
      }

      setSelectedImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
      
      // Clear previous result
      setResult(null);
    }
  };

  /**
   * Handle camera capture (mobile)
   */
  const handleCameraCapture = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  /**
   * Clear selected image
   */
  const handleClearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  /**
   * Analyze uploaded image using axios POST
   */
  const handleAnalyze = async () => {
    if (!selectedImage) {
      toast.error('Please select an image first');
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('image', selectedImage);

      const response = await axios.post('/msp/predict', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        setResult(response.data.data);
        setShowModal(true);
        toast.success('Analysis completed successfully!');
      } else {
        toast.error('Analysis failed. Please try again.');
      }
    } catch (error) {
      console.error('MSP prediction error:', error);
      toast.error(error.response?.data?.message || 'Failed to analyze image');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Get grade color
   */
  const getGradeColor = (grade) => {
    switch (grade) {
      case 'Grade A': return '#4CAF50';
      case 'Common': return '#FF9800';
      case 'Below Standard': return '#F44336';
      default: return '#666';
    }
  };

  /**
   * Get grade emoji
   */
  const getGradeEmoji = (grade) => {
    switch (grade) {
      case 'Grade A': return '⭐';
      case 'Common': return '✓';
      case 'Below Standard': return '⚠️';
      default: return '📊';
    }
  };

  return (
    <div className="msp-tool-page">
      <Navbar />
      
      <div className="msp-container">
        {/* Header */}
        <div className="msp-header">
          <div className="header-content">
            <h1>
              <FaChartLine className="header-icon" />
              {language === 'ta' ? 'MSP விலை கணிப்பு' : 'MSP Price Prediction'}
            </h1>
            <p>
              {language === 'ta' 
                ? 'உங்கள் நெல்லின் புகைப்படத்தை பதிவேற்றி தரத்தையும் விலையையும் அறியவும்' 
                : 'Upload a photo of your rice/paddy to check quality and price'}
            </p>
          </div>
        </div>

        {/* Upload Section */}
        <div className="upload-section">
          {!imagePreview ? (
            <div className="upload-area">
              <div className="upload-placeholder">
                <FaCamera className="upload-icon" />
                <h3>{language === 'ta' ? 'புகைப்படம் பதிவேற்றுக' : 'Upload Photo'}</h3>
                <p>
                  {language === 'ta' 
                    ? 'நெல் அல்லது அரிசியின் தெளிவான புகைப்படத்தை எடுக்கவும்' 
                    : 'Take a clear photo of rice or paddy grains'}
                </p>
                
                <div className="upload-buttons">
                  <button 
                    className="btn-camera"
                    onClick={handleCameraCapture}
                  >
                    <FaCamera />
                    {language === 'ta' ? 'கேமரா' : 'Camera'}
                  </button>
                  
                  <button 
                    className="btn-upload"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <FaUpload />
                    {language === 'ta' ? 'கோப்பு' : 'Upload'}
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                />
              </div>

              {/* Instructions */}
              <div className="upload-instructions">
                <h4>
                  <FaInfoCircle />
                  {language === 'ta' ? 'வழிமுறைகள்' : 'Instructions'}
                </h4>
                <ul>
                  <li>{language === 'ta' ? 'தெளிவான வெளிச்சத்தில் புகைப்படம் எடுக்கவும்' : 'Take photo in good lighting'}</li>
                  <li>{language === 'ta' ? 'நெல் தானியங்கள் தெளிவாக தெரிய வேண்டும்' : 'Ensure grains are clearly visible'}</li>
                  <li>{language === 'ta' ? 'ஒரே மாதிரியான நிறத்தில் பின்னணி வைக்கவும்' : 'Use a plain background'}</li>
                  <li>{language === 'ta' ? 'படம் 5MB க்கு குறைவாக இருக்க வேண்டும்' : 'Image size should be less than 5MB'}</li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="preview-section">
              <div className="image-preview">
                <img src={imagePreview} alt="Selected" />
                <button 
                  className="btn-clear"
                  onClick={handleClearImage}
                >
                  <FaTimes />
                </button>
              </div>

              <div className="analysis-actions">
                <button
                  className="btn-analyze"
                  onClick={handleAnalyze}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <div className="spinner-small"></div>
                      {language === 'ta' ? 'பகுப்பாய்வு செய்கிறது...' : 'Analyzing...'}
                    </>
                  ) : (
                    <>
                      <FaChartLine />
                      {language === 'ta' ? 'பகுப்பாய்வு செய்' : 'Analyze'}
                    </>
                  )}
                </button>

                <button
                  className="btn-secondary"
                  onClick={handleClearImage}
                  disabled={loading}
                >
                  {language === 'ta' ? 'மாற்று' : 'Change Image'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Result Modal */}
        {showModal && result && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="result-modal" onClick={(e) => e.stopPropagation()}>
              <button 
                className="modal-close"
                onClick={() => setShowModal(false)}
              >
                <FaTimes />
              </button>

              <div className="modal-header">
                <FaCheckCircle className="success-icon" />
                <h2>{language === 'ta' ? 'பகுப்பாய்வு முடிவு' : 'Analysis Result'}</h2>
              </div>

              <div className="modal-content">
                {/* Grade */}
                <div className="result-card grade-card">
                  <span className="result-label">
                    {language === 'ta' ? 'தரம்' : 'Grade'}
                  </span>
                  <div 
                    className="grade-badge"
                    style={{ background: getGradeColor(result.grade) }}
                  >
                    <span className="grade-emoji">{getGradeEmoji(result.grade)}</span>
                    <span className="grade-text">{result.grade}</span>
                  </div>
                </div>

                {/* Price */}
                <div className="result-card price-card">
                  <div className="price-item">
                    <span className="price-label">
                      {language === 'ta' ? 'விலை (குவின்டாலுக்கு)' : 'Price per Quintal'}
                    </span>
                    <span className="price-value">₹{result.pricePerQuintal}</span>
                  </div>
                  <div className="price-item">
                    <span className="price-label">
                      {language === 'ta' ? 'விலை (கிலோவுக்கு)' : 'Price per Kg'}
                    </span>
                    <span className="price-value">₹{result.pricePerKg}</span>
                  </div>
                </div>

                {/* Quality Analysis */}
                <div className="result-card quality-card">
                  <h3>{language === 'ta' ? 'தர பகுப்பாய்வு' : 'Quality Analysis'}</h3>
                  <div className="quality-metrics">
                    <div className="metric">
                      <span className="metric-label">
                        {language === 'ta' ? 'உடைந்த அரிசி %' : 'Broken Rice %'}
                      </span>
                      <div className="metric-bar">
                        <div 
                          className="metric-fill"
                          style={{ 
                            width: `${result.qualityAnalysis.brokenRicePercentage}%`,
                            background: result.qualityAnalysis.brokenRicePercentage < 5 ? '#4CAF50' : 
                                       result.qualityAnalysis.brokenRicePercentage < 10 ? '#FF9800' : '#F44336'
                          }}
                        ></div>
                      </div>
                      <span className="metric-value">
                        {result.qualityAnalysis.brokenRicePercentage}%
                      </span>
                    </div>

                    <div className="metric">
                      <span className="metric-label">
                        {language === 'ta' ? 'நிறமாற்றம் %' : 'Discoloration %'}
                      </span>
                      <div className="metric-bar">
                        <div 
                          className="metric-fill"
                          style={{ 
                            width: `${result.qualityAnalysis.discolorationPercentage}%`,
                            background: result.qualityAnalysis.discolorationPercentage < 5 ? '#4CAF50' : 
                                       result.qualityAnalysis.discolorationPercentage < 10 ? '#FF9800' : '#F44336'
                          }}
                        ></div>
                      </div>
                      <span className="metric-value">
                        {result.qualityAnalysis.discolorationPercentage}%
                      </span>
                    </div>

                    <div className="metric">
                      <span className="metric-label">
                        {language === 'ta' ? 'சராசரி தானிய நீளம்' : 'Avg. Grain Length'}
                      </span>
                      <span className="metric-value-large">
                        {result.qualityAnalysis.averageGrainLength} mm
                      </span>
                    </div>
                  </div>
                </div>

                {/* Recommendation */}
                <div className="result-card recommendation-card">
                  <h3>💡 {language === 'ta' ? 'பரிந்துரை' : 'Recommendation'}</h3>
                  <p>{result.recommendation}</p>
                </div>

                {/* Government MSP Reference */}
                <div className="result-card reference-card">
                  <span className="reference-label">
                    {language === 'ta' ? 'அரசு MSP (பொதுவான தரம்)' : 'Govt. MSP (Common Grade)'}
                  </span>
                  <span className="reference-value">₹{result.govtMSPReference}</span>
                </div>
              </div>

              <button 
                className="btn-close-modal"
                onClick={() => setShowModal(false)}
              >
                {language === 'ta' ? 'மூடு' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MSPTool;
