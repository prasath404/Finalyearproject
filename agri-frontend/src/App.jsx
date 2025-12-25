import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Context Providers
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';

// Common Components
import ProtectedRoute from './components/common/ProtectedRoute';
import Chatbot from './components/common/Chatbot';

// Public Pages
import SplashScreen from './pages/SplashScreen';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';

// Farmer Pages
import FarmerDashboard from './components/farmer/Dashboard';
import MSPTool from './components/farmer/MSPTool';
import MyListings from './components/farmer/MyListings';
import AllListings from './components/farmer/AllListings';
import TractorPooling from './components/farmer/TractorPooling';
import Community from './components/farmer/Community';

// Buyer Pages
import BuyerDashboard from './components/buyer/Dashboard'; // <--- ADD THIS PAGE
import MarketplaceFeed from './components/buyer/MarketplaceFeed';
import PurchaseHistory from './components/buyer/PurchaseHistory';

// Admin Pages
import AdminDashboard from './components/admin/Dashboard';
import UserManagement from './components/admin/UserManagement';
import Analytics from './components/admin/Analytics';

// Styles
import './App.css';

/**
 * Main Application Component
 * Sets up routing and global providers
 */
function App() {
  return (
    <BrowserRouter>
      {/* Language Provider - Wraps everything for translation support */}
      <LanguageProvider>
        {/* Auth Provider - Manages authentication state */}
        <AuthProvider>
          <div className="app">
            {/* Main Routes */}
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<SplashScreen />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Farmer Routes - Protected */}
              <Route
                path="/farmer/dashboard"
                element={
                  <ProtectedRoute role="farmer">
                    <FarmerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/msp"
                element={
                  <ProtectedRoute role="farmer">
                    <MSPTool />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/listings"
                element={
                  <ProtectedRoute role="farmer">
                    <MyListings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/pooling"
                element={
                  <ProtectedRoute role="farmer">
                    <TractorPooling />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/community"
                element={
                  <ProtectedRoute role="farmer">
                    <Community />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/marketplace"
                element={
                  <ProtectedRoute role="farmer">
                    <MarketplaceFeed />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/all-listings"
                element={
                  <ProtectedRoute role="farmer">
                    <AllListings />
                  </ProtectedRoute>
                }
              />

              {/* Buyer Routes - Protected */}
              <Route
                path="/buyer/dashboard"
                element={
                  <ProtectedRoute role="buyer">
                    {/* Choose one: Either BuyerDashboard or redirect */}
                    <BuyerDashboard />
                    {/* Or for simple redirect: */}
                    {/* <Navigate to="/buyer/marketplace" replace /> */}
                  </ProtectedRoute>
                }
              />
              <Route
                path="/buyer/marketplace"
                element={
                  <ProtectedRoute role="buyer">
                    <MarketplaceFeed />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/buyer/history"
                element={
                  <ProtectedRoute role="buyer">
                    <PurchaseHistory />
                  </ProtectedRoute>
                }
              />

              {/* Admin Routes - Protected */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute role="admin">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute role="admin">
                    <UserManagement />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <ProtectedRoute role="admin">
                    <Analytics />
                  </ProtectedRoute>
                }
              />

              {/* 404 Not Found */}
              <Route path="*" element={<NotFound />} />
            </Routes>

            {/* Global Chatbot - Floating button visible on all pages */}
            <Chatbot />

            {/* Toast Notifications Container */}
            <ToastContainer
              position="top-right"
              autoClose={3000}
              hideProgressBar={false}
              newestOnTop
              closeOnClick
              rtl={false}
              pauseOnFocusLoss
              draggable
              pauseOnHover
            />
          </div>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}

export default App;
