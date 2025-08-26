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
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertTriangle } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Check, X } from "lucide-react";
import { COUNTRIES } from "@shared/schema";
import BackButton from "@/components/back-button";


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
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState("");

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

  const supportFeedbackMutation = useMutation({
    mutationFn: async (message: string) => {
      return await apiRequest("/api/support-feedback", "POST", { message });
    },
    onSuccess: (data: any) => {
      toast({
        title: data.success ? "Feedback skickad!" : "Fel vid skickande",
        description: data.message || "Din feedback har skickats till HuntAi support",
        variant: data.success ? "default" : "destructive",
      });
      if (data.success) {
        setFeedbackMessage(""); // Clear the message on success
      }
    },
    onError: (error: any) => {
      toast({
        title: "Fel vid skickande",
        description: error.message || "Kunde inte skicka feedback just nu",
        variant: "destructive",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Fel vid skickande",
        description: error.message || "Kunde inte skicka feedback just nu",
        variant: "destructive",
      });
    }
  });

  const deleteAccountMutation = useMutation({
    mutationFn: async (confirmationText: string) => {
      return await apiRequest("/api/auth/account", "DELETE", { confirmationText });
    },
    onSuccess: (data: any) => {
      toast({
        title: data.success ? "Konto raderat" : "Fel vid radering",
        description: data.message || "Ditt konto har raderats permanent",
        variant: data.success ? "default" : "destructive",
      });
      if (data.success) {
        // Redirect to logout after successful deletion
        setTimeout(() => {
          window.location.href = '/api/logout';
        }, 2000);
      }
    },
    onError: (error: any) => {
      toast({
        title: "Fel vid radering av konto",
        description: error.message || "Kunde inte radera kontot just nu",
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

  const handleSendFeedback = () => {
    if (!feedbackMessage.trim() || feedbackMessage.trim().length < 10) {
      toast({
        title: "Meddelandet är för kort",
        description: "Skriv minst 10 tecken för att skicka feedback",
        variant: "destructive",
      });
      return;
    }
    supportFeedbackMutation.mutate(feedbackMessage.trim());
  };

  const handleDeleteAccount = () => {
    if (!deleteConfirmed || deleteConfirmationText !== "DELETE") {
      toast({
        title: "Bekräftelse krävs",
        description: "Du måste markera kryssrutan och skriva 'DELETE' för att bekräfta",
        variant: "destructive",
      });
      return;
    }
    deleteAccountMutation.mutate(deleteConfirmationText);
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

        {/* Unified Settings Container */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          {/* Header Section */}
          <div className="mb-8 pb-6 border-b border-gray-200">
            <h2 className="text-2xl font-semibold text-charcoal mb-2">
              {user?.firstName} {user?.lastName}
            </h2>
            <p className="text-gray-600">{user?.email}</p>
          </div>

          {/* Main Settings Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Left Column */}
            <div className="space-y-8">
              
              {/* Profile Image */}
              <div>
                <h3 className="text-lg font-semibold text-charcoal mb-4">Profilbild</h3>
                <ProfileImageUpload />
              </div>

              {/* Email Address */}
              <div>
                <h3 className="text-lg font-semibold text-charcoal mb-4">E-postadress</h3>
                <div className="space-y-4">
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

              {/* Phone Number */}
              <div>
                <h3 className="text-lg font-semibold text-charcoal mb-4">Telefonnummer</h3>
                <div className="space-y-4">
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
              
            </div>

            {/* Right Column */}
            <div className="space-y-8">
              
              {/* Display Name */}
              <div>
                <h3 className="text-lg font-semibold text-charcoal mb-4">Visningsnamn</h3>
                <div className="space-y-4">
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

              {/* Country Selection */}
              <div>
                <h3 className="text-lg font-semibold text-charcoal mb-4">Land</h3>
                <div className="space-y-4">
                  <div>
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
              
            </div>
          </div>

          {/* Support Feedback Section - Full Width */}
          <div className="lg:col-span-2 mt-8 pt-8 border-t border-gray-200">
            <div>
              <h3 className="text-lg font-semibold text-charcoal mb-4">Kontakta HuntAi</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="feedback">Kontakta HuntAi om du har önskemål om nya funktioner eller upptäcker fel som behöver åtgärdas.</Label>
                  <Textarea
                    id="feedback"
                    value={feedbackMessage}
                    onChange={(e) => setFeedbackMessage(e.target.value)}
                    placeholder="Beskriv ditt önskemål eller rapportera fel..."
                    className="mt-2 min-h-[120px] resize-vertical"
                    maxLength={2000}
                  />
                  <div className="flex justify-between items-center mt-2">
                    <p className="text-sm text-gray-500">
                      Minst 10 tecken ({feedbackMessage.length}/2000)
                    </p>
                    {feedbackMessage.trim().length >= 10 && (
                      <p className="text-sm text-green-600">
                        Redo att skicka till support@huntai.se
                      </p>
                    )}
                  </div>
                  
                  <Button 
                    onClick={handleSendFeedback} 
                    disabled={supportFeedbackMutation.isPending || feedbackMessage.trim().length < 10}
                    className="mt-3 bg-orange-600 hover:bg-orange-700 text-white disabled:bg-gray-400 disabled:cursor-not-allowed"
                  >
                    {supportFeedbackMutation.isPending ? "Skickar feedback..." : "Skicka till HuntAi Support"}
                  </Button>
                  
                  {feedbackMessage.trim().length > 0 && feedbackMessage.trim().length < 10 && (
                    <p className="text-sm text-red-500 mt-2">
                      Skriv minst 10 tecken för att skicka feedback
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Danger Zone - Account Deletion */}
          <div className="lg:col-span-2 mt-12 pt-8 border-t border-red-200">
            <div className="bg-red-50 border border-red-200 rounded-xl p-6">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="h-6 w-6 text-red-500 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-red-800 mb-2">Farlig zon</h3>
                  <p className="text-red-700 mb-4">
                    Radera ditt konto permanent. Denna åtgärd kan inte ångras och kommer att ta bort all din data inklusive jakter, egenskaper, bilder och meddelanden.
                  </p>
                  
                  <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                    <DialogTrigger asChild>
                      <Button variant="destructive" className="bg-red-600 hover:bg-red-700">
                        Radera mitt konto
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle className="flex items-center space-x-2 text-red-800">
                          <AlertTriangle className="h-5 w-5" />
                          <span>Bekräfta kontoborttagning</span>
                        </DialogTitle>
                        <DialogDescription className="text-gray-700">
                          Detta kommer att radera ditt konto permanent och all din data. Denna åtgärd kan INTE ångras.
                        </DialogDescription>
                      </DialogHeader>
                      
                      <div className="space-y-4 py-4">
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <h4 className="font-semibold text-red-800 mb-2">Följande data kommer att raderas permanent:</h4>
                          <ul className="text-sm text-red-700 space-y-1">
                            <li>• Alla dina jakter och jaktminnen</li>
                            <li>• Alla jaktbilder och kommentarer</li>
                            <li>• Alla jaktmarker du äger</li>
                            <li>• Alla jaktinbjudningar du skapat</li>
                            <li>• All chathistorik och meddelanden</li>
                            <li>• Dina vänskapskontakter</li>
                            <li>• All hundspårningsdata</li>
                          </ul>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id="delete-confirmation"
                              checked={deleteConfirmed}
                              onCheckedChange={setDeleteConfirmed}
                            />
                            <label htmlFor="delete-confirmation" className="text-sm text-gray-700">
                              Jag förstår att denna åtgärd inte kan ångras
                            </label>
                          </div>
                          
                          <div>
                            <Label htmlFor="delete-text" className="text-sm text-gray-700">
                              Skriv <strong>DELETE</strong> för att bekräfta:
                            </Label>
                            <Input
                              id="delete-text"
                              value={deleteConfirmationText}
                              onChange={(e) => setDeleteConfirmationText(e.target.value)}
                              placeholder="Skriv DELETE här"
                              className="mt-1"
                            />
                          </div>
                        </div>
                      </div>
                      
                      <DialogFooter className="flex justify-between">
                        <Button 
                          variant="outline" 
                          onClick={() => {
                            setShowDeleteDialog(false);
                            setDeleteConfirmed(false);
                            setDeleteConfirmationText("");
                          }}
                        >
                          Avbryt
                        </Button>
                        <Button 
                          variant="destructive"
                          onClick={handleDeleteAccount}
                          disabled={deleteAccountMutation.isPending || !deleteConfirmed || deleteConfirmationText !== "DELETE"}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          {deleteAccountMutation.isPending ? "Raderar..." : "Radera konto permanent"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </div>
          </div>
        </div>

        </main>
      </div>
    </div>
  );
}