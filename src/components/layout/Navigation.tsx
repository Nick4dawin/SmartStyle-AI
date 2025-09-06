import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../ui/Button';

export const Navigation: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="bg-white shadow-sm border-b border-border sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-md">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-8">
            <Link to="/dashboard" className="flex items-center">
              <h1 className="font-heading text-xl font-semibold text-primary">
                SmartCloset AI
              </h1>
            </Link>
            
            <nav className="hidden md:flex items-center gap-6">
              <Link
                to="/dashboard"
                className={`text-sm font-medium transition-colors duration-200 ${
                  isActive('/dashboard')
                    ? 'text-primary border-b-2 border-accent pb-4 -mb-4'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                Dashboard
              </Link>
              <Link
                to="/wardrobe"
                className={`text-sm font-medium transition-colors duration-200 ${
                  isActive('/wardrobe')
                    ? 'text-primary border-b-2 border-accent pb-4 -mb-4'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                Wardrobe
              </Link>
              <Link
                to="/outfits"
                className={`text-sm font-medium transition-colors duration-200 ${
                  isActive('/outfits')
                    ? 'text-primary border-b-2 border-accent pb-4 -mb-4'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                Outfits
              </Link>
              <Link
                to="/ai-recommendations"
                className={`text-sm font-medium transition-colors duration-200 ${
                  isActive('/ai-recommendations')
                    ? 'text-primary border-b-2 border-accent pb-4 -mb-4'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                AI Style
              </Link>
            </nav>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2">
              {user?.profile.avatar && (
                <img
                  src={user.profile.avatar}
                  alt={user.profile.name}
                  className="w-8 h-8 rounded-full"
                />
              )}
              <span className="text-sm font-medium text-primary">
                {user?.profile.name}
              </span>
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={logout}
            >
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};