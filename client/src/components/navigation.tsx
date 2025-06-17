import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Menu, X, ChevronDown, Settings, Shield, LogOut } from "lucide-react";
import Logo from "@/components/logo";

export default function Navigation() {
  const { user } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [location] = useLocation();
  
  const { unreadCount, messageCount, friendRequestCount } = useNotifications();

  // Function to check if a path is active
  const isActive = (path: string) => {
    if (path === "/" && location === "/") return true;
    if (path !== "/" && location.startsWith(path)) return true;
    return false;
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsUserDropdownOpen(false);
      }
    }

    if (isUserDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isUserDropdownOpen]);

  return (
    <nav className="bg-gradient-to-r from-forest to-emerald-800 shadow-xl backdrop-blur-sm sticky top-0 z-50 border-b border-emerald-700/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <a href="/" className="flex items-center hover:opacity-80 transition-opacity py-2 px-1">
              <Logo size="medium" className="mr-3" />
              <span className="text-black font-bold text-xl flex items-center" style={{marginTop: '2px'}}>Huntbook</span>
            </a>
          </div>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-4 flex-1 justify-center">
            <a 
              href="/"
              className={`nav-btn text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-4 py-2 rounded-lg flex items-center font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                isActive("/") 
                  ? "bg-white/35 border-white/40" 
                  : "hover:bg-white/35 hover:border-white/40"
              }`}
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Jaktminnen
            </a>
            <a 
              href="/add-hunt"
              className={`nav-btn text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-4 py-2 rounded-lg flex items-center font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                isActive("/add-hunt") 
                  ? "bg-white/35 border-white/40" 
                  : "hover:bg-white/35 hover:border-white/40"
              }`}
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span className="whitespace-nowrap">Nytt vilt</span>
            </a>
            <a 
              href="/friends"
              className={`nav-btn text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-4 py-2 rounded-lg relative flex items-center font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                isActive("/friends") 
                  ? "bg-white/35 border-white/40" 
                  : "hover:bg-white/35 hover:border-white/40"
              }`}
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
              className={`nav-btn text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-4 py-2 rounded-lg flex items-center font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                isActive("/properties") 
                  ? "bg-white/35 border-white/40" 
                  : "hover:bg-white/35 hover:border-white/40"
              }`}
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Jaktmark
            </a>
            
            {/* Messages indicator */}
            <a 
              href="/messages"
              className={`nav-btn text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-4 py-2 rounded-lg relative flex items-center font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                isActive("/messages") 
                  ? "bg-white/35 border-white/40" 
                  : "hover:bg-white/35 hover:border-white/40"
              }`}
              title="Meddelanden"
            >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                Meddelanden
                {messageCount > 0 && (
                  <Badge className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs h-5 w-5 flex items-center justify-center p-0 shadow-lg">
                    {messageCount}
                  </Badge>
                )}
              </a>
            
          </div>
          
          {/* Desktop User Section */}
          <div className="hidden md:flex items-center space-x-3">
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                className="flex items-center space-x-3 px-4 py-2 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/35 transition-all duration-200 ease-out"
              >
                {user?.profileImageUrl ? (
                  <img 
                    src={user.profileImageUrl} 
                    alt="Profile" 
                    className="h-8 w-8 rounded-full object-cover ring-2 ring-white/30"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-burnt-orange to-hunter flex items-center justify-center text-white font-bold text-sm ring-2 ring-white/30">
                    {user?.firstName?.[0] || user?.email?.[0] || '?'}
                  </div>
                )}
                <span className="text-gray-700 font-semibold text-sm truncate max-w-32">
                  {user?.firstName && user?.lastName 
                    ? `${user.firstName} ${user.lastName}` 
                    : user?.email || 'Hunter'
                  }
                </span>
                <ChevronDown className={`w-4 h-4 text-gray-700 transition-transform duration-200 ${isUserDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* User Dropdown */}
              {isUserDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-48 rounded-lg bg-white shadow-xl border border-gray-200 py-2 z-50">
                  <a 
                    href="/settings"
                    className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                    onClick={() => setIsUserDropdownOpen(false)}
                  >
                    <Settings className="w-4 h-4 mr-3" />
                    Inställningar
                  </a>
                  <a 
                    href="/admin"
                    className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                    onClick={() => setIsUserDropdownOpen(false)}
                  >
                    <Shield className="w-4 h-4 mr-3" />
                    Admin
                  </a>
                  <hr className="my-2 border-gray-200" />
                  <button
                    onClick={() => {
                      setIsUserDropdownOpen(false);
                      window.location.href = '/api/logout';
                    }}
                    className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut className="w-4 h-4 mr-3" />
                    Logga ut
                  </button>
                </div>
              )}
            </div>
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
            <div className="px-3 pt-4 pb-6 space-y-2 bg-gradient-to-b from-emerald-800 to-forest border-t border-white/10 backdrop-blur-sm">
              <a 
                href="/"
                className={`flex items-center text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                  isActive("/") 
                    ? "bg-white/35 border-white/40" 
                    : "hover:bg-white/35 hover:border-white/40"
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                Jaktminnen
              </a>
              <a 
                href="/add-hunt"
                className="flex items-center text-gray-700 hover:text-gray-900 hover:bg-white/35 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm backdrop-blur-sm border border-white/10 hover:border-white/40"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Nytt vilt
              </a>
              <a 
                href="/friends"
                className="flex items-center text-gray-700 hover:text-gray-900 hover:bg-white/35 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm backdrop-blur-sm border border-white/10 hover:border-white/40 relative"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                Vänner
                {friendRequestCount > 0 && (
                  <Badge className="ml-auto bg-burnt-orange text-white text-xs h-5 w-5 flex items-center justify-center p-0 shadow-lg">
                    {friendRequestCount}
                  </Badge>
                )}
              </a>
              <a 
                href="/properties"
                className="flex items-center text-gray-700 hover:text-gray-900 hover:bg-white/35 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm backdrop-blur-sm border border-white/10 hover:border-white/40"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Jaktmark
              </a>
              
              {/* Messages */}
              <button
                className="flex items-center w-full text-gray-700 hover:text-gray-900 hover:bg-white/35 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm backdrop-blur-sm border border-white/10 hover:border-white/40 relative"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                Meddelanden
                {messageCount > 0 && (
                  <Badge className="ml-auto bg-blue-500 text-white text-xs h-5 w-5 flex items-center justify-center p-0 shadow-lg">
                    {messageCount}
                  </Badge>
                )}
              </button>
              
              {/* Mobile Profile and Settings */}
              <div className="border-t border-white/10 pt-3 mt-3 space-y-2">
                <div className="flex items-center px-3 py-2 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 mb-2">
                  {user?.profileImageUrl ? (
                    <img 
                      src={user.profileImageUrl} 
                      alt="Profile" 
                      className="h-8 w-8 rounded-full object-cover ring-2 ring-white/30"
                    />
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-burnt-orange to-hunter flex items-center justify-center text-white font-bold text-sm ring-2 ring-white/30">
                      {user?.firstName?.[0] || user?.email?.[0] || '?'}
                    </div>
                  )}
                  <div className="ml-3 min-w-0 flex-1">
                    <div className="text-gray-700 font-medium text-sm truncate">
                      {user?.firstName && user?.lastName 
                        ? `${user.firstName} ${user.lastName}` 
                        : user?.email || 'Hunter'
                      }
                    </div>
                  </div>
                </div>
                
                <a 
                  href="/settings"
                  className="flex items-center text-gray-700 hover:text-gray-900 hover:bg-white/10 transition-all duration-200 px-4 py-3 rounded-lg font-medium text-sm backdrop-blur-sm border border-white/10 hover:border-white/20"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Settings className="w-4 h-4 mr-3" />
                  Inställningar
                </a>
                
                <a 
                  href="/admin"
                  className="flex items-center text-gray-700 hover:text-gray-900 hover:bg-yellow-500/20 transition-all duration-200 px-4 py-3 rounded-lg font-medium text-sm backdrop-blur-sm border border-yellow-500/20 hover:border-yellow-500/40"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Shield className="w-4 h-4 mr-3" />
                  Admin
                </a>
                
                <button
                  className="flex items-center w-full text-red-400 hover:text-red-300 hover:bg-red-500/20 transition-all duration-200 px-4 py-3 rounded-lg font-medium text-sm backdrop-blur-sm border border-red-500/20 hover:border-red-500/40"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    window.location.href = '/api/logout';
                  }}
                >
                  <LogOut className="w-4 h-4 mr-3" />
                  Logga ut
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}