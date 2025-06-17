import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { useHuntingMode } from "@/contexts/HuntingModeContext";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Menu, X, ChevronDown, Settings, Shield, LogOut, Target, Users, MapPin, Plus, Home } from "lucide-react";
import Logo from "@/components/logo";
import ShotDialog from "@/components/ShotDialog";

export default function Navigation() {
  const { user } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [location] = useLocation();
  
  const { unreadCount, friendRequestCount } = useNotifications();
  const { createShotSession } = useHuntingMode();
  const [shotDialogOpen, setShotDialogOpen] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  const handleShotFired = async () => {
    console.log('handleShotFired called');
    try {
      const sessionId = await createShotSession();
      console.log('Shot session created:', sessionId);
      setCurrentSessionId(sessionId);
      setShotDialogOpen(true);
    } catch (error) {
      console.error('Error creating shot session:', error);
    }
  };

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

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <>
      <nav className="sticky top-0 z-50 bg-gradient-to-r from-orange-600 via-orange-700 to-orange-800 backdrop-blur-sm border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <div className="flex items-center">
              <a href="/" className="flex items-center space-x-3">
                <Logo className="h-8 w-8" />
                <span className="text-white font-bold text-xl tracking-tight">Huntbook</span>
              </a>
            </div>

            {/* Desktop Navigation */}
            {user && (
              <div className="hidden md:flex items-center space-x-1">
                <a 
                  href="/"
                  className={`nav-btn text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-4 py-2 rounded-lg flex items-center font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                    isActive("/") 
                      ? "bg-white/35 border-white/40" 
                      : "hover:bg-white/35 hover:border-white/40"
                  }`}
                >
                  <Home className="w-4 h-4 mr-2" />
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
                  <Plus className="w-4 h-4 mr-2" />
                  <span className="whitespace-nowrap">Nytt vilt</span>
                </a>
                <a 
                  href="/properties"
                  className={`nav-btn text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-4 py-2 rounded-lg flex items-center font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                    isActive("/properties") 
                      ? "bg-white/35 border-white/40" 
                      : "hover:bg-white/35 hover:border-white/40"
                  }`}
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  Jaktmark
                </a>
                <a 
                  href="/friends"
                  className={`nav-btn text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-4 py-2 rounded-lg relative flex items-center font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                    isActive("/friends") 
                      ? "bg-white/35 border-white/40" 
                      : "hover:bg-white/35 hover:border-white/40"
                  }`}
                >
                  <Users className="w-4 h-4 mr-2" />
                  Vänner
                  {friendRequestCount > 0 && (
                    <Badge className="absolute -top-1 -right-1 bg-burnt-orange text-white text-xs h-5 w-5 flex items-center justify-center p-0 shadow-lg">
                      {friendRequestCount}
                    </Badge>
                  )}
                </a>
                
                {/* Shot Fired Button */}
                <Button
                  onClick={handleShotFired}
                  className="bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm px-4 py-2 rounded-lg flex items-center transition-all duration-200"
                >
                  <Target className="h-4 w-4 mr-2" />
                  Skott avlossat
                </Button>
              </div>
            )}

            {/* User Profile and Mobile Menu Button */}
            <div className="flex items-center space-x-3">
              {user && (
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                    className="flex items-center space-x-2 text-white hover:text-white/80 transition-colors duration-200 px-3 py-2 rounded-lg hover:bg-white/10"
                  >
                    {(user as any)?.profileImageUrl ? (
                      <img 
                        src={(user as any).profileImageUrl} 
                        alt="Profile" 
                        className="h-8 w-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="h-8 w-8 rounded-full bg-forest/60 flex items-center justify-center">
                        <span className="text-white text-sm font-semibold">
                          {(user as any)?.firstName?.[0] || (user as any)?.email?.[0]?.toUpperCase() || 'U'}
                        </span>
                      </div>
                    )}
                    <div className="text-left">
                      <p className="text-sm font-medium text-white">
                        {(user as any)?.firstName && (user as any)?.lastName 
                          ? `${(user as any).firstName} ${(user as any).lastName}` 
                          : (user as any)?.firstName || (user as any)?.email || 'User'}
                      </p>
                    </div>
                    <ChevronDown className="h-4 w-4 text-white/80" />
                  </button>
                  
                  {isUserDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                      <a 
                        href="/settings"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                        onClick={() => setIsUserDropdownOpen(false)}
                      >
                        <Settings className="w-4 h-4 mr-3" />
                        Inställningar
                      </a>
                      <a 
                        href="/admin"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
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
              )}

              {/* Mobile menu button */}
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
          {isMobileMenuOpen && user && (
            <div className="md:hidden">
              <div className="px-3 pt-4 pb-6 space-y-2 bg-gradient-to-b from-orange-700 to-orange-800 border-t border-white/10 backdrop-blur-sm">
                <a 
                  href="/"
                  className="flex items-center text-gray-700 hover:text-gray-900 hover:bg-white/35 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm backdrop-blur-sm border border-white/10 hover:border-white/40"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Home className="w-4 h-4 mr-3" />
                  Jaktminnen
                </a>
                <a 
                  href="/add-hunt"
                  className="flex items-center text-gray-700 hover:text-gray-900 hover:bg-white/35 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm backdrop-blur-sm border border-white/10 hover:border-white/40"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Plus className="w-4 h-4 mr-3" />
                  Nytt vilt
                </a>
                <a 
                  href="/properties"
                  className="flex items-center text-gray-700 hover:text-gray-900 hover:bg-white/35 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm backdrop-blur-sm border border-white/10 hover:border-white/40"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <MapPin className="w-4 h-4 mr-3" />
                  Jaktmark
                </a>
                <a 
                  href="/friends"
                  className="flex items-center text-gray-700 hover:text-gray-900 hover:bg-white/35 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm backdrop-blur-sm border border-white/10 hover:border-white/40 relative"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Users className="w-4 h-4 mr-3" />
                  Vänner
                  {friendRequestCount > 0 && (
                    <Badge className="ml-auto bg-burnt-orange text-white text-xs h-5 w-5 flex items-center justify-center p-0 shadow-lg">
                      {friendRequestCount}
                    </Badge>
                  )}
                </a>
                
                {/* Mobile Shot Fired Button */}
                <Button
                  onClick={() => {
                    handleShotFired();
                    setIsMobileMenuOpen(false);
                  }}
                  className="bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm px-4 py-3 rounded-lg flex items-center transition-all duration-200 w-full justify-start"
                >
                  <Target className="h-4 w-4 mr-3" />
                  Skott avlossat
                </Button>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Shot Dialog */}
      <ShotDialog
        isOpen={shotDialogOpen}
        onClose={() => setShotDialogOpen(false)}
        sessionId={currentSessionId}
      />
    </>
  );
}