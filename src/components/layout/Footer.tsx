import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Facebook, Mail, Phone, MessageSquare, Link as LinkIcon } from 'lucide-react';

const Footer = () => {
  const tiktokUsername = 'tulipwearbywiam';
  const instagramUsername = 'tulip_wear_bywiam';
  const phoneNumber = '0555100251';
  const whatsappLinkNumber = '213555100251';

  const tiktokUrl = `https://www.tiktok.com/@${tiktokUsername}`;
  const instagramUrl = `https://www.instagram.com/${instagramUsername}`;
  const whatsappUrl = `https://wa.me/${whatsappLinkNumber}`;
  const phoneUrl = `tel:${phoneNumber}`;

  return (
    <footer className="bg-black text-white pt-12 pb-6">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Column 1: Brand Info */}
          <div>
            <h3 className="text-xl font-playfair font-medium mb-4 text-white">Tulip Wear by Wiam</h3>
            <p className="text-gray-400 mb-4">
              Your modern and stylish clothing boutique for all occasions.
            </p>
          </div>

          {/* Column 2: Navigation */}
          <div>
            <h3 className="text-xl font-playfair font-medium mb-4 text-white">Navigation</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-gray-400 hover:text-white transition-colors">Home</Link>
              </li>
              <li>
                <Link to="/catalogue" className="text-gray-400 hover:text-white transition-colors">Catalogue</Link>
              </li>
              <li>
                <Link to="/contact" className="text-gray-400 hover:text-white transition-colors">Contact</Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Contact */}
          <div>
            <h3 className="text-xl font-playfair font-medium mb-4 text-white">Contact</h3>
            <address className="not-italic text-gray-400 space-y-2">
              <div className="flex items-center space-x-2">
                <LinkIcon size={16} className="flex-shrink-0 text-gray-400" />
                <a href={tiktokUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                  TikTok: {tiktokUsername}
                </a>
              </div>
              <div className="flex items-center space-x-2">
                <Instagram size={16} className="flex-shrink-0 text-gray-400" />
                <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                  Instagram: {instagramUsername}
                </a>
              </div>
              <div className="flex items-center space-x-2">
                <Phone size={16} className="flex-shrink-0 text-gray-400" />
                <a href={phoneUrl} className="hover:text-white transition-colors">
                  Phone: {phoneNumber}
                </a>
              </div>
              <div className="flex items-center space-x-2">
                <MessageSquare size={16} className="flex-shrink-0 text-gray-400" />
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                  WhatsApp: {phoneNumber}
                </a>
              </div>
            </address>
          </div>

          {/* Column 4: Financial Information */}
          <div>
            <h3 className="text-xl font-playfair font-medium mb-4 text-white">Financial Information</h3>
            <div className="space-y-4 text-gray-400">
              <div className="flex items-start space-x-3">
                <img
                  src="/bm.png"
                  alt="BaridiMob logo"
                  className="w-8 h-8 object-contain flex-shrink-0 mt-1 filter invert"
                />
                <div>
                  <span className="font-medium text-white">BaridiMob</span>
                  <p className="text-sm text-gray-400">RIB: 00799999002376824283</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <img
                  src="/poste.png"
                  alt="CCP logo"
                  className="w-8 h-8 object-contain flex-shrink-0 mt-1 filter invert"
                />
                <div>
                  <span className="font-medium text-white">CCP</span>
                  <p className="text-sm text-gray-400">
                    Nom Complet: Bourich Wiam <br />
                    Adresse: Collo, Skikda <br />
                    Account Number: 0023768242<br />
                    Key: 83
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="border-t border-gray-700 pt-6 text-center text-gray-500">
          <p>© {new Date().getFullYear()} Tulip Wear by Wiam. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
