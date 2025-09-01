import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import Navigation from "@/components/navigation";
import ProfileImageUpload from "@/components/profile-image-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertTriangle, Plus, Edit2, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Check, X } from "lucide-react";
import { COUNTRIES, insertDogSchema, type Dog } from "@shared/schema";
import BackButton from "@/components/back-button";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { z } from "zod";

// Dog Management Component
function DogManagementSection() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingDog, setEditingDog] = useState<Dog | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [dogToDelete, setDogToDelete] = useState<Dog | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [editSelectedImage, setEditSelectedImage] = useState<File | null>(null);

  // Form schema for validation
  const dogFormSchema = insertDogSchema.extend({
    name: z.string().min(2, "Hundnamnet måste vara minst 2 tecken"),
    breed: z.string().min(2, "Rasen måste vara minst 2 tecken"),
    age: z.number().min(0, "Ålder måste vara positiv").max(20, "Ålder måste vara rimlig")
  });

  type DogFormData = z.infer<typeof dogFormSchema>;

  // Query to fetch user's dogs
  const { data: dogs = [], isLoading: isLoadingDogs } = useQuery({
    queryKey: ["/api/dogs"],
    queryFn: async () => {
      const response = await fetch("/api/dogs");
      if (!response.ok) throw new Error("Failed to fetch dogs");
      return response.json();
    }
  });

  // Add dog form
  const addForm = useForm<DogFormData>({
    resolver: zodResolver(dogFormSchema),
    defaultValues: {
      name: "",
      breed: "",
      age: 0,
      role: "jakt",
      points: 0
    }
  });

  // Edit dog form
  const editForm = useForm<DogFormData>({
    resolver: zodResolver(dogFormSchema),
    defaultValues: {
      name: "",
      breed: "",
      age: 0,
      role: "jakt",
      points: 0
    }
  });

  // Mutations
  const createDogMutation = useMutation({
    mutationFn: async (data: DogFormData & { dogImage?: File }) => {
      const formData = new FormData();
      
      // Add all dog data to form
      Object.entries(data).forEach(([key, value]) => {
        if (value !== null && value !== undefined && key !== 'dogImage') {
          formData.append(key, value.toString());
        }
      });

      // Handle image upload if present
      if (data.dogImage instanceof File) {
        formData.append('dogImage', data.dogImage);
      }
      
      return await apiRequest("/api/dogs", "POST", formData);
    },
    onSuccess: () => {
      toast({
        title: "Hund registrerad",
        description: "Din hund har registrerats framgångsrikt."
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dogs"] });
      setShowAddDialog(false);
      addForm.reset();
      setSelectedImage(null);
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error.message || "Kunde inte registrera hund",
        variant: "destructive"
      });
    }
  });

  const updateDogMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<DogFormData> & { dogImage?: File } }) => {
      const formData = new FormData();
      
      // Add all dog data to form
      Object.entries(data).forEach(([key, value]) => {
        if (value !== null && value !== undefined && key !== 'dogImage') {
          formData.append(key, value.toString());
        }
      });

      // Handle image upload if present
      if (data.dogImage instanceof File) {
        formData.append('dogImage', data.dogImage);
      }
      
      return await apiRequest(`/api/dogs/${id}`, "PUT", formData);
    },
    onSuccess: () => {
      toast({
        title: "Hund uppdaterad",
        description: "Hundinformationen har uppdaterats."
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dogs"] });
      setShowEditDialog(false);
      setEditingDog(null);
      setEditSelectedImage(null);
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error.message || "Kunde inte uppdatera hund",
        variant: "destructive"
      });
    }
  });

  const deleteDogMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/dogs/${id}`, "DELETE");
    },
    onSuccess: () => {
      toast({
        title: "Hund borttagen",
        description: "Hunden har tagits bort från ditt konto."
      });
      queryClient.invalidateQueries({ queryKey: ["/api/dogs"] });
      setShowDeleteDialog(false);
      setDogToDelete(null);
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error.message || "Kunde inte ta bort hund",
        variant: "destructive"
      });
    }
  });

  const handleEditDog = (dog: Dog) => {
    setEditingDog(dog);
    editForm.reset({
      name: dog.name,
      breed: dog.breed || "",
      age: dog.age || 0,
      role: dog.role || "jakt",
      points: dog.points
    });
    setShowEditDialog(true);
  };

  const handleDeleteDog = (dog: Dog) => {
    setDogToDelete(dog);
    setShowDeleteDialog(true);
  };

  const onAddSubmit = (data: DogFormData) => {
    createDogMutation.mutate({ ...data, dogImage: selectedImage || undefined });
  };

  const onEditSubmit = (data: DogFormData) => {
    if (!editingDog) return;
    updateDogMutation.mutate({ id: editingDog.id, data: { ...data, dogImage: editSelectedImage || undefined } });
  };

  return (
    <div className="space-y-6">
      {/* Add New Dog Button */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-charcoal">Mina hundar</h3>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="flex items-center space-x-2">
              <Plus className="h-4 w-4" />
              <span>Registrera hund</span>
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Registrera ny hund</DialogTitle>
              <DialogDescription>
                Lägg till en hund för att spåra prestationer och delta i topplistan.
              </DialogDescription>
            </DialogHeader>
            <Form {...addForm}>
              <form onSubmit={addForm.handleSubmit(onAddSubmit)} className="space-y-4">
                <FormField
                  control={addForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Hundnamn</FormLabel>
                      <FormControl>
                        <Input placeholder="T.ex. Ursa" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={addForm.control}
                  name="breed"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ras</FormLabel>
                      <FormControl>
                        <Input placeholder="T.ex. Labrador" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={addForm.control}
                  name="age"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ålder (år)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="T.ex. 3" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={addForm.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Roll</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Välj roll" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="jakt">Jakthund</SelectItem>
                          <SelectItem value="spår">Spårhund</SelectItem>
                          <SelectItem value="drev">Drevhund</SelectItem>
                          <SelectItem value="sökhund">Sökhund</SelectItem>
                          <SelectItem value="annat">Annat</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Dog Image Upload */}
                <div>
                  <Label>Hundbild (valfritt)</Label>
                  <div className="mt-2">
                    <Input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        setSelectedImage(file || null);
                      }}
                      className="cursor-pointer"
                    />
                    {selectedImage && (
                      <p className="text-sm text-green-600 mt-1">
                        Bild vald: {selectedImage.name}
                      </p>
                    )}
                  </div>
                </div>
                <DialogFooter>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setShowAddDialog(false)}
                  >
                    Avbryt
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createDogMutation.isPending}
                    className="bg-orange-600 hover:bg-orange-700"
                  >
                    {createDogMutation.isPending ? "Registrerar..." : "Registrera hund"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Dogs List */}
      {isLoadingDogs ? (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
          <p className="text-gray-600 mt-2">Laddar hundar...</p>
        </div>
      ) : dogs.length === 0 ? (
        <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <p className="text-gray-600 mb-4">Inga hundar registrerade än</p>
          <p className="text-sm text-gray-500">Registrera din första hund för att börja spåra prestationer</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dogs.map((dog: Dog) => (
            <div key={dog.id} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
              {/* Dog Image */}
              {dog.imageUrl && (
                <div className="flex justify-center mb-3">
                  <img 
                    src={dog.imageUrl} 
                    alt={`${dog.name}`}
                    className="w-20 h-20 rounded-full object-cover border-2 border-orange-200"
                  />
                </div>
              )}
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h4 className="font-semibold text-charcoal text-lg">{dog.name}</h4>
                  <p className="text-gray-600 text-sm">{dog.breed}</p>
                </div>
                <div className="flex space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleEditDog(dog)}
                    className="p-2"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDeleteDog(dog)}
                    className="p-2 text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="space-y-1 text-sm">
                <p><span className="font-medium">Ålder:</span> {dog.age} år</p>
                <p><span className="font-medium">Roll:</span> {dog.role}</p>
                <p><span className="font-medium">Poäng:</span> {dog.points}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Dog Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Redigera {editingDog?.name}</DialogTitle>
            <DialogDescription>
              Uppdatera hundinformation. Poäng uppdateras automatiskt baserat på jaktaktivitet.
            </DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
              <FormField
                control={editForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hundnamn</FormLabel>
                    <FormControl>
                      <Input placeholder="T.ex. Ursa" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="breed"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ras</FormLabel>
                    <FormControl>
                      <Input placeholder="T.ex. Labrador" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="age"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ålder (år)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="T.ex. 3" 
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editForm.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Roll</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Välj roll" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="jakt">Jakthund</SelectItem>
                        <SelectItem value="spår">Spårhund</SelectItem>
                        <SelectItem value="drev">Drevhund</SelectItem>
                        <SelectItem value="sökhund">Sökhund</SelectItem>
                        <SelectItem value="annat">Annat</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              {/* Dog Image Upload */}
              <div>
                <Label>Hundbild (valfritt)</Label>
                <div className="mt-2">
                  <Input 
                    type="file" 
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      setEditSelectedImage(file || null);
                    }}
                    className="cursor-pointer"
                  />
                  {editSelectedImage && (
                    <p className="text-sm text-green-600 mt-1">
                      Bild vald: {editSelectedImage.name}
                    </p>
                  )}
                  {editingDog?.imageUrl && !editSelectedImage && (
                    <p className="text-sm text-gray-600 mt-1">
                      Nuvarande bild kommer att behållas
                    </p>
                  )}
                </div>
              </div>
              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowEditDialog(false)}
                >
                  Avbryt
                </Button>
                <Button 
                  type="submit" 
                  disabled={updateDogMutation.isPending}
                  className="bg-orange-600 hover:bg-orange-700"
                >
                  {updateDogMutation.isPending ? "Uppdaterar..." : "Spara ändringar"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Dog Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2 text-red-800">
              <AlertTriangle className="h-5 w-5" />
              <span>Ta bort {dogToDelete?.name}</span>
            </DialogTitle>
            <DialogDescription>
              Är du säker på att du vill ta bort {dogToDelete?.name}? Detta kommer att radera all spårad data permanent.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowDeleteDialog(false);
                setDogToDelete(null);
              }}
            >
              Avbryt
            </Button>
            <Button 
              variant="destructive"
              onClick={() => dogToDelete && deleteDogMutation.mutate(dogToDelete.id)}
              disabled={deleteDogMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteDogMutation.isPending ? "Tar bort..." : "Ta bort hund"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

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
  const [isPrivacyPolicyOpen, setIsPrivacyPolicyOpen] = useState(false);
  
  // Password change states
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordsMatch, setPasswordsMatch] = useState(true);
  const [passwordStrong, setPasswordStrong] = useState(false);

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

  // Password validation
  const validatePassword = (password: string) => {
    // At least 8 characters, 1 uppercase, 1 lowercase, 1 number
    const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
    return strongRegex.test(password);
  };

  // Handle password changes
  const handleNewPasswordChange = (password: string) => {
    setNewPassword(password);
    setPasswordStrong(validatePassword(password));
    if (confirmPassword) {
      setPasswordsMatch(password === confirmPassword);
    }
  };

  const handleConfirmPasswordChange = (password: string) => {
    setConfirmPassword(password);
    setPasswordsMatch(newPassword === password);
  };

  // Password change mutation
  const changePasswordMutation = useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      return await apiRequest("/api/auth/change-password", "POST", data);
    },
    onSuccess: () => {
      toast({
        title: "Lösenord uppdaterat",
        description: "Ditt lösenord har ändrats framgångsrikt.",
        variant: "default"
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (error: any) => {
      toast({
        title: "Fel vid lösenordsändring",
        description: error.message || "Kunde inte ändra lösenordet. Kontrollera att ditt nuvarande lösenord är korrekt.",
        variant: "destructive"
      });
    }
  });

  const handleChangePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({
        title: "Fyll i alla fält",
        description: "Alla lösenordsfält måste fyllas i.",
        variant: "destructive"
      });
      return;
    }
    
    if (!passwordsMatch) {
      toast({
        title: "Lösenorden matchar inte",
        description: "Det nya lösenordet och bekräftelsen matchar inte.",
        variant: "destructive"
      });
      return;
    }
    
    if (!passwordStrong) {
      toast({
        title: "Svagt lösenord",
        description: "Lösenordet måste vara minst 8 tecken och innehålla stora och små bokstäver samt siffror.",
        variant: "destructive"
      });
      return;
    }
    
    changePasswordMutation.mutate({
      currentPassword,
      newPassword
    });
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

          {/* Profile & Basic Information Section */}
          <div className="mt-8">
            <h2 className="text-xl font-semibold text-charcoal mb-6 pb-2 border-b border-gray-200">
              Profil & Grundläggande Information
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Profile Image & Display Name */}
              <div className="space-y-8">
                
                {/* Profile Image */}
                <div>
                  <h3 className="text-lg font-semibold text-charcoal mb-4">Profilbild</h3>
                  <ProfileImageUpload />
                </div>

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
                
              </div>

              {/* Contact Information */}
              <div className="space-y-8">
                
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
            </div>
          </div>

          {/* Security Settings Section */}
          <div className="mt-12 pt-8 border-t border-gray-200">
            <h2 className="text-xl font-semibold text-charcoal mb-6 pb-2 border-b border-gray-200">
              Säkerhetsinställningar
            </h2>
            <div className="max-w-lg">
              
              {/* Password Change */}
              <div>
                <h3 className="text-lg font-semibold text-charcoal mb-4">Lösenord</h3>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="currentPassword">Nuvarande lösenord</Label>
                    <Input
                      id="currentPassword"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Ange ditt nuvarande lösenord"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="newPassword">Nytt lösenord</Label>
                    <div className="relative">
                      <Input
                        id="newPassword"
                        type="password"
                        value={newPassword}
                        onChange={(e) => handleNewPasswordChange(e.target.value)}
                        placeholder="Ange ditt nya lösenord"
                        className="pr-10"
                      />
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        {newPassword && passwordStrong && (
                          <Check className="h-4 w-4 text-green-500" />
                        )}
                        {newPassword && !passwordStrong && (
                          <X className="h-4 w-4 text-red-500" />
                        )}
                      </div>
                    </div>
                    {newPassword && !passwordStrong && (
                      <p className="text-sm text-red-500 mt-1">
                        Lösenordet måste vara minst 8 tecken och innehålla stora och små bokstäver samt siffror
                      </p>
                    )}
                    {newPassword && passwordStrong && (
                      <p className="text-sm text-green-500 mt-1">Starkt lösenord</p>
                    )}
                  </div>
                  
                  <div>
                    <Label htmlFor="confirmPassword">Bekräfta nytt lösenord</Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => handleConfirmPasswordChange(e.target.value)}
                        placeholder="Bekräfta ditt nya lösenord"
                        className="pr-10"
                      />
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        {confirmPassword && passwordsMatch && newPassword && (
                          <Check className="h-4 w-4 text-green-500" />
                        )}
                        {confirmPassword && !passwordsMatch && (
                          <X className="h-4 w-4 text-red-500" />
                        )}
                      </div>
                    </div>
                    {confirmPassword && !passwordsMatch && (
                      <p className="text-sm text-red-500 mt-1">Lösenorden matchar inte</p>
                    )}
                  </div>
                  
                  {currentPassword && newPassword && confirmPassword && passwordsMatch && passwordStrong && (
                    <Button 
                      onClick={handleChangePassword}
                      disabled={changePasswordMutation.isPending}
                      className="w-full bg-orange-600 hover:bg-orange-700 text-white"
                    >
                      {changePasswordMutation.isPending ? "Ändrar lösenord..." : "Ändra lösenord"}
                    </Button>
                  )}
                </div>
              </div>
              
            </div>
          </div>

          {/* Preferences Section */}
          <div className="mt-12 pt-8 border-t border-gray-200">
            <h2 className="text-xl font-semibold text-charcoal mb-6 pb-2 border-b border-gray-200">
              Inställningar
            </h2>
            <div className="max-w-lg">
              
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

          {/* Dog Management Section */}
          <div className="mt-12 pt-8 border-t border-gray-200">
            <h2 className="text-xl font-semibold text-charcoal mb-6 pb-2 border-b border-gray-200">
              Hundhantering
            </h2>
            <DogManagementSection />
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

          {/* Privacy Policy */}
          <div className="lg:col-span-2 mt-8">
            <Collapsible open={isPrivacyPolicyOpen} onOpenChange={setIsPrivacyPolicyOpen}>
              <CollapsibleTrigger asChild>
                <Button variant="outline" className="w-full justify-between text-gray-700 hover:text-gray-900">
                  <span>Integritetspolicy</span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${isPrivacyPolicyOpen ? 'rotate-180' : ''}`} />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-4">
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 prose prose-sm max-w-none">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Integritetspolicy för HuntAi</h2>
                  <p className="text-sm text-gray-600 mb-4"><strong>Senast uppdaterad:</strong> 26 augusti 2025</p>
                  
                  <p className="mb-4">Välkommen till <strong>HuntAi</strong>, appen för jägare. Din integritet är viktig för oss. Denna integritetspolicy beskriver hur vi samlar in, använder, skyddar och delar din information när du använder vår app och våra tjänster.</p>

                  <h3 className="text-base font-semibold text-gray-900 mt-6 mb-3">1. Information vi samlar in</h3>
                  <p className="mb-4">Vi samlar in information för att kunna tillhandahålla och förbättra våra tjänster. Denna information delas in i två huvudkategorier:</p>

                  <h4 className="text-sm font-semibold text-gray-900 mt-4 mb-2">A. Information du ger oss direkt</h4>
                  <ul className="mb-4 space-y-1">
                    <li><strong>Kontoinformation:</strong> När du registrerar dig skapar du ett konto hos oss. Vi samlar in information som ditt namn, e-postadress och annan kontaktinformation.</li>
                    <li><strong>Jaktdata:</strong> Du kan välja att spara information om dina jaktminnen, inklusive plats för fällt vilt, bilder, anteckningar och viltart. Denna information sparas i kartan i appen.</li>
                    <li><strong>Planeringsdata:</strong> Om du är markägare eller jaktledare kan du lägga till information relaterad till jaktplanering, såsom posteringar, såtar, samlingsplatser och transportvägar.</li>
                  </ul>

                  <h4 className="text-sm font-semibold text-gray-900 mt-4 mb-2">B. Information vi samlar in automatiskt</h4>
                  <ul className="mb-4 space-y-1">
                    <li><strong>Platsdata:</strong> För att funktioner som att hitta till pass och se drev eller hundförare i skottzonen ska fungera, samlar vi in din platsinformation i realtid. Du kan när som helst stänga av denna funktion i din enhet.</li>
                    <li><strong>Enhetsinformation:</strong> Vi samlar in teknisk information om din enhet, såsom operativsystem, enhets-ID och IP-adress, för att säkerställa att appen fungerar korrekt.</li>
                    <li><strong>Användningsdata:</strong> Vi samlar in anonymiserad data om hur du använder appen, t.ex. vilka funktioner du använder mest och hur länge du använder appen, för att förbättra användarupplevelsen.</li>
                    <li><strong>Ljuddata:</strong> Appen kan använda röstigenkänning och skottdetektering. Ljuddata analyseras lokalt på din enhet och sparas inte på våra servrar.</li>
                  </ul>

                  <h3 className="text-base font-semibold text-gray-900 mt-6 mb-3">2. Hur vi använder din information</h3>
                  <p className="mb-2">Vi använder den insamlade informationen för att:</p>
                  <ul className="mb-4 space-y-1">
                    <li>Tillhandahålla, underhålla och förbättra <strong>HuntAi</strong>appens funktioner.</li>
                    <li>Göra det möjligt för dig att spara och dela dina jaktminnen med ditt jaktlag.</li>
                    <li>Underlätta planering av jakter för markägare och jaktledare.</li>
                    <li>Ge dig varningar om drev eller hundförare är i närheten av ditt skjutområde.</li>
                    <li>Skapa heatmaps och sammanställa jaktjournaler som kan delas med ditt jaktlag.</li>
                    <li>Analysera användarbeteende för att förbättra appens prestanda och design.</li>
                    <li>Kommunicera med dig om din användning av tjänsten, uppdateringar och supportärenden.</li>
                  </ul>

                  <h3 className="text-base font-semibold text-gray-900 mt-6 mb-3">3. Delning av information</h3>
                  <p className="mb-2">Din integritet är viktig. Vi delar endast din information under följande omständigheter:</p>
                  <ul className="mb-4 space-y-1">
                    <li><strong>Med ditt jaktlag:</strong> Information som du väljer att dela, t.ex. jaktminnen och observationsdata, delas säkert med de jaktkamrater som ingår i det jaktlag du tillhör.</li>
                    <li><strong>Med tjänsteleverantörer:</strong> Vi kan anlita tredje parter för att utföra tjänster åt oss, t.ex. hosting av servrar eller dataanalys. Dessa parter har endast tillgång till den information som krävs för att utföra sina uppgifter och är bundna av sekretessavtal.</li>
                    <li><strong>Rättsliga krav:</strong> Vi kan vara skyldiga att lämna ut din information om det krävs enligt lag, domstolsbeslut eller annan rättslig process.</li>
                  </ul>

                  <h3 className="text-base font-semibold text-gray-900 mt-6 mb-3">4. Dina val och rättigheter</h3>
                  <p className="mb-2">Du har kontroll över din information.</p>
                  <ul className="mb-4 space-y-1">
                    <li><strong>Tillgång och korrigering:</strong> Du har rätt att begära tillgång till den personliga information vi har om dig och att korrigera eventuella felaktigheter.</li>
                    <li><strong>Radering:</strong> Du kan när som helst radera ditt konto och all din personliga information. Observera att viss anonymiserad data kan behållas för statistikändamål.</li>
                    <li><strong>Platsdata:</strong> Du kan när som helst stänga av platstjänster för <strong>HuntAi</strong> i din enhets inställningar. Observera att vissa funktioner kanske inte fungerar korrekt utan denna information.</li>
                  </ul>

                  <h3 className="text-base font-semibold text-gray-900 mt-6 mb-3">5. Dataskydd</h3>
                  <p className="mb-4">Vi vidtar rimliga tekniska och organisatoriska åtgärder för att skydda din information mot obehörig åtkomst, förlust eller missbruk. All data som sparas i appen hanteras med högsta möjliga säkerhet.</p>

                  <h3 className="text-base font-semibold text-gray-900 mt-6 mb-3">6. Kontakta oss</h3>
                  <p className="mb-4">Om du har frågor om denna integritetspolicy eller hur vi hanterar din information, kontakta oss via e-post på info@huntai.se</p>
                  
                  <div className="mt-6 pt-4 border-t border-gray-200">
                    <p className="text-sm text-gray-600 mb-1"><strong>HuntAi är producerad och framtagen av:</strong></p>
                    <p className="text-sm text-gray-600">
                      Medcontent AB<br />
                      Levertinsgatan 3<br />
                      112 52 Stockholm<br />
                      Org. 559243-4186
                    </p>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>

          {/* Danger Zone - Account Deletion */}
          <div className="lg:col-span-2 mt-12 pt-8 border-t border-red-200">
            <div className="bg-red-50 border border-red-200 rounded-xl p-6">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="h-6 w-6 text-red-500 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-red-800 mb-2">Farlig zon</h3>
                  <p className="text-red-700 mb-4">
                    Radera ditt konto permanent. Denna åtgärd kan inte ångras och kommer att ta bort all din data inklusive jakter, bilder och meddelanden.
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