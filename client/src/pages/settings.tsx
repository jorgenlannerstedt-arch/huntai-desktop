import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import Navigation from "@/components/navigation";
import ProfileImageUpload from "@/components/profile-image-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Check, X } from "lucide-react";
import { COUNTRIES } from "@shared/schema";
import BackButton from "@/components/back-button";
import Logo from "@/components/logo";


export default function Settings() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [username, setUsername] = useState((user as any)?.username || "");
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [selectedCountry, setSelectedCountry] = useState((user as any)?.country || "");
  const [email, setEmail] = useState((user as any)?.email || "");
  const [emailValid, setEmailValid] = useState<boolean>(true);
  const [phone, setPhone] = useState((user as any)?.phone || "");
  const [phoneValid, setPhoneValid] = useState<boolean>(true);

  // Update selectedCountry and email when user data changes
  useEffect(() => {
    if (user && (user as any).country) {
      setSelectedCountry((user as any).country);
    }
    if (user && (user as any).email) {
      setEmail((user as any).email);
    }
    if (user && (user as any).phone) {
      setPhone((user as any).phone);
    }
  }, [user]);

  // Check username availability with debouncing
  const checkUsernameAvailability = async (usernameToCheck: string) => {
    if (!usernameToCheck || usernameToCheck === (user as any)?.username) {
      setUsernameAvailable(null);
      return;
    }
    
    setCheckingUsername(true);
    try {
      const response = await fetch(`/api/user/check-username/${usernameToCheck}`);
      const data = await response.json();
      setUsernameAvailable(data.available);
    } catch (error) {
      setUsernameAvailable(false);
    } finally {
      setCheckingUsername(false);
    }
  };

  const updateProfileMutation = useMutation({
    mutationFn: async (updates: { username?: string; country?: string; email?: string; phone?: string }) => {
      return await apiRequest("/api/auth/profile/update", "POST", updates);
    },
    onSuccess: (data) => {
      toast({
        title: "Profil uppdaterad",
        description: "Dina inställningar har sparats framgångsrikt.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setUsernameAvailable(null);
      // Update local state to reflect the saved data
      if (data.username) setUsername(data.username);
      if (data.country) setSelectedCountry(data.country);
      if (data.email) setEmail(data.email);
      if (data.phone) setPhone(data.phone);
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error.message || "Kunde inte uppdatera användarnamnet.",
        variant: "destructive",
      });
    },
  });

  const testEmailMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/test-email", "POST", { 
        email: (user as any)?.email,
        name: (user as any)?.firstName || 'Test User'
      });
    },
    onSuccess: (data: any) => {
      toast({
        title: data.success ? "Test e-post skickad" : "E-posttest misslyckades",
        description: data.success 
          ? `E-post skickad till ${data.testEmail}. Kontrollera din inkorg och skräppost inom 5 minuter.`
          : "Kunde inte skicka test e-post. Kontrollera loggarna för mer information.",
        variant: data.success ? "default" : "destructive",
      });
    },
    onError: (error: any) => {
      toast({
        title: "E-posttest misslyckades",
        description: error.message || "Kunde inte skicka test e-post",
        variant: "destructive",
      });
    }
  });

  const handleUsernameChange = (value: string) => {
    setUsername(value);
    // Debounce username check
    setTimeout(() => {
      checkUsernameAvailability(value);
    }, 500);
  };

  const handleSaveUsername = () => {
    if (username && username !== (user as any)?.username && usernameAvailable) {
      updateProfileMutation.mutate({ username });
    }
  };

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setEmailValid(validateEmail(value));
  };

  const handleSaveEmail = () => {
    if (!email || !emailValid) return;
    updateProfileMutation.mutate({ email });
  };

  const validatePhone = (phone: string) => {
    // Swedish phone number validation - allows various formats
    const phoneRegex = /^[\+]?[0-9\s\-\(\)]{7,15}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  };

  const handlePhoneChange = (value: string) => {
    setPhone(value);
    setPhoneValid(validatePhone(value));
  };

  const handleSavePhone = () => {
    if (!phone || !phoneValid) return;
    updateProfileMutation.mutate({ phone });
  };

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Obehörig",
        description: "Du är utloggad. Loggar in igen...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading || !isAuthenticated) {
    return null;
  }

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundColor: '#f8fafc',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Overlay for better readability */}
      <div className="absolute inset-0 bg-sage/90"></div>
      <div className="relative z-10">
        <Navigation />
        
        <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <BackButton text="Tillbaka" onClick={() => window.location.href = "/"} className="text-orange-600 hover:text-orange-700 flex items-center mb-4" />
          <h1 className="text-3xl font-bold text-charcoal mb-2">Inställningar</h1>
          <p className="text-gray-600">Anpassa din Huntbase-upplevelse</p>
        </div>

        {/* Display User's Real Name */}
        <div className="mb-8">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-charcoal mb-2">Ditt namn</h2>
            <p className="text-2xl font-bold text-charcoal">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-gray-600 text-sm mt-1">{user?.email}</p>
          </div>
        </div>

        {/* Edit Email Address */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-charcoal mb-4">E-postadress</h2>
          <div className="bg-white rounded-xl shadow-lg p-6 space-y-4">
            <div>
              <Label htmlFor="email">Din e-postadress</Label>
              <div className="relative">
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  placeholder="din@email.com"
                  className="pr-10"
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  {email && emailValid && (
                    <Check className="h-4 w-4 text-green-500" />
                  )}
                  {email && !emailValid && (
                    <X className="h-4 w-4 text-red-500" />
                  )}
                </div>
              </div>
              {email && !emailValid && (
                <p className="text-sm text-red-500 mt-1">Ange en giltig e-postadress</p>
              )}
              {email && emailValid && (
                <p className="text-sm text-green-500 mt-1">E-postadressen är giltig</p>
              )}
              
              {email && email.trim() && email !== (user as any)?.email && emailValid && (
                <Button 
                  onClick={handleSaveEmail} 
                  disabled={updateProfileMutation.isPending || !emailValid}
                  variant="outline"
                  className="mt-3 w-full"
                  size="sm"
                >
                  {updateProfileMutation.isPending ? "Sparar..." : "Spara e-postadress"}
                </Button>
              )}
              
              {(user as any)?.email && (
                <p className="text-sm text-gray-600 mt-2">
                  Nuvarande: <span className="font-medium">{(user as any).email}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Edit Phone Number */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-charcoal mb-4">Telefonnummer</h2>
          <div className="bg-white rounded-xl shadow-lg p-6 space-y-4">
            <div>
              <Label htmlFor="phone">Ditt telefonnummer</Label>
              <div className="relative">
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  placeholder="073-123 45 67"
                  className="pr-10"
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  {phone && phoneValid && (
                    <Check className="h-4 w-4 text-green-500" />
                  )}
                  {phone && !phoneValid && (
                    <X className="h-4 w-4 text-red-500" />
                  )}
                </div>
              </div>
              {phone && !phoneValid && (
                <p className="text-sm text-red-500 mt-1">Ange ett giltigt telefonnummer</p>
              )}
              {phone && phoneValid && (
                <p className="text-sm text-green-500 mt-1">Telefonnumret är giltigt</p>
              )}
              
              {phone && phone.trim() && phone !== (user as any)?.phone && phoneValid && (
                <Button 
                  onClick={handleSavePhone} 
                  disabled={updateProfileMutation.isPending || !phoneValid}
                  variant="outline"
                  className="mt-3 w-full"
                  size="sm"
                >
                  {updateProfileMutation.isPending ? "Sparar..." : "Spara telefonnummer"}
                </Button>
              )}
              
              {(user as any)?.phone && (
                <p className="text-sm text-gray-600 mt-2">
                  Nuvarande: <span className="font-medium">{(user as any).phone}</span>
                </p>
              )}
              {!(user as any)?.phone && (
                <p className="text-sm text-gray-500 mt-2">
                  Inget telefonnummer registrerat
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h2 className="text-xl font-semibold text-charcoal mb-4">Profilbild</h2>
            <ProfileImageUpload />
          </div>
          
          <div>
            <h2 className="text-xl font-semibold text-charcoal mb-4">Visningsnamn</h2>
            <div className="bg-white rounded-xl shadow-lg p-6 space-y-4">
              <div>
                <Label htmlFor="username">Visningsnamn (för andra jägare)</Label>
                <div className="relative">
                  <Input
                    id="username"
                    value={username}
                    onChange={(e) => handleUsernameChange(e.target.value)}
                    placeholder="Välj ett visningsnamn"
                    className="pr-10"
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    {checkingUsername && (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
                    )}
                    {!checkingUsername && usernameAvailable === true && (
                      <Check className="h-4 w-4 text-green-500" />
                    )}
                    {!checkingUsername && usernameAvailable === false && (
                      <X className="h-4 w-4 text-red-500" />
                    )}
                  </div>
                </div>
                {usernameAvailable === false && (
                  <p className="text-sm text-red-500 mt-1">Detta visningsnamn är upptaget</p>
                )}
                {usernameAvailable === true && (
                  <p className="text-sm text-green-500 mt-1">Visningsnamnet är tillgängligt</p>
                )}
                
                {username && username.trim() && username !== (user as any)?.username && (
                  <Button 
                    onClick={handleSaveUsername} 
                    disabled={updateProfileMutation.isPending || !usernameAvailable}
                    variant="outline"
                    className="mt-3 w-full"
                    size="sm"
                  >
                    {updateProfileMutation.isPending ? "Sparar..." : "Spara visningsnamn"}
                  </Button>
                )}
                
                {!username && (
                  <p className="text-sm text-gray-500 mt-2">
                    Visningsnamn används för att identifiera dig för andra jägare
                  </p>
                )}
                
                {(user as any)?.username && (
                  <p className="text-sm text-gray-600 mt-2">
                    Nuvarande: <span className="font-medium">{(user as any).username}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Country Selection */}
        <div className="mt-8">
          <h2 className="text-xl font-semibold text-charcoal mb-4">Land</h2>
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="space-y-4">
              <Label htmlFor="country">Välj ditt land</Label>
              <Select value={selectedCountry} onValueChange={(value) => {
                setSelectedCountry(value);
                // Auto-save when a different country is selected
                if (value !== (user as any)?.country) {
                  updateProfileMutation.mutate({ country: value });
                }
              }}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Välj land" />
                </SelectTrigger>
                <SelectContent>
                  {COUNTRIES.slice().sort((a, b) => a.name.localeCompare(b.name, 'sv')).map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      <span className="flex items-center">
                        <span className="mr-2">{country.flag}</span>
                        {country.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {updateProfileMutation.isPending && (
                <div className="mt-3 text-sm text-gray-600 flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-orange-600 mr-2"></div>
                  Sparar ditt landval...
                </div>
              )}
              
              {(user as any)?.country && (
                <p className="text-sm text-gray-600 mt-2">
                  Nuvarande: <span className="font-medium">
                    {COUNTRIES.find(c => c.code === (user as any).country)?.flag} {COUNTRIES.find(c => c.code === (user as any).country)?.name}
                  </span>
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8">
          <h2 className="text-xl font-semibold text-charcoal mb-4">E-posttest</h2>
          <div className="bg-white rounded-xl shadow-lg p-6 space-y-4">
            <div>
              <h3 className="font-medium text-charcoal">Testa e-postleverans</h3>
              <p className="text-sm text-gray-600 mb-4">
                Om du inte får e-post från gästjägarinbjudningar, testa leveransen här
              </p>
              <Button
                onClick={() => testEmailMutation.mutate()}
                disabled={testEmailMutation.isPending}
                className="bg-orange-600 hover:bg-orange-700 text-white"
              >
                {testEmailMutation.isPending ? 'Skickar test...' : 'Skicka test e-post'}
              </Button>
              <p className="text-xs text-gray-500 mt-2">
                Skickar test e-post till {(user as any)?.email}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8">
          <h2 className="text-xl font-semibold text-charcoal mb-4">Information</h2>
          <div className="bg-white rounded-xl shadow-lg p-6 space-y-4">
            <div className="flex items-center space-x-4">
              <Logo type="horizontal" size="large" />
              <div>
                <h3 className="font-medium text-charcoal">HuntAi</h3>
                <p className="text-sm text-gray-600">
                  Din digitala jaktdagbok med trofévägg, detaljerad jaktspårning och social delning
                </p>
              </div>
            </div>
            
            <div>
              <h4 className="font-medium text-charcoal text-sm">Funktioner:</h4>
              <ul className="text-sm text-gray-600 space-y-1 mt-1">
                <li>• Spåra jakter med detaljerad information</li>
                <li>• Jaktminnen med artspecifika statistik</li>
                <li>• Vänskap och notifikationer</li>
                <li>• Chattfunktionalitet</li>
                <li>• Nordiska jaktbara arter</li>
              </ul>
            </div>
          </div>
        </div>
        </main>
      </div>
    </div>
  );
}