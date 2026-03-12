import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import { LanguageProvider, useLanguage } from './LanguageContext.jsx';
import ErrorBoundary from './ErrorBoundary.jsx';
import Home from '../components/Home.jsx';
import Feed from '../components/Feed.jsx';
import Admin from '../Admin/Admin.jsx';
import AboutUs from '../components/AboutUs.jsx';
import Features from '../components/Features.jsx';
import Communities from '../components/Communities.jsx';
import Support from '../components/Support.jsx';
import PrivacyPolicy from '../components/PrivacyPolicy.jsx';
import CookiePolicy from '../components/CookiePolicy.jsx';
import TermsOfService from '../components/TermsOfService.jsx';
import Unsubscribe from '../components/Unsubscribe.jsx';
import Register from '../components/Register.jsx';
import Login from '../components/Login.jsx';
import ForgotPassword from '../components/ForgotPassword.jsx';
import VerifyOTP from '../components/VerifyOTP.jsx';
import Profile from '../components/Profile/Profile.jsx';
import Settings from '../components/Settings/Settings.jsx';
import Notifications from '../components/Notifications.jsx';
import Messages from '../components/Messages.jsx';
import CookieConsent from '../components/CookieConsent.jsx';
import NotFound from '../components/NotFound.jsx';
import RouteLoader from '../components/RouteLoader.jsx';
import { ToastProvider } from '../components/ToastSystem.jsx';


function AppContent() {
  const { changeLanguage } = useLanguage();

  useEffect(() => {
    // Apply saved theme on app load
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    // Apply saved language on app load
    const savedLanguage = localStorage.getItem('language') || 'en';
    changeLanguage(savedLanguage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Router>
      <div>
        <RouteLoader />
        <Routes>
          <Route index element={<Home />} />
          <Route path="/feed" element={<Feed />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/about-us" element={<AboutUs />} />
          <Route path="/features" element={<Features />} />
          <Route path="/communities" element={<Communities />} />
          <Route path="/support" element={<Support />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/cookie-policy" element={<CookiePolicy />} />
          <Route path="/terms-of-service" element={<TermsOfService />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/:userId" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/unsubscribe" element={<Unsubscribe />} />
          <Route path="/verify-otp" element={<VerifyOTP />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <CookieConsent />
      </div>
    </Router>
  );
}

function App() {
  return (
    <LanguageProvider>
      <ToastProvider>
        <ErrorBoundary>
          <AppContent />
        </ErrorBoundary>
      </ToastProvider>
    </LanguageProvider>
  );
}

export default App;
