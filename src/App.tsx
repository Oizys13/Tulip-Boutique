import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import LanguageSwitcher from './components/ui/LanguageSwitcher';
import Index from './pages/Index';
import Catalogue from './pages/Catalogue';
import ProductDetail from './pages/ProductDetail';
import AdminLogin from './pages/AdminLogin';
import AdminProducts from './pages/AdminProducts';
import AdminOrders from './pages/AdminOrders';
import AdminStatistics from './pages/AdminStatistics';
import NotFound from './pages/NotFound';
import { useAuth } from './contexts/AuthContext';
import { AuthProvider } from './contexts/AuthContext';
import ContactPage from './pages/Contact';
import AdminDashboard from './pages/AdminDashboard';
import { LanguageProvider } from "./contexts/LanguageContext";
import './lib/i18n'; // Import i18n configuration
import MainLayout from './MainLayout';
import CartPage from './pages/CartPage';
import LoadingPage from './pages/LoadingPage';
import AdminNewArrivalPicture from './pages/AdminNewArrivalPicture';

const queryClient = new QueryClient();

// Protected Route Component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();

  if (!user && !loading) {
    return <Navigate to="/" replace />;
  }
  

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-tulip-charcoal">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Return null while redirecting
  }

  return <>{children}</>;
};

const App = () => {
  const isAdminPage = window.location.pathname.startsWith('/admin');

  return (
    
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <Router>
              {/* Wrap Routes with MainLayout */}
              <MainLayout>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<LoadingPage />} />
                  <Route path="/home" element={<Index />} />
                  <Route path="/catalogue" element={<Catalogue />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="cart" element={<CartPage />} />
                  <Route path="/product/:productId" element={<ProductDetail />} />

                  {/* Admin Routes */}
                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route
                    path="/admin/products"
                    element={
                      <ProtectedRoute>
                        <AdminProducts />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/orders"
                    element={
                      <ProtectedRoute>
                        <AdminOrders />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/statistics"
                    element={
                      <ProtectedRoute>
                        <AdminStatistics />
                      </ProtectedRoute>
                    }
                  />
                   <Route
                    path="/admin/dashboard"
                    element={
                      <ProtectedRoute>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />
                   <Route
                    path="/admin/new-arrival-picture"
                    element={
                      <ProtectedRoute>
                        <AdminNewArrivalPicture />
                      </ProtectedRoute>
                    }
                  />

                  {/* Catch all route */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </MainLayout>
              {/* Moved LanguageSwitcher into MainLayout */}
            </Router>
          </TooltipProvider>
        </LanguageProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
