// src/components/ui/LanguageSwitcher.tsx (Adjust path if needed)

import React, { useState } from "react";
import { useLanguage } from "../../contexts/LanguageContext"; // Adjust path if needed
import { Globe, Languages } from 'lucide-react'; // Import an icon

const LanguageSwitcher: React.FC = () => {
  const { changeLanguage } = useLanguage();
  // State to control the visibility of the language options menu
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLanguageChange = (lang: 'ar' | 'fr' | 'en') => {
    changeLanguage(lang);
    setIsMenuOpen(false); // Close menu after selection
  };

  return (
    // Main container for positioning
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      zIndex: 1000, // Ensure it stays on top
    }}>
      {/* Language Options Menu - Conditionally Rendered */}
      {isMenuOpen && (
        <div style={{
          position: 'absolute', // Position relative to the main container
          bottom: 'calc(100% + 10px)', // Position above the button with 10px gap
          right: '0', // Align to the right edge of the button
          background: '#fff',
          border: '1px solid #ccc',
          borderRadius: '8px', // Slightly more rounded
          padding: '8px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)', // Add shadow for depth
          display: 'flex',
          flexDirection: 'column', // Stack buttons vertically
          gap: '5px', // Space between buttons
        }}>
          {/* Language Buttons */}
          <button
            onClick={() => handleLanguageChange('ar')}
            style={{
              background: 'none', border: 'none', padding: '8px 12px', cursor: 'pointer', textAlign: 'right', borderRadius: '4px', fontSize: '14px', width: '100%'
            }}
            className="hover:bg-gray-100" // Use className for hover if preferred
          >
            العربية
          </button>
          <button
             onClick={() => handleLanguageChange('fr')}
             style={{
               background: 'none', border: 'none', padding: '8px 12px', cursor: 'pointer', textAlign: 'left', borderRadius: '4px', fontSize: '14px', width: '100%'
             }}
             className="hover:bg-gray-100"
          >
             Français
          </button>
          <button
            onClick={() => handleLanguageChange('en')}
            style={{
              background: 'none', border: 'none', padding: '8px 12px', cursor: 'pointer', textAlign: 'left', borderRadius: '4px', fontSize: '14px', width: '100%'
            }}
            className="hover:bg-gray-100"
          >
            English
          </button>
        </div>
      )}

      {/* Floating Action Button */}
      <button
        onClick={() => setIsMenuOpen(!isMenuOpen)} // Toggle menu visibility
        style={{
          background: '#333', // Example dark background
          color: '#fff',
          border: 'none',
          borderRadius: '50%', // Make it circular
          width: '56px', // Standard FAB size
          height: '56px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 10px rgba(0, 0, 0, 0.2)', // Shadow for FAB
          cursor: 'pointer',
          transition: 'background-color 0.3s ease',
        }}
        aria-label="Change language"
        onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#555')} // Simple hover
        onMouseOut={(e) => (e.currentTarget.style.backgroundColor = '#333')}
      >
        {/* Use an icon */}
        <Languages size={24} /> {/* Or <Globe size={24} /> */}
      </button>
    </div>
  );
};

export default LanguageSwitcher;