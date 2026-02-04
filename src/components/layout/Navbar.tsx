import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { User, Menu, X, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Navbar = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  // NavLink class helpers
  // Updated text color to white for active and inactive states
  const getNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-white hover:text-gray-300 transition-colors ${
      isActive ? 'font-semibold border-b-2 border-white' : '' // Border color also changed to white
    }`;
  // Updated text and background colors for mobile links
  const getMobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `block py-2 px-3 text-lg text-white hover:bg-gray-800 rounded ${ // Text white, hover background dark gray
      isActive ? 'font-semibold bg-gray-700' : '' // Active background a bit lighter gray
    }`;

  return (
    // Changed background color to black and border color
    <nav className="bg-black border-b border-gray-700 py-3 relative ">
      {/*
        Main container:
        On mobile (default): flex, items-center, justify-between (logo left, text middle, icons right)
        On desktop (md:): flex, items-center, justify-between (logo+text left, links+icons right)
      */}
      <div className="container mx-auto px-4 flex items-center justify-between">

        {/* --- Left Side Items --- */}
        {/*
          This div contains the logo and the text.
          On mobile (default): It's a flex container but its content (logo and text) will be managed by the main container's justify-between. The text itself will be moved to the middle section below.
          On desktop (md:flex): It becomes a flex container to keep the logo and text grouped on the left.
        */}
        <div className="flex items-center md:flex-row"> {/* Added md:flex-row for desktop grouping */}
            {/* Logo: Always on the left */}
            {/* Note: Changing the color of a raster image logo (like .png or .jpg) directly with CSS is not straightforward without filters which might affect UI.
                 Keeping the original logo source. You might need a white version of the logo image. */}
            <Link to="/home" onClick={closeMobileMenu}>
              <img
                src="/lgog.png" // Path to your logo
                alt="Tulip Wear Logo"
                className="h-9 w-auto mr-2 md:mr-2" // Added mr-2 for spacing on both mobile/desktop
              />
            </Link>

            {/*
              Text:
              Hidden on mobile (default: hidden)
              Shown as a flex item on desktop (md:block) to be next to the logo.
            */}
            {/* Changed text color to white */}
            <Link to="/home" onClick={closeMobileMenu} className="hidden md:block"> {/* Text only appears next to logo on desktop */}
              <h1 className="text-2xl font-pgf font-bold text-white leading-none">
                Tulip Wear
                {/* Kept the original color for "by Wiam" */}
                <span className="block text-xs font-normal text-gray300 -mt-1">
                  by Wiam
                </span>
              </h1>
            </Link>
        </div>
        {/* --- End Left Side Items --- */}


        {/* --- Middle Section: Text (Mobile Only) --- */}
        {/*
          This div is only visible on mobile (md:hidden).
          It takes up available space (flex-grow) and centers its content (the text).
        */}
        <div className="flex-grow flex justify-center md:hidden">
            {/*
              Text:
              Visible only on mobile (default: block)
              Hidden on desktop (md:hidden) - because it's shown in the left section on desktop.
            */}
            {/* Changed text color to white */}
            <Link to="/home" onClick={closeMobileMenu} className="block md:hidden text-center"> {/* Text appears centered on mobile */}
              <h1 className="text-2xl font-pgf font-bold text-white leading-none">
                Tulip Wear
                {/* Kept the original color for "by Wiam" */}
                <span className="block text-xs font-normal text-gray300 -mt-1">
                  by Wiam
                </span>
              </h1>
            </Link>
        </div>
        {/* --- End Middle Section --- */}


        {/* --- Right Side Items (Desktop Links & Mobile Button) --- */}
        {/* This div groups the desktop links and the mobile toggle button */}
        <div className="flex items-center space-x-2 md:space-x-4">

          {/* Desktop Links - Hidden on small screens */}
          <div className="hidden md:flex md:items-center md:space-x-6">
            {/* NavLink colors handled by getNavLinkClass */}
            <NavLink to="/home" className={getNavLinkClass} end>Home</NavLink>
            <NavLink to="/catalogue" className={getNavLinkClass}>Catalogue</NavLink>
            <NavLink to="/contact" className={getNavLinkClass}>About Us</NavLink>
            <Link to="/cart">
              {/* Changed icon button text color */}
              <Button variant="ghost" size="icon" className="text-white hover:bg-gray-800">
                <ShoppingCart size={20} />
              </Button>
            </Link>
            <Link to="/admin/login">
              {/* Changed icon button text color */}
              <Button variant="ghost" size="icon" className="text-white hover:bg-gray-800">
                <User size={20} />
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button - Hidden on medium screens and up */}
          <div className="md:hidden">
            {/* Changed icon button text color */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleMobileMenu}
              className="text-white hover:bg-gray-800"
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {/* Icons are colored by the button's text color */}
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </Button>
          </div>
        </div>
        {/* --- End Right Side Items --- */}

      </div>

      {/* Mobile Menu Panel */}
      {/* Changed background color to black and border color */}
      {isMobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 right-0 bg-black shadow-lg border-t border-gray-700 z-40 animate-slide-down">
          <div className="container mx-auto px-4 py-4 space-y-2">
            {/* Mobile NavLink colors handled by getMobileNavLinkClass */}
            <NavLink to="/home" className={getMobileNavLinkClass} onClick={closeMobileMenu} end>Home</NavLink>
            <NavLink to="/catalogue" className={getMobileNavLinkClass} onClick={closeMobileMenu}>Catalogue</NavLink>
            <NavLink to="/contact" className={getMobileNavLinkClass} onClick={closeMobileMenu}>About Us</NavLink>
            {/* Changed text color for cart link */}
            <Link to="/cart" className="flex items-center py-2 px-3 text-lg text-white hover:bg-gray-800 rounded" onClick={closeMobileMenu}>
               <ShoppingCart size={20} className="mr-2"/> Cart
             </Link>
             {/* Changed border color */}
            <div className="border-t border-gray-600 my-2"></div>
            {/* Changed text color for admin link */}
            <Link to="/admin/login" className="flex items-center py-2 px-3 text-lg text-white hover:bg-gray-800 rounded" onClick={closeMobileMenu}>
               <User size={20} className="mr-2"/> Admin Login
             </Link>
          </div>
        </div>
      )}
      {/* Animation CSS (unchanged) */}
        <style jsx global>{`
          @keyframes slide-down {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .animate-slide-down {
            animation: slide-down 0.3s ease-out forwards;
          }
        `}</style>
    </nav>
  );
};

export default Navbar;
