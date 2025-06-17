import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Menu, X } from "lucide-react";
import Logo from "@/components/logo";

export default function Navigation() {
  const { user } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const { unreadCount, messageCount, friendRequestCount } = useNotifications();

  return (
    <nav className="bg-gradient-to-r from-forest to-emerald-800 shadow-xl backdrop-blur-sm sticky top-0 z-50 border-b border-emerald-700/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center">
            <a href="/" className="flex items-center hover:opacity-80 transition-opacity py-4 px-2">
              <Logo size="medium" className="mr-4" />
              <span className="text-white font-bold text-2xl flex items-center">Huntbook</span>
            </a>
          </div>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-3 flex-1 justify-center">
            <a 
              href="/"
              className="nav-btn text-white hover:text-white hover:bg-white/10 transition-all duration-200 px-5 py-3 rounded-lg flex items-center font-semibold text-base backdrop-blur-sm border border-white/10 hover:border-white/20"
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Jaktminnen
            </a>
            <a 
              href="/add-hunt"
              className="nav-btn text-white hover:text-white hover:bg-burnt-orange/20 transition-all duration-200 px-5 py-3 rounded-lg flex items-center font-semibold text-base backdrop-blur-sm border border-burnt-orange/20 hover:border-burnt-orange/40"
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span className="whitespace-nowrap">Nytt vilt</span>
            </a>
            <a 
              href="/friends"
              className="nav-btn text-white hover:text-white hover:bg-white/10 transition-all duration-200 px-5 py-3 rounded-lg relative flex items-center font-semibold text-base backdrop-blur-sm border border-white/10 hover:border-white/20"
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              Vänner
              {friendRequestCount > 0 && (
                <Badge className="absolute -top-1 -right-1 bg-burnt-orange text-white text-xs h-5 w-5 flex items-center justify-center p-0 shadow-lg">
                  {friendRequestCount}
                </Badge>
              )}
            </a>
            <a 
              href="/properties"
              className="nav-btn text-white hover:text-white hover:bg-white/10 transition-all duration-200 px-5 py-3 rounded-lg flex items-center font-semibold text-base backdrop-blur-sm border border-white/10 hover:border-white/20"
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Jaktmark
            </a>
            
            {/* Messages indicator */}
            <div className="relative">
              <button 
                className="nav-btn text-white hover:text-white hover:bg-white/10 transition-all duration-200 px-5 py-3 rounded-lg flex items-center font-semibold text-base backdrop-blur-sm border border-white/10 hover:border-white/20"
                title="Meddelanden"
              >
                <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                Meddelanden
                {messageCount > 0 && (
                  <Badge className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs h-5 w-5 flex items-center justify-center p-0 shadow-lg">
                    {messageCount}
                  </Badge>
                )}
              </button>
            </div>
            
            <a 
              href="/settings"
              className="nav-btn text-white hover:text-white hover:bg-white/10 transition-all duration-200 px-5 py-3 rounded-lg flex items-center font-semibold text-base backdrop-blur-sm border border-white/10 hover:border-white/20"
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Inställningar
            </a>
            <a 
              href="/admin"
              className="nav-btn text-white hover:text-white hover:bg-yellow-500/20 transition-all duration-200 px-5 py-3 rounded-lg flex items-center font-semibold text-base backdrop-blur-sm border border-yellow-500/20 hover:border-yellow-500/40"
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Admin
            </a>
            
          </div>
          
          {/* Desktop User Section */}
          <div className="hidden md:flex items-center space-x-3">
            <div className="flex items-center space-x-3 px-4 py-2 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20">
              {user?.profileImageUrl ? (
                <img 
                  src={user.profileImageUrl} 
                  alt="Profile" 
                  className="h-9 w-9 rounded-full object-cover ring-2 ring-white/30"
                />
              ) : (
                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-burnt-orange to-hunter flex items-center justify-center text-white font-bold text-sm ring-2 ring-white/30">
                  {user?.firstName?.[0] || user?.email?.[0] || '?'}
                </div>
              )}
              <span className="text-white font-medium truncate max-w-32">
                {user?.firstName && user?.lastName 
                  ? `${user.firstName} ${user.lastName}` 
                  : user?.email || 'Hunter'
                }
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-white/90 hover:text-white hover:bg-red-500/20 transition-all duration-200 p-2.5 rounded-lg backdrop-blur-sm border border-red-500/20 hover:border-red-500/40"
              onClick={() => window.location.href = '/api/logout'}
              title="Logga ut"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </Button>
          </div>
          
          {/* Mobile menu button */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="sm"
              className="text-white/90 hover:text-white hover:bg-white/10 transition-all duration-200 p-2.5 rounded-lg backdrop-blur-sm border border-white/10 hover:border-white/20"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden">
            <div className="px-4 pt-6 pb-8 space-y-3 bg-gradient-to-b from-emerald-800 to-forest border-t border-white/10 backdrop-blur-sm">
              <a 
                href="/"
                className="flex items-center text-white hover:text-white hover:bg-white/10 transition-all duration-200 px-5 py-4 rounded-lg font-semibold text-lg backdrop-blur-sm border border-white/10 hover:border-white/20"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg className="w-6 h-6 mr-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                Jaktminnen
              </a>
              <a 
                href="/add-hunt"
                className="flex items-center text-white hover:text-white hover:bg-burnt-orange/20 transition-all duration-200 px-5 py-4 rounded-lg font-semibold text-lg backdrop-blur-sm border border-burnt-orange/20 hover:border-burnt-orange/40"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg className="w-6 h-6 mr-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Nytt vilt
              </a>
              <a 
                href="/friends"
                className="flex items-center text-white hover:text-white hover:bg-white/10 transition-all duration-200 px-5 py-4 rounded-lg font-semibold text-lg backdrop-blur-sm border border-white/10 hover:border-white/20 relative"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg className="w-6 h-6 mr-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                Vänner
                {friendRequestCount > 0 && (
                  <Badge className="ml-auto bg-burnt-orange text-white text-xs h-6 w-6 flex items-center justify-center p-0 shadow-lg">
                    {friendRequestCount}
                  </Badge>
                )}
              </a>
              <a 
                href="/properties"
                className="flex items-center text-white hover:text-white hover:bg-white/10 transition-all duration-200 px-5 py-4 rounded-lg font-semibold text-lg backdrop-blur-sm border border-white/10 hover:border-white/20"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg className="w-6 h-6 mr-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Jaktmark
              </a>
              <a 
                href="/settings"
                className="flex items-center text-white hover:text-white hover:bg-white/10 transition-all duration-200 px-5 py-4 rounded-lg font-semibold text-lg backdrop-blur-sm border border-white/10 hover:border-white/20"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg className="w-6 h-6 mr-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Inställningar
              </a>
              <a 
                href="/admin"
                className="flex items-center text-white hover:text-white hover:bg-yellow-500/20 transition-all duration-200 px-5 py-4 rounded-lg font-semibold text-lg backdrop-blur-sm border border-yellow-500/20 hover:border-yellow-500/40"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg className="w-6 h-6 mr-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                Admin
              </a>
              
              {/* Mobile Profile */}
              <div className="border-t border-white/10 pt-4 mt-4">
                <div className="flex items-center px-4 py-3 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 mb-3">
                  {user?.profileImageUrl ? (
                    <img 
                      src={user.profileImageUrl} 
                      alt="Profile" 
                      className="h-10 w-10 rounded-full object-cover ring-2 ring-white/30"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-gradient-to-br from-burnt-orange to-hunter flex items-center justify-center text-white font-bold ring-2 ring-white/30">
                      {user?.firstName?.[0] || user?.email?.[0] || '?'}
                    </div>
                  )}
                  <div className="ml-3 min-w-0 flex-1">
                    <div className="text-white font-medium truncate">
                      {user?.firstName && user?.lastName 
                        ? `${user.firstName} ${user.lastName}` 
                        : user?.email || 'Hunter'
                      }
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-white/90 hover:text-white hover:bg-red-500/20 transition-all duration-200 px-4 py-3 rounded-lg backdrop-blur-sm border border-red-500/20 hover:border-red-500/40 justify-center"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    window.location.href = '/api/logout';
                  }}
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  Logga ut
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}