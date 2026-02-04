# 🌷 Tulip Boutique

> A premium, full-stack e-commerce application designed for the modern fashion retail experience.

![Project Status](https://img.shields.io/badge/Status-Active-success)
![Version](https://img.shields.io/badge/Version-1.0.0-blue)
![License](https://img.shields.io/badge/License-MIT-purple)

## 📖 Overview

**Tulip Boutique** is a sophisticated single-page application (SPA) built to provide a seamless shopping experience for customers and a powerful management tool for business owners. It bridges the gap between elegance and functionality, featuring a responsive storefront and a comprehensive admin dashboard.

The project leverages the power of **React** and **Vite** for the frontend, backed by **Firebase** for serverless authentication, database, and storage solutions.

## ✨ Key Features

### 🛍️ Customer Experience
- **Immersive Catalogue**: Browse products with dynamic filtering, categories, and search functionality.
- **Smart Cart System**: Persistent cart management with real-time stock checks.
- **Multi-language Support**: Full internationalization (i18n) for **English**, **French**, and **Arabic**, with auto-detection.
- **Responsive Design**: Mobile-first architecture ensuring a pixel-perfect experience across all devices.
- **Instant Receipts**: Automatic generation of downloadable PDF receipts for orders.

### 🛡️ Admin Dashboard
- **Real-time Analytics**: Dashboard with live metrics on orders, revenue, and customer growth.
- **Product Management**: Intuitive CRUD operations for inventory with **client-side image compression** to optimize storage and load times.
- **Order Processing**: sophisticated order workflow (Pending -> Validated -> Paid -> Delivered).
- **Stock Monitoring**: Alerts for low-stock items and visual indicators for inventory health.

## 🛠️ Technology Stack

| Category | Technologies |
|----------|--------------|
| **Frontend Core** | React 18, TypeScript, Vite |
| **Styling & UI** | Tailwind CSS, Shadcn UI, Lucide Icons |
| **Backend & DB** | Firebase (Firestore, Auth, Storage) |
| **State & Logic** | React Hooks, React Router DOM |
| **Utilities** | i18next (Localization), jsPDF (PDF Generation), Browser-Image-Compression |

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/tulip-boutique.git
   cd tulip-boutique
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   The project is configured to use environment variables for security. Ensure you have a `.env` file in the root directory with your Firebase credentials:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_bucket.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

## 🔐 Security & Best Practices

- **API Key Isolation**: All sensitive credentials and API keys are strictly isolated in environment variables, preventing exposure in the codebase.
- **Protected Routes**: Admin routes are secured via authentication guards, ensuring only authorized personnel access the dashboard.
- **Data Validation**: Strict typing with TypeScript interfaces guarantees data integrity across the application.

---

*Created with ❤️ by Wiam Creation*
