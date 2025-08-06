# SmartCloset AI

A mobile-first personal digital wardrobe assistant that enables users to catalog their clothing items with interactive 3D models, generate AI-powered outfit suggestions, and plan their daily attire.

## Project Setup

This project was initialized with Vite + React + TypeScript and includes the following key technologies:

### Tech Stack
- **Frontend Framework**: React 19 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS v4 with custom design system
- **State Management**: Zustand
- **Routing**: React Router DOM
- **Animations**: Framer Motion
- **Fonts**: Inter (body text) and Playfair Display (headings)

### Design System
The application follows an H&M-inspired minimal aesthetic with:
- **Primary Color**: #111111 (Deep Black)
- **Secondary Color**: #666666 (Medium Gray)
- **Background**: #FAFAFA (Light Gray)
- **Accent**: #D5BDAF (Warm Beige)
- **Border**: #E0E0E0 (Light Border)

### Project Structure
```
src/
├── components/
│   ├── ui/           # Reusable UI components
│   ├── wardrobe/     # Wardrobe-specific components
│   ├── outfit/       # Outfit-related components
│   ├── 3d/           # 3D visualization components
│   └── auth/         # Authentication components
├── services/
│   ├── api/          # API service modules
│   └── auth/         # Authentication services
├── stores/           # Zustand state management
├── utils/            # Utility functions
├── types/            # TypeScript type definitions
├── hooks/            # Custom React hooks
└── pages/            # Page components for routing
```

## Development

### Prerequisites
- Node.js (v18 or higher)
- npm

### Installation
```bash
cd smart-closet-ai
npm install
```

### Development Server
```bash
npm run dev
```

### Build for Production
```bash
npm run build
```

### Preview Production Build
```bash
npm run preview
```

## Features (Planned)

### Core Features
- 📱 Mobile-first responsive design
- 🔐 Authentication (custom + Google OAuth)
- 👕 Digital wardrobe management with 3D models
- 🤖 AI-powered outfit recommendations
- 📅 Outfit planning and calendar integration
- 📊 Wardrobe analytics and insights

### Technical Features
- 🎨 Custom Tailwind CSS design system
- 🎭 Smooth animations with Framer Motion
- 🗃️ Efficient state management with Zustand
- 📱 Touch-optimized 3D model viewer
- 🔄 Background image processing
- 🧠 AI integration for auto-tagging

## Current Status

✅ **Task 1 Complete**: Project foundation and development environment
- React TypeScript project with Vite initialized
- Tailwind CSS configured with custom design system
- Project structure organized with component folders
- Essential dependencies installed (React Router, Zustand, Framer Motion)
- Basic routing and placeholder pages created
- Build system verified and working

## Next Steps

The next tasks will involve:
1. Setting up authentication system
2. Configuring database models and MongoDB connection
3. Building core wardrobe management functionality
4. Integrating AI-powered features
5. Implementing 3D visualization

## Requirements Addressed

This setup addresses the following requirements:
- **Requirement 7.1**: Mobile-first responsive interface with touch-optimized design
- **Requirement 7.4**: Mobile-friendly navigation patterns and design principles