// src/components/layout/MainLayout.tsx (or a similar name)

import React from 'react';
import { useLocation } from 'react-router-dom';
import LanguageSwitcher from '@/components/ui/LanguageSwitcher'; // Adjust path

const MainLayout = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation(); // Get current location object
  const isAdminPage = location.pathname.startsWith('/admin'); // Check pathname dynamically

  return (
    <>
      {children}
      {/* Conditionally render switcher based on current route */}
      {!isAdminPage && <LanguageSwitcher />}
    </>
  );
};

export default MainLayout;