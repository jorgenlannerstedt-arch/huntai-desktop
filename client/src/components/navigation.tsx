import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { useSuccessfulShotNotifications } from "@/hooks/useSuccessfulShotNotifications";
import { useHuntingMode } from "@/contexts/HuntingModeContext";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useLocation, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Menu, X, ChevronDown, Settings, Shield, LogOut, Target, Users, Send, BarChart3, CheckCircle } from "lucide-react";
import Logo from "@/components/logo";
import HuntbaseLogo from '@assets/Figma/ Web Save date/images/Huntbase_liggande.svg';
import ShotDialog from "@/components/ShotDialog";
import { SuccessfulShotDialog } from "@/components/SuccessfulShotDialog";

export default function Navigation() {
  const { user } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [location] = useLocation();
  
  const { unreadCount, friendRequestCount } = useNotifications();
  const { unreadCount: successfulShotCount } = useSuccessfulShotNotifications();

  // Hunt invitation "Yes" responses count
  const { data: unreadYesCount, refetch: refetchYesCount } = useQuery<{ count: number }>({
    queryKey: ["/api/hunt-invitations/unread-yes-count"],
    refetchInterval: 30000, // Check every 30 seconds
    retry: false,
    enabled: !!user,
  });
  const { createShotSession } = useHuntingMode();
  const [shotDialogOpen, setShotDialogOpen] = useState(false);
  const [successfulShotDialogOpen, setSuccessfulShotDialogOpen] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  
  // Get user's current location
  const { latitude, longitude, error: locationError } = useGeolocation();

  // Check hunt eligibility based on location and invitations
  const huntEligibilityMutation = useMutation({
    mutationFn: async ({ lat, lng }: { lat: number; lng: number }) => {
      const response = await apiRequest("/api/check-hunt-eligibility", "POST", {
        latitude: lat,
        longitude: lng,
      });
      return await response.json();
    },
  });

  // Check eligibility when location is available
  useEffect(() => {
    if (user) {
      // Use actual location if available, otherwise use demo coordinates for testing
      const lat = latitude || 59.290707; // Bergvik hunting area coordinates
      const lng = longitude || 18.388554;
      huntEligibilityMutation.mutate({ lat, lng });
    }
  }, [latitude, longitude, user]);

  // Check for active hunt (for admin)
  const { data: activeHunt } = useQuery({
    queryKey: ["/api/active-hunt"],
    retry: false,
    enabled: !!user,
  });

  const isHuntcenterAdmin = user?.email === "jorgen.lannerstedt@gmail.com";
  const hasActiveHunt = !!activeHunt;
  const canConnectToHunt = huntEligibilityMutation.data?.canConnect || false;

  const handleShotFired = async () => {
    window.location.href = '/hunt-start';
  };

  // Auto-open successful shot dialog when there are unread notifications
  useEffect(() => {
    if (successfulShotCount > 0 && !successfulShotDialogOpen) {
      setSuccessfulShotDialogOpen(true);
    }
  }, [successfulShotCount, successfulShotDialogOpen]);

  // Function to check if a path is active
  const isActive = (path: string) => {
    if (path === "/" && location === "/") return true;
    if (path !== "/" && location.startsWith(path)) return true;
    return false;
  };

  // Handle click outside to close dropdown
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
    <>
      <nav className="bg-gradient-to-r from-forest to-emerald-800 shadow-xl backdrop-blur-sm sticky top-0 z-50 border-b border-emerald-700/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center flex-shrink-0">
              <a href="/" className="flex items-center hover:opacity-80 transition-opacity py-2 px-1">
                <div className="hidden md:block">
                  <img 
                    src={HuntbaseLogo} 
                    alt="HuntAi" 
                    className="h-12 w-auto object-contain"
                  />
                </div>
              </a>
            </div>
            
            {/* Desktop Navigation */}
            {user && (
              <div className="hidden md:flex items-center space-x-2 flex-1 justify-center ml-4">
                <a 
                  href="/"
                  className={`nav-btn text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-3 py-2 rounded-lg flex items-center font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                    isActive("/") 
                      ? "bg-white/35 border-white/40" 
                      : "hover:bg-white/35 hover:border-white/40"
                  }`}
                >
                  <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  Jaktminnen
                </a>
                <a 
                  href="/add-hunt"
                  onClick={() => {
                    // Open successful shot dialog if there are unread notifications
                    if (successfulShotCount > 0) {
                      setSuccessfulShotDialogOpen(true);
                    }
                  }}
                  className={`nav-btn text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-3 py-2 rounded-lg relative flex items-center font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                    isActive("/add-hunt") 
                      ? "bg-white/35 border-white/40" 
                      : "hover:bg-white/35 hover:border-white/40"
                  }`}
                >
                  <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span className="whitespace-nowrap">Nytt vilt</span>
                  {successfulShotCount > 0 && (
                    <Badge className="absolute -top-1 -right-1 bg-green-500 text-white text-xs h-5 w-5 flex items-center justify-center p-0 shadow-lg">
                      <CheckCircle className="w-3 h-3" />
                    </Badge>
                  )}
                </a>
                <a 
                  href="/properties"
                  className={`nav-btn text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-3 py-2 rounded-lg flex items-center font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                    isActive("/properties") 
                      ? "bg-white/35 border-white/40" 
                      : "hover:bg-white/35 hover:border-white/40"
                  }`}
                >
                  <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Jaktmarker
                </a>
                <a 
                  href="/hunt-invitations"
                  onClick={() => {
                    // Mark all responses as read when user clicks on Inbjudningar
                    if (unreadYesCount?.count && unreadYesCount.count > 0) {
                      apiRequest('/api/hunt-invitations/mark-all-responses-read', 'POST')
                        .then(() => refetchYesCount())
                        .catch(console.error);
                    }
                  }}
                  className={`nav-btn text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-3 py-2 rounded-lg relative flex items-center font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                    isActive("/hunt-invitations") 
                      ? "bg-white/35 border-white/40" 
                      : "hover:bg-white/35 hover:border-white/40"
                  }`}
                >
                  <Send className="w-4 h-4 mr-1.5" />
                  Inbjudningar
                  {unreadYesCount?.count && unreadYesCount.count > 0 && (
                    <Badge className="absolute -top-1 -right-1 bg-burnt-orange text-white text-xs h-5 w-5 flex items-center justify-center p-0 shadow-lg">
                      {unreadYesCount.count}
                    </Badge>
                  )}
                </a>
                <a 
                  href="/friends"
                  className={`nav-btn text-gray-700 hover:text-gray-900 transition-all duration-200 ease-out px-3 py-2 rounded-lg relative flex items-center font-semibold text-sm backdrop-blur-sm border border-white/10 ${
                    isActive("/friends") 
                      ? "bg-white/35 border-white/40" 
                      : "hover:bg-white/35 hover:border-white/40"
                  }`}
                >
                  <Users className="w-4 h-4 mr-1.5" />
                  Vänner
                  {friendRequestCount > 0 && (
                    <Badge className="absolute -top-1 -right-1 bg-burnt-orange text-white text-xs h-5 w-5 flex items-center justify-center p-0 shadow-lg">
                      {friendRequestCount}
                    </Badge>
                  )}
                </a>

                

                {/* Shot Fired Button - Show for admin with active hunt */}
                {(isHuntcenterAdmin && hasActiveHunt) && (
                  <Button
                    onClick={handleShotFired}
                    className="bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm px-3 py-2 rounded-lg flex items-center transition-all duration-200"
                  >
                    <Target className="h-4 w-4 mr-1.5" />
                    Jakt pågår
                  </Button>
                )}
              </div>
            )}
            
            {/* Desktop User Section */}
            {user && (
              <div className="hidden md:flex items-center space-x-3">
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                    className="flex items-center space-x-3 px-4 py-2 rounded-lg bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/35 transition-all duration-200 ease-out"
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
                      <p className="text-sm font-medium text-charcoal">
                        {(user as any)?.firstName && (user as any)?.lastName 
                          ? `${(user as any).firstName[0]}${(user as any).lastName[0]}` 
                          : (user as any)?.firstName?.[0] || (user as any)?.email?.[0]?.toUpperCase() || 'U'}
                      </p>
                    </div>
                    <ChevronDown className="h-4 w-4 text-charcoal/80" />
                  </button>
                  
                  {isUserDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                      <a 
                        href="/statistik"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                        onClick={() => setIsUserDropdownOpen(false)}
                      >
                        <BarChart3 className="w-4 h-4 mr-3" />
                        Statistik
                      </a>
                      <Link 
                        href="/inställningar"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                        onClick={() => setIsUserDropdownOpen(false)}
                      >
                        <Settings className="w-4 h-4 mr-3" />
                        Inställningar
                      </Link>
                      {isHuntcenterAdmin && (
                        <a 
                          href="/admin"
                          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                          onClick={() => setIsUserDropdownOpen(false)}
                        >
                          <Shield className="w-4 h-4 mr-3" />
                          Admin
                        </a>
                      )}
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
            )}
            
            {/* Mobile menu button */}
            <div className="md:hidden">
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-800 hover:text-gray-900 hover:bg-white/20 transition-all duration-200 p-2.5 rounded-lg backdrop-blur-sm border border-gray-300 hover:border-gray-400 bg-white/80"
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
              <div className="px-3 pt-4 pb-6 space-y-2 bg-white/95 backdrop-blur-sm border-t border-gray-200 shadow-lg">
                <a 
                  href="/"
                  className={`flex items-center text-gray-800 hover:text-gray-900 hover:bg-orange-50 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm border ${
                    isActive("/") 
                      ? "bg-orange-100 border-orange-200 text-orange-900" 
                      : "border-gray-200 hover:border-orange-300"
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  Jaktminnen
                </a>
                <a 
                  href="/nytt-vilt"
                  className={`flex items-center text-gray-800 hover:text-gray-900 hover:bg-orange-50 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm border ${
                    isActive("/nytt-vilt") 
                      ? "bg-orange-100 border-orange-200 text-orange-900" 
                      : "border-gray-200 hover:border-orange-300"
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Nytt vilt
                </a>
                <a 
                  href="/jaktmarker"
                  className={`flex items-center text-gray-800 hover:text-gray-900 hover:bg-orange-50 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm border ${
                    isActive("/jaktmarker") 
                      ? "bg-orange-100 border-orange-200 text-orange-900" 
                      : "border-gray-200 hover:border-orange-300"
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Jaktmarker
                </a>
                <a 
                  href="/jaktinbjudningar"
                  className={`flex items-center text-gray-800 hover:text-gray-900 hover:bg-orange-50 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm border ${
                    isActive("/jaktinbjudningar") 
                      ? "bg-orange-100 border-orange-200 text-orange-900" 
                      : "border-gray-200 hover:border-orange-300"
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Send className="w-4 h-4 mr-3" />
                  Jaktinbjudningar
                </a>
                <a 
                  href="/vanner"
                  className={`flex items-center text-gray-800 hover:text-gray-900 hover:bg-orange-50 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm border relative ${
                    isActive("/vanner") 
                      ? "bg-orange-100 border-orange-200 text-orange-900" 
                      : "border-gray-200 hover:border-orange-300"
                  }`}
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

                
                {/* Hunt Connection Button - Show when user can connect to hunt */}
                {canConnectToHunt && (
                  <a
                    href="/hunt-start"
                    className="bg-green-600 hover:bg-green-700 text-white font-semibold text-sm px-4 py-3 rounded-lg flex items-center transition-all duration-200 w-full justify-start"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Target className="h-4 w-4 mr-3" />
                    Anslut till jakt
                  </a>
                )}

                {/* Mobile Shot Fired Button - Show for admin in all modes, others only when hunt is active */}
                {(hasActiveHunt || isHuntcenterAdmin) && (
                  <Button
                    onClick={() => {
                      handleShotFired();
                      setIsMobileMenuOpen(false);
                    }}
                    className="bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm px-4 py-3 rounded-lg flex items-center transition-all duration-200 w-full justify-start"
                  >
                    <Target className="h-4 w-4 mr-3" />
                    Jakt pågår
                  </Button>
                )}
                
                {/* Mobile Profile and Settings */}
                <div className="border-t border-gray-200 pt-3 mt-3 space-y-2">
                  <div className="flex items-center px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 mb-2">
                    {(user as any)?.profileImageUrl ? (
                      <img 
                        src={(user as any).profileImageUrl} 
                        alt="Profile" 
                        className="h-10 w-10 rounded-full object-cover mr-3"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-gray-400 flex items-center justify-center mr-3">
                        <span className="text-white text-sm font-semibold">
                          {(user as any)?.firstName?.[0] || (user as any)?.email?.[0]?.toUpperCase() || 'U'}
                        </span>
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {(user as any)?.firstName && (user as any)?.lastName 
                          ? `${(user as any).firstName} ${(user as any).lastName}` 
                          : (user as any)?.firstName || (user as any)?.email || 'User'}
                      </p>
                    </div>
                  </div>
                  
                  <a 
                    href="/statistik"
                    className={`flex items-center text-gray-800 hover:text-gray-900 hover:bg-orange-50 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm border ${
                      isActive("/statistik") 
                        ? "bg-orange-100 border-orange-200 text-orange-900" 
                        : "border-gray-200 hover:border-orange-300"
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <BarChart3 className="w-4 h-4 mr-3" />
                    Statistik
                  </a>
                  
                  <Link 
                    href="/inställningar"
                    className={`flex items-center text-gray-800 hover:text-gray-900 hover:bg-orange-50 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm border ${
                      isActive("/inställningar") 
                        ? "bg-orange-100 border-orange-200 text-orange-900" 
                        : "border-gray-200 hover:border-orange-300"
                    }`}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Settings className="w-4 h-4 mr-3" />
                    Inställningar
                  </Link>
                  
                  {isHuntcenterAdmin && (
                    <a 
                      href="/admin"
                      className={`flex items-center text-gray-800 hover:text-gray-900 hover:bg-orange-50 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm border ${
                        isActive("/admin") 
                          ? "bg-orange-100 border-orange-200 text-orange-900" 
                          : "border-gray-200 hover:border-orange-300"
                      }`}
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <Shield className="w-4 h-4 mr-3" />
                      Admin
                    </a>
                  )}
                  
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      window.location.href = '/api/logout';
                    }}
                    className="flex items-center w-full text-left text-red-600 hover:text-red-700 hover:bg-red-50 transition-all duration-200 ease-out px-4 py-3 rounded-lg font-semibold text-sm border border-gray-200 hover:border-red-300"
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
      
      <ShotDialog 
        isOpen={shotDialogOpen} 
        onClose={() => setShotDialogOpen(false)}
        sessionId={currentSessionId || undefined}
      />
      
      <SuccessfulShotDialog 
        open={successfulShotDialogOpen}
        onOpenChange={setSuccessfulShotDialogOpen}
      />
    </>
  );
}