// src/pages/ContactPage.tsx (or wherever you place your page components)

import React from 'react';
import Navbar from '@/components/layout/Navbar'; // Adjust path if needed
import Footer from '@/components/layout/Footer'; // Adjust path if needed
// Import icons (same as footer, potentially larger size)
import { Instagram, Phone, MessageSquare, Link as LinkIcon } from 'lucide-react';

const ContactPage = () => {
  // Re-declare constants for clarity within this page component
  const tiktokUsername = 'tulipwearbywiam';
  const instagramUsername = 'tulip_wear_bywiam';
  const phoneNumber = '0555100251';
  const whatsappLinkNumber = '213555100251'; // Adjust country code if needed

  const tiktokUrl = `https://www.tiktok.com/@${tiktokUsername}`;
  const instagramUrl = `https://www.instagram.com/${instagramUsername}`;
  const whatsappUrl = `https://wa.me/${whatsappLinkNumber}`;
  const phoneUrl = `tel:${phoneNumber}`;

  return (
    <>
      <Navbar />

      <main className="container mx-auto py-16 px-4"> {/* Added more vertical padding */}
        <div className="max-w-3xl mx-auto"> {/* Center content */}
          <h1 className="text-4xl font-playfair font-bold text-tulip-charcoal mb-10 text-center">
            Contact Us
          </h1>

          {/* Contact Information Section */}
          <section className="mb-12">
            <h2 className="text-2xl font-playfair font-semibold text-tulip-charcoal mb-6 border-b border-tulip-blush pb-2">
              Get in Touch
            </h2>
            <div className="space-y-5 text-lg"> {/* Increased text size and spacing */}
              {/* TikTok */}
               <div className="flex items-center space-x-3">
                 <LinkIcon size={20} className="flex-shrink-0 text-tulip-charcoal/70" />
                 <a href={tiktokUrl} target="_blank" rel="noopener noreferrer" className="text-tulip-charcoal hover:text-tulip-charcoal/70 transition-colors">
                    TikTok: {tiktokUsername}
                 </a>
               </div>
               {/* Instagram */}
               <div className="flex items-center space-x-3">
                 <Instagram size={20} className="flex-shrink-0 text-tulip-charcoal/70" />
                 <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="text-tulip-charcoal hover:text-tulip-charcoal/70 transition-colors">
                   Instagram: {instagramUsername}
                 </a>
               </div>
               {/* Phone */}
               <div className="flex items-center space-x-3">
                 <Phone size={20} className="flex-shrink-0 text-tulip-charcoal/70" />
                 <a href={phoneUrl} className="text-tulip-charcoal hover:text-tulip-charcoal/70 transition-colors">
                   Phone: {phoneNumber}
                 </a>
               </div>
               {/* WhatsApp */}
               <div className="flex items-center space-x-3">
                 <MessageSquare size={20} className="flex-shrink-0 text-tulip-charcoal/70" />
                 <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="text-tulip-charcoal hover:text-tulip-charcoal/70 transition-colors">
                   WhatsApp: {phoneNumber}
                 </a>
               </div>
            </div>
          </section>

          {/* Financial Information Section */}
          <section>
             <h2 className="text-2xl font-playfair font-semibold text-tulip-charcoal mb-6 border-b border-tulip-blush pb-2">
              Payment Information
            </h2>
             <div className="space-y-6 text-lg"> {/* Increased text size and spacing */}

              {/* BaridiMob */}
              <div className="flex items-start space-x-4"> {/* Increased spacing */}
                <img
                  src="/bm.png" // Path from public folder
                  alt="BaridiMob logo"
                  className="w-10 h-10 object-contain flex-shrink-0 mt-1" // Slightly larger icon
                />
                <div>
                  <span className="font-medium text-tulip-charcoal block mb-1">BaridiMob</span>
                  <p className="text-tulip-charcoal/80 text-base leading-relaxed"> {/* Smaller text for details */}
                    {/* === MANUALLY ADD DETAILS HERE === */}
                    
                    RIB: 00799999002376824283 <br/>
                    {/* Add any other relevant info */}
                  </p>
                </div>
              </div>

              {/* CCP */}
              <div className="flex items-start space-x-4"> {/* Increased spacing */}
                 <img
                  src="/poste.png" // Path from public folder
                  alt="CCP logo"
                  className="w-10 h-10 object-contain flex-shrink-0 mt-1" // Slightly larger icon
                />
                 <div>
                   <span className="font-medium text-tulip-charcoal block mb-1">CCP</span>
                    <p className="text-tulip-charcoal/80 text-base leading-relaxed"> {/* Smaller text for details */}
                      {/* === MANUALLY ADD DETAILS HERE === */}
                       Nom Complet : Bourich Wiam <br />
                       Adresse : Collo, Skikda <br />
                       Account Number (Numéro CCP): 0023768242 <br/>
                       Key (Clé): 83
                       {/* Add any other relevant info */}
                    </p>
                 </div>
              </div>

            </div>
             <p className="mt-6 text-sm text-tulip-charcoal/70 italic">
                Please ensure payment details are correct before transferring. Contact us if you have any questions.
             </p>
          </section>

        </div>
      </main>

      <Footer />
    </>
  );
};

export default ContactPage;