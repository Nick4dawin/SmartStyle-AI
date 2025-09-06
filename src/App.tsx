import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthPage } from './pages/AuthPage';
import { LandingPage } from './pages/LandingPage';
import { HomePage } from './pages/HomePage';
import { WardrobePage } from './pages/WardrobePage';
import { OutfitsPage } from './pages/OutfitsPage';
import { AIRecommendationsPage } from './pages/AIRecommendationsPage';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { PublicRoute } from './components/auth/PublicRoute';
import { FloatingAddButton } from './components/layout/FloatingAddButton';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-background">
        <Routes>
          {/* Public routes */}
          <Route 
            path="/" 
            element={
              <PublicRoute>
                <LandingPage />
              </PublicRoute>
            } 
          />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/auth/callback" element={<AuthPage />} />
          <Route path="/auth/error" element={<AuthPage />} />
          
          {/* Protected routes */}
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/wardrobe" 
            element={
              <ProtectedRoute>
                <WardrobePage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/outfits" 
            element={
              <ProtectedRoute>
                <OutfitsPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/ai-recommendations" 
            element={
              <ProtectedRoute>
                <AIRecommendationsPage />
              </ProtectedRoute>
            } 
          />
          
          {/* Catch all route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        
        <FloatingAddButton />
      </div>
    </Router>
  );
}

export default App;