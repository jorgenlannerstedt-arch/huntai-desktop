import { useState, useRef, useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Camera, X, Plus, Send, Users, Calendar, Clock, MapPin, Shield, Car, FileText, Upload, Download, User, AlertTriangle, Radio } from "lucide-react";
import { z } from "zod";
import { SPECIES_OPTIONS, SPECIES_CATEGORIES } from "@shared/schema";

const huntInvitationSchema = z.object({
  title: z.string().min(1, "Rubrik krävs"),
  description: z.string().optional(),
  huntHosts: z.array(z.object({
    name: z.string().min(1, "Namn krävs"),
    phone: z.string().optional(),
    email: z.string().email("Ogiltig e-postadress").optional(),
    isPrimaryContact: z.boolean().default(false),
  })).optional(),
  propertyId: z.number().optional(),
  huntDate: z.string().optional(),
  huntEndDate: z.string().optional(),
  huntTime: z.string().optional(),
  endTime: z.string().optional(),
  meetingPoint: z.string().optional(),
  googleMapsAddress: z.string().optional(),

  allowedAnimals: z.array(z.string()).optional(),
  animalQuotas: z.record(z.object({
    count: z.number().min(0),
    details: z.string().optional()
  })).optional(),
  securityDetails: z.string().optional(),
  securityTemplate: z.string().optional(),
  wehuntCode: z.string().optional(),
  autoConnectAcceptedUsers: z.boolean().default(false),
  huntLeaderName: z.string().optional(),
  huntLeaderPhone: z.string().optional(),
  huntLeaderEmail: z.string().optional(),
  drivingInstructions: z.string().optional(),
  additionalNotes: z.string().optional(),
  maxParticipants: z.number().optional(),
  requiresRsvp: z.boolean().default(true),
  rsvpDeadline: z.string().optional(),
  isPublic: z.boolean().default(false),
  showParticipantsToAll: z.boolean().default(true),
  radioType: z.string().optional(),
  radioFrequency: z.string().optional(),
});

type FormData = z.infer<typeof huntInvitationSchema>;

// Radio type mapping between form display and database values
const RADIO_TYPE_MAP = {
  "öppen_kanal": "open",
  "pilotton": "pilotton", 
  "ingen": "ingen"
} as const;

const RADIO_TYPE_REVERSE_MAP = {
  "open": "öppen_kanal",
  "pilotton": "pilotton",
  "ingen": "ingen"
} as const;

interface HuntInvitationFormProps {
  onSuccess?: () => void;
  initialData?: any;
}

export default function HuntInvitationForm({ onSuccess, initialData }: HuntInvitationFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const [headerImage, setHeaderImage] = useState<string | null>(initialData?.headerImageUrl || null);
  const [recipients, setRecipients] = useState<Array<{ email: string; name?: string; assignedStands?: Array<{standName: string, description: string}> }>>([]);
  const [newRecipients, setNewRecipients] = useState<Array<{ email: string; name?: string; assignedStands?: Array<{standName: string, description: string}> }>>([]);
  const [currentEmail, setCurrentEmail] = useState("");
  const [currentName, setCurrentName] = useState("");
  const [animalQuotas, setAnimalQuotas] = useState<Record<string, { count: number; details: string; subtypes?: Record<string, { count: number; details: string }> }>>(() => {

    const quotas = initialData?.animalQuotas || {};
    
    // Also sync the allowedAnimals field if it's empty but we have quotas
    if (Object.keys(quotas).length > 0 && (!initialData?.allowedAnimals || initialData.allowedAnimals.length === 0)) {
      setTimeout(() => {
        const allowedAnimals = Object.keys(quotas);

        form.setValue("allowedAnimals", allowedAnimals);
      }, 0);
    }
    
    return quotas;
  });
  const [useSecurityTemplate, setUseSecurityTemplate] = useState(false);
  const [locationInput, setLocationInput] = useState(initialData?.googleMapsAddress || "");
  const [mapsUrl, setMapsUrl] = useState(initialData?.mapsUrl || "");
  const [isDragOver, setIsDragOver] = useState(false);
  const [huntHosts, setHuntHosts] = useState<Array<{ name: string; phone: string; email: string; isPrimaryContact: boolean }>>(() => {
    if (initialData?.huntHosts && Array.isArray(initialData.huntHosts) && initialData.huntHosts.length > 0) {
      return initialData.huntHosts;
    }
    return [{ name: "", phone: "", email: "", isPrimaryContact: true }];
  });




  


  // Fetch user's properties
  const { data: properties = [] } = useQuery({
    queryKey: ["/api/properties"],
    retry: false,
  });

  // Fetch security template and species quotas
  const { data: securityData } = useQuery({
    queryKey: ["/api/security-template"],
    retry: false,
  });

  // Initialize recipients when editing existing invitation
  useEffect(() => {
    if (initialData?.recipients && Array.isArray(initialData.recipients)) {
      const formattedRecipients = initialData.recipients.map((r: any) => ({
        email: r.recipientEmail,
        name: r.recipientName || undefined,
        assignedStands: typeof r.assignedStands === 'string' ? JSON.parse(r.assignedStands) : (r.assignedStands || [])
      }));
      setRecipients(formattedRecipients);
    }
  }, [initialData]);



  const formatDateForInput = (dateValue: any): string => {
    if (!dateValue) return "";
    
    try {
      if (typeof dateValue === 'string') {
        // Handle ISO strings from API (like "2025-06-27T00:00:00.000Z")
        if (dateValue.includes('T')) {
          const datePart = dateValue.split('T')[0];

          return datePart;
        }
        
        // Handle simple date format from PostgreSQL (YYYY-MM-DD)
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
          console.log("Simple date format:", dateValue);
          return dateValue;
        }
        
        // Handle date with time but no T separator
        if (dateValue.includes(' ')) {
          const datePart = dateValue.split(' ')[0];
          console.log("Date with space separator:", dateValue, "->", datePart);
          return datePart;
        }
      }
      
      // Fallback to Date parsing for other formats
      const date = new Date(dateValue);
      if (isNaN(date.getTime())) {
        console.warn("Invalid date:", dateValue);
        return "";
      }
      
      const formatted = date.toISOString().split('T')[0];
      console.log("Parsed and formatted date:", dateValue, "->", formatted);
      return formatted;
    } catch (error) {
      console.error("Date formatting error:", error, "for value:", dateValue);
      return "";
    }
  };

  const form = useForm<FormData>({
    resolver: zodResolver(huntInvitationSchema),
    defaultValues: {
      title: initialData?.title || "",
      description: initialData?.description || "",
      huntDate: formatDateForInput(initialData?.huntDate),
      huntEndDate: formatDateForInput(initialData?.huntEndDate),
      huntTime: initialData?.huntTime || "",
      endTime: initialData?.endTime || "",
      meetingPoint: initialData?.meetingPoint || "",
      googleMapsAddress: initialData?.googleMapsAddress || "",

      allowedAnimals: initialData?.allowedAnimals || [],
      animalQuotas: initialData?.animalQuotas || {},
      securityDetails: initialData?.securityDetails || "",
      securityTemplate: initialData?.securityTemplate || "",
      wehuntCode: initialData?.wehuntCode || "",
      autoConnectAcceptedUsers: initialData?.autoConnectAcceptedUsers || false,
      huntLeaderName: initialData?.huntLeaderName || "",
      huntLeaderPhone: initialData?.huntLeaderPhone || "",
      huntLeaderEmail: initialData?.huntLeaderEmail || "",
      drivingInstructions: initialData?.drivingInstructions || "",
      additionalNotes: initialData?.additionalNotes || "",
      maxParticipants: initialData?.maxParticipants || undefined,
      requiresRsvp: initialData?.requiresRsvp ?? true,
      rsvpDeadline: formatDateForInput(initialData?.rsvpDeadline),
      isPublic: initialData?.isPublic || false,
      showParticipantsToAll: initialData?.showParticipantsToAll ?? true,
      propertyId: initialData?.propertyId || undefined,
      radioType: RADIO_TYPE_REVERSE_MAP[initialData?.radioType as keyof typeof RADIO_TYPE_REVERSE_MAP] || "öppen_kanal",
      radioFrequency: initialData?.radioFrequency || "",
    },
  });

  // Watch radio type for Pilotton detection
  const radioType = useWatch({
    control: form.control,
    name: "radioType",
    defaultValue: "öppen_kanal"
  });

  // Debug form values
  useEffect(() => {
    const subscription = form.watch((values) => {

    });
    return () => subscription.unsubscribe();
  }, [form]);

  const saveDraftMutation = useMutation({
    mutationFn: async (data: FormData & { headerImageUrl?: string; mapsUrl?: string; animalQuotas?: any }) => {
      // Preserve existing status if editing, otherwise set to "utkast"
      // BUT: If current status is "utkast", make sure it stays "utkast" when saving
      const currentStatus = initialData?.status || "utkast";
      const draftData = { ...data, status: currentStatus };
      
      console.log("SAVE DRAFT - Current status:", currentStatus);
      console.log("SAVE DRAFT - Draft data status:", draftData.status);
      console.log("SAVE DRAFT - Initial data:", initialData);
      
      console.log("=== DRAFT SAVE MUTATION START ===");
      console.log("Draft data:", draftData);
      console.log("Recipients to save with draft:", recipients);
      console.log("Initial data ID:", initialData?.id);
      
      // Save the invitation first
      let invitation: any;
      if (initialData?.id) {
        console.log("Updating existing invitation with ID:", initialData.id);
        const response = await apiRequest(`/api/hunt-invitations/${initialData.id}`, "PUT", draftData);
        invitation = await response.json();
        console.log("Update response:", invitation);
      } else {
        console.log("Creating new invitation");
        const response = await apiRequest("/api/hunt-invitations", "POST", draftData);
        invitation = await response.json();
        console.log("Create response:", invitation);
        console.log("Invitation ID:", invitation?.id);
      }
      
      // Now save recipients if we have an invitation ID
      const invitationId = invitation?.id || initialData?.id;
      if (invitationId) {
        console.log("About to save recipients for invitation ID:", invitationId);
        console.log("Recipients to save:", recipients);
        console.log("New recipients to save:", newRecipients);
        
        // In Phase 2/3, we need to save both existing recipients and new recipients
        const allRecipients = [...recipients, ...newRecipients];
        console.log("All recipients combined:", allRecipients);
        
        try {
          const recipientResponse = await apiRequest(`/api/hunt-invitations/${invitationId}/recipients`, "PUT", { recipients: allRecipients });
          console.log("Recipients saved successfully for draft, response:", recipientResponse);
          
          // Clear new recipients after successful save
          setNewRecipients([]);
          
        } catch (error) {
          console.error("Error saving recipients for draft:", error);
          throw error; // Re-throw so the mutation shows as failed
        }
      } else {
        console.error("No invitation ID found, cannot save recipients");
        throw new Error("No invitation ID found");
      }
      
      console.log("=== DRAFT SAVE MUTATION END ===");
      return invitation;
    },
    onSuccess: (savedInvitation) => {
      console.log("Draft save successful!", savedInvitation);
      toast({
        title: "Utkast sparat",
        description: "Ditt utkast har sparats framgångsrikt!",
      });
      
      // Invalidate queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ["/api/hunt-invitations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/hunt-invitations", initialData?.id] });
      
      // Force a data refresh without calling onSuccess (which might close the form)
      // onSuccess?.();
    },
    onError: (error) => {
      console.error("Save draft error:", error);
      toast({
        title: "Fel",
        description: "Kunde inte spara utkast. Försök igen.",
        variant: "destructive",
      });
    },
  });

  const sendInvitationMutation = useMutation({
    mutationFn: async (data: FormData & { headerImageUrl?: string; mapsUrl?: string; animalQuotas?: any }) => {
      // First create/update the invitation
      let invitation: any;
      if (initialData?.id) {
        invitation = await apiRequest(`/api/hunt-invitations/${initialData.id}`, "PUT", data);
      } else {
        invitation = await apiRequest("/api/hunt-invitations", "POST", data);
      }
      
      console.log("Created invitation in send mutation:", invitation);
      
      // Update recipients - ensure they are saved
      if (invitation?.id) {
        try {
          console.log("Saving recipients in send mutation:", recipients);
          await apiRequest(`/api/hunt-invitations/${invitation.id}/recipients`, "PUT", { recipients });
          console.log("Recipients saved successfully in send mutation");
        } catch (error) {
          console.error("Failed to save recipients:", error);
          throw error; // Re-throw so the mutation shows as failed
        }
      }
      
      // Send the invitation immediately
      if (invitation?.id) {
        return await apiRequest(`/api/hunt-invitations/${invitation.id}/send`, "POST", {});
      } else {
        throw new Error("Could not get invitation ID");
      }
    },
    onSuccess: (result: any) => {
      toast({
        title: "Inbjudan skickad",
        description: result.message || "Din jaktinbjudan har skickats framgångsrikt!",
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/hunt-invitations"] });
      onSuccess?.();
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: "Kunde inte skicka jaktinbjudan. Försök igen.",
        variant: "destructive",
      });
    },
  });

  const createInvitationMutation = useMutation({
    mutationFn: async (data: FormData & { headerImageUrl?: string; mapsUrl?: string; animalQuotas?: any }) => {
      if (initialData?.id) {
        return await apiRequest(`/api/hunt-invitations/${initialData.id}`, "PUT", data);
      } else {
        return await apiRequest("/api/hunt-invitations", "POST", data);
      }
    },
    onSuccess: async (invitation: any) => {
      console.log("Hunt invitation saved, invitation object:", invitation);
      console.log("Current recipients state:", recipients);
      
      // Update recipients - this ensures they are saved even when saving draft
      if (invitation?.id) {
        try {
          console.log("About to save recipients to invitation ID:", invitation.id);
          console.log("Recipients to save:", recipients);
          const result = await apiRequest(`/api/hunt-invitations/${invitation.id}/recipients`, "PUT", { recipients });
          console.log("Recipients saved successfully, result:", result);
        } catch (error) {
          console.error("Failed to save recipients, error:", error);
          console.error("Error details:", error.message);
        }
      } else {
        console.log("No invitation ID found, cannot save recipients");
      }
      
      toast({
        title: initialData?.id ? "Jaktinbjudan uppdaterad" : "Jaktinbjudan skapad",
        description: initialData?.id ? "Din jaktinbjudan har uppdaterats framgångsrikt!" : "Din jaktinbjudan har skapats framgångsrikt!",
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/hunt-invitations"] });
      onSuccess?.();
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: initialData?.id ? "Kunde inte uppdatera jaktinbjudan. Försök igen." : "Kunde inte skapa jaktinbjudan. Försök igen.",
        variant: "destructive",
      });
    },
  });

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  const processImageFile = (file: File) => {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setHeaderImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      toast({
        title: "Fel filtyp",
        description: "Endast bildfiler (JPG, PNG, GIF) är tillåtna",
        variant: "destructive",
      });
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    const imageFile = files.find(file => file.type.startsWith('image/'));
    
    if (imageFile) {
      processImageFile(imageFile);
    } else if (files.length > 0) {
      toast({
        title: "Fel filtyp",
        description: "Endast bildfiler (JPG, PNG, GIF) är tillåtna",
        variant: "destructive",
      });
    }
  };

  const addRecipient = () => {
    if (!currentEmail) {
      toast({
        title: "E-postadress krävs",
        description: "Du måste ange en e-postadress för att lägga till en mottagare.",
        variant: "destructive",
      });
      return;
    }
    
    if (!recipients.find(r => r.email === currentEmail) && !newRecipients.find(r => r.email === currentEmail)) {
      const newRecipient = { email: currentEmail, name: currentName || undefined, assignedStands: [] };
      
      // If editing an active invitation (Phase 2 or Phase 3), track as new recipient
      if (initialData?.status === "active" || initialData?.status === "skickad") {
        setNewRecipients([...newRecipients, newRecipient]);
      } else {
        setRecipients([...recipients, newRecipient]);
      }
      
      setCurrentEmail("");
      setCurrentName("");
    }
  };

  const removeRecipient = (email: string) => {
    setRecipients(recipients.filter(r => r.email !== email));
    setNewRecipients(newRecipients.filter(r => r.email !== email));
  };



  const removeStandFromRecipient = (recipientIndex: number, standIndex: number) => {
    const updated = [...recipients];
    updated[recipientIndex].assignedStands = updated[recipientIndex].assignedStands?.filter((_, i) => i !== standIndex) || [];
    setRecipients(updated);
  };

  // Calculate number of hunt days
  const getHuntDays = () => {
    const huntDate = form.watch("huntDate");
    const huntEndDate = form.watch("huntEndDate");
    
    if (!huntDate || !huntEndDate) return 1;
    
    const start = new Date(huntDate);
    const end = new Date(huntEndDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    
    return diffDays;
  };

  const huntDays = getHuntDays();
  const isMultiDay = huntDays > 1;

  // Check for duplicate stand assignments per day
  const getDuplicateStandWarnings = () => {
    const warnings: string[] = [];

    if (!isMultiDay) {
      // Single day logic (existing)
      const standAssignments: { [key: string]: string[] } = {};
      
      recipients.forEach((recipient) => {
        recipient.assignedStands?.forEach((stand) => {
          if (stand.standName) {
            const standKey = stand.standName.toLowerCase().trim();
            if (!standAssignments[standKey]) {
              standAssignments[standKey] = [];
            }
            standAssignments[standKey].push(recipient.name || recipient.email);
          }
        });
      });

      Object.entries(standAssignments).forEach(([standName, assignedTo]) => {
        if (assignedTo.length > 1) {
          warnings.push(`Pass "${standName}" är tilldelat till: ${assignedTo.join(', ')}`);
        }
      });
    } else {
      // Multi-day logic - check duplicates per day
      for (let day = 1; day <= huntDays; day++) {
        const dayStandAssignments: { [key: string]: string[] } = {};
        
        recipients.forEach((recipient) => {
          recipient.assignedStands?.forEach((stand) => {
            if (stand.standName && stand.day === day) {
              const standKey = stand.standName.toLowerCase().trim();
              if (!dayStandAssignments[standKey]) {
                dayStandAssignments[standKey] = [];
              }
              dayStandAssignments[standKey].push(recipient.name || recipient.email);
            }
          });
        });

        Object.entries(dayStandAssignments).forEach(([standName, assignedTo]) => {
          if (assignedTo.length > 1) {
            warnings.push(`Dag ${day} - Pass "${standName}" är tilldelat till: ${assignedTo.join(', ')}`);
          }
        });
      }
    }

    return warnings;
  };

  const duplicateWarnings = getDuplicateStandWarnings();

  const addStandToRecipient = (recipientIndex: number, day: number = 1) => {
    const updated = [...recipients];
    if (!updated[recipientIndex].assignedStands) {
      updated[recipientIndex].assignedStands = [];
    }
    
    const existingStands = updated[recipientIndex].assignedStands!;
    const dayStands = existingStands.filter(s => s.day === day || (!s.day && day === 1));
    const nextNumber = dayStands.length + 1;
    
    const standDescription = isMultiDay ? `Dag ${day}, Såt ${nextNumber}` : `Såt ${nextNumber}`;
    
    updated[recipientIndex].assignedStands = [
      ...existingStands,
      { standName: "", description: standDescription, day: day }
    ];
    setRecipients(updated);
  };

  const updateRecipientStand = (recipientIndex: number, standIndex: number, field: 'standName' | 'description' | 'day', value: string | number) => {
    const updated = [...recipients];
    if (!updated[recipientIndex].assignedStands) {
      updated[recipientIndex].assignedStands = [];
    }
    updated[recipientIndex].assignedStands![standIndex] = {
      ...updated[recipientIndex].assignedStands![standIndex],
      [field]: value
    };
    setRecipients(updated);
  };

  const parseCSV = (csvText: string): Array<{ email: string; name?: string }> => {
    const lines = csvText.split('\n').filter(line => line.trim());
    const contacts: Array<{ email: string; name?: string }> = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      // Handle both comma and semicolon separators
      const parts = line.split(/[,;]/).map(part => part.trim().replace(/"/g, ''));
      
      if (parts.length >= 1) {
        const email = parts[0];
        const name = parts[1] || undefined;
        
        // Basic email validation
        if (email.includes('@') && email.includes('.')) {
          contacts.push({ email, name });
        }
      }
    }
    
    return contacts;
  };

  const handleCSVUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const csvText = e.target?.result as string;
        const newContacts = parseCSV(csvText);
        
        // Merge with existing recipients, avoiding duplicates
        const existingEmails = new Set(recipients.map(r => r.email));
        const uniqueNewContacts = newContacts.filter(contact => !existingEmails.has(contact.email));
        
        const formattedContacts = uniqueNewContacts.map(contact => ({
          ...contact,
          assignedStands: []
        }));
        setRecipients([...recipients, ...formattedContacts]);
        
        toast({
          title: "Kontakter importerade",
          description: `${uniqueNewContacts.length} nya kontakter har lagts till.`,
        });
      } catch (error) {
        toast({
          title: "Fel vid import",
          description: "Kunde inte läsa CSV-filen. Kontrollera att formatet är korrekt.",
          variant: "destructive",
        });
      }
    };
    
    reader.readAsText(file);
    // Reset file input
    if (csvInputRef.current) {
      csvInputRef.current.value = '';
    }
  };

  const downloadSampleCSV = () => {
    const sampleData = "email,namn\njohn.doe@example.com,John Doe\njane.smith@example.com,Jane Smith\ntest.user@example.com,Test User";
    const blob = new Blob([sampleData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kontaktlista_mall.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const addAnimalQuota = (species: string) => {
    if (!animalQuotas[species]) {
      setAnimalQuotas(prev => ({
        ...prev,
        [species]: { count: 1, details: "", subtypes: {} }
      }));
    }
  };

  const addSubtypeQuota = (species: string, subtype: string) => {
    setAnimalQuotas(prev => ({
      ...prev,
      [species]: {
        ...prev[species],
        subtypes: {
          ...prev[species]?.subtypes,
          [subtype]: { count: 1, details: "" }
        }
      }
    }));
  };

  const updateSubtypeQuota = (species: string, subtype: string, field: 'count' | 'details', value: number | string) => {
    setAnimalQuotas(prev => ({
      ...prev,
      [species]: {
        ...prev[species],
        subtypes: {
          ...prev[species]?.subtypes,
          [subtype]: {
            ...prev[species]?.subtypes?.[subtype],
            [field]: value
          }
        }
      }
    }));
  };

  const removeSubtypeQuota = (species: string, subtype: string) => {
    setAnimalQuotas(prev => {
      const updated = { ...prev };
      if (updated[species]?.subtypes) {
        delete updated[species].subtypes[subtype];
      }
      return updated;
    });
  };

  const updateAnimalQuota = (species: string, field: 'count' | 'details', value: number | string) => {
    setAnimalQuotas(prev => ({
      ...prev,
      [species]: {
        ...prev[species],
        [field]: value
      }
    }));
  };

  const removeAnimalQuota = (species: string) => {
    setAnimalQuotas(prev => {
      const updated = { ...prev };
      delete updated[species];
      return updated;
    });
  };

  const loadSecurityTemplate = () => {
    if (securityData && typeof securityData === 'object' && 'template' in securityData) {
      const radioFrequency = form.getValues("radioFrequency") || "";
      const huntLeaderName = form.getValues("huntLeaderName") || "";
      const huntLeaderPhone = form.getValues("huntLeaderPhone") || "";
      const huntLeaderEmail = form.getValues("huntLeaderEmail") || "";
      
      // Get primary hunt host if huntLeaderName is empty
      const primaryHost = huntHosts.find(host => host.isPrimaryContact) || huntHosts[0];
      const leaderName = huntLeaderName || primaryHost?.name || "";
      const leaderPhone = huntLeaderPhone || primaryHost?.phone || "";
      const leaderEmail = huntLeaderEmail || primaryHost?.email || "";
      
      const template = (securityData as any).template
        .replace(/\[RADIOKANAL\]/g, radioFrequency)
        .replace(/\[JAKTLEDARE\]/g, leaderName)
        .replace(/\[JAKTLEDARE_TELEFON\]/g, leaderPhone)
        .replace(/\[JAKTLEDARE_EMAIL\]/g, leaderEmail);
      
      form.setValue("securityDetails", template);
      setUseSecurityTemplate(true);
    }
  };

  const isCoordinates = (input: string): boolean => {
    // Check for common coordinate formats: "lat,lng" or "lat, lng"
    const coordPattern = /^-?\d+\.?\d*\s*,\s*-?\d+\.?\d*$/;
    return coordPattern.test(input.trim());
  };

  const generateMapsUrl = (location: string): string => {
    if (!location.trim()) return "";
    
    if (isCoordinates(location)) {
      // Clean coordinates format
      const cleanCoords = location.replace(/\s/g, "");
      return `https://www.google.com/maps/search/?api=1&query=${cleanCoords}`;
    } else {
      // Address format
      const encodedAddress = encodeURIComponent(location.trim());
      return `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
    }
  };

  const handleLocationChange = (value: string) => {
    setLocationInput(value);
    const url = generateMapsUrl(value);
    setMapsUrl(url);
    
    // Save to form field
    form.setValue("googleMapsAddress", value);
    
    if (url) {
      // Auto-generate driving instructions with Google Maps link
      const instructions = `Navigera till: ${value}\n\nGoogle Maps länk: ${url}\n\nYtterligare instruktioner:\n`;
      form.setValue("drivingInstructions", instructions);
    }
  };

  const addHuntHost = () => {
    setHuntHosts([...huntHosts, { name: "", phone: "", email: "", isPrimaryContact: false }]);
  };

  const removeHuntHost = (index: number) => {
    if (huntHosts.length > 1) {
      const updated = huntHosts.filter((_, i) => i !== index);
      // If we removed the primary contact, make the first one primary
      if (huntHosts[index].isPrimaryContact && updated.length > 0) {
        updated[0].isPrimaryContact = true;
      }
      setHuntHosts(updated);
    }
  };

  const updateHuntHost = (index: number, field: keyof typeof huntHosts[0], value: string | boolean) => {
    const updated = [...huntHosts];
    if (field === 'isPrimaryContact' && value === true) {
      // Only one can be primary contact
      updated.forEach((host, i) => {
        host.isPrimaryContact = i === index;
      });
    } else {
      (updated[index] as any)[field] = value;
    }
    setHuntHosts(updated);
  };

  const onSubmit = (data: FormData) => {
    const formData = convertFormDataForServer(data);
    createInvitationMutation.mutate(formData as any);
  };

  const convertFormDataForServer = (data: any) => {
    // Handle date fields - convert to ISO strings or null
    const huntDateConverted = data.huntDate && typeof data.huntDate === 'string' && data.huntDate.trim() !== '' ? new Date(data.huntDate).toISOString() : null;
    const rsvpDeadlineConverted = data.rsvpDeadline && typeof data.rsvpDeadline === 'string' && data.rsvpDeadline.trim() !== '' ? new Date(data.rsvpDeadline).toISOString() : null;
    const huntEndDateConverted = data.huntEndDate && typeof data.huntEndDate === 'string' && data.huntEndDate.trim() !== '' ? new Date(data.huntEndDate).toISOString() : null;
    
    // Handle time fields - convert empty strings to null
    const huntTimeConverted = data.huntTime && typeof data.huntTime === 'string' && data.huntTime.trim() !== '' ? data.huntTime : null;
    const endTimeConverted = data.endTime && typeof data.endTime === 'string' && data.endTime.trim() !== '' ? data.endTime : null;
    
    // Extract allowed animals from animalQuotas to ensure consistency
    const allowedAnimals = Object.keys(animalQuotas);
    
    // Convert radio type from form display value to database value
    const radioTypeForDb = data.radioType ? RADIO_TYPE_MAP[data.radioType as keyof typeof RADIO_TYPE_MAP] : undefined;
    
    const converted = {
      ...data,
      huntDate: huntDateConverted,
      huntEndDate: huntEndDateConverted,
      rsvpDeadline: rsvpDeadlineConverted,
      huntTime: huntTimeConverted,
      endTime: endTimeConverted,
      allowedAnimals, // Sync with animalQuotas
      animalQuotas,
      huntHosts,
      radioType: radioTypeForDb, // Convert to database format
      ...(headerImage && { headerImageUrl: headerImage }),
      ...(mapsUrl && { mapsUrl }),
    };
    
    return converted;
  };

  const handleSaveDraft = async () => {
    const data = form.getValues();
    const convertedData = convertFormDataForServer(data);
    
    // Preserve existing status if editing, otherwise set to "utkast"
    const currentStatus = initialData?.status || "utkast";
    const formData = {
      ...convertedData,
      status: currentStatus
    };
    
    saveDraftMutation.mutate(formData as any);
  };

  const handleSendNow = async (specificRecipients?: Array<{ email: string; name?: string; assignedStands?: Array<{standName: string, description: string}> }>) => {
    const recipientsToSend = specificRecipients || recipients;
    
    if (recipientsToSend.length === 0) {
      toast({
        title: "Inga mottagare",
        description: "Du måste lägga till minst en mottagare för att skicka inbjudan.",
        variant: "destructive",
      });
      return;
    }

    // Validate form before sending
    const isValid = await form.trigger();
    if (!isValid) {
      toast({
        title: "Formulärfel",
        description: "Vänligen korrigera felen i formuläret innan du skickar.",
        variant: "destructive",
      });
      return;
    }

    const data = form.getValues();
    const formData = convertFormDataForServer(data);
    
    // If sending to specific recipients, include them in the form data
    if (specificRecipients) {
      const formattedRecipients = specificRecipients.map(recipient => ({
        recipientEmail: recipient.email,
        recipientName: recipient.name || null,
        assignedStands: JSON.stringify(recipient.assignedStands || [])
      }));
      formData.recipients = formattedRecipients;
    }
    
    sendInvitationMutation.mutate(formData as any);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">

      {/* Header Image Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Camera className="h-5 w-5 -mt-1.5" />
            Rubrikbild
          </CardTitle>
        </CardHeader>
        <CardContent>
          {headerImage ? (
            <div className="relative">
              <img 
                src={headerImage} 
                alt="Header" 
                className="w-full h-48 object-cover rounded-lg"
              />
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="absolute top-2 right-2"
                onClick={() => setHeaderImage(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div 
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                isDragOver 
                  ? 'border-orange-400 bg-orange-50' 
                  : 'border-gray-300 hover:border-gray-400'
              }`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <Camera className={`h-12 w-12 mx-auto mb-4 ${
                isDragOver ? 'text-orange-500' : 'text-gray-400'
              }`} />
              <p className={`mb-2 ${
                isDragOver ? 'text-orange-700' : 'text-gray-600'
              }`}>
                {isDragOver ? 'Släpp bilden här' : 'Klicka eller dra och släpp en bild'}
              </p>
              <p className="text-sm text-gray-500">PNG, JPG upp till 10MB</p>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
        </CardContent>
      </Card>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <FileText className="h-5 w-5 -mt-1.5" />
                Grundläggande information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rubrik *</FormLabel>
                    <FormControl>
                      <Input placeholder="T.ex. Älgjakt Bergsvik 2024" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Beskrivning</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Beskriv jakten, vad deltagarna kan förvänta sig..." 
                        className="min-h-[100px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

            </CardContent>
          </Card>

          {/* Hunt Hosts */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Users className="h-5 w-5 -mt-1.5" />
                Jaktvärd
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {huntHosts.map((host, index) => (
                <div key={index} className="p-4 border rounded-lg space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="font-medium">Jaktvärd {index + 1}</h4>
                    {huntHosts.length > 1 && (
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm"
                        onClick={() => removeHuntHost(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-medium">Namn *</label>
                      <Input
                        placeholder="Förnamn Efternamn"
                        value={host.name}
                        onChange={(e) => updateHuntHost(index, 'name', e.target.value)}
                      />
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium">Telefon</label>
                      <Input
                        placeholder="070-123 45 67"
                        value={host.phone}
                        onChange={(e) => updateHuntHost(index, 'phone', e.target.value)}
                      />
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium">E-post</label>
                      <Input
                        type="email"
                        placeholder="namn@exempel.se"
                        value={host.email}
                        onChange={(e) => updateHuntHost(index, 'email', e.target.value)}
                      />
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={host.isPrimaryContact}
                      onCheckedChange={(checked) => updateHuntHost(index, 'isPrimaryContact', checked as boolean)}
                    />
                    <label className="text-sm font-medium">
                      Primär kontakt (svar på inbjudan går till denna e-post)
                    </label>
                  </div>
                </div>
              ))}
              
              <Button 
                type="button" 
                variant="outline" 
                onClick={addHuntHost}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                Lägg till fler jaktvärdar
              </Button>
            </CardContent>
          </Card>

          {/* Property Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <MapPin className="h-5 w-5 -mt-1.5" />
                Jaktmark
              </CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="propertyId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Jaktmark</FormLabel>
                    <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Välj jaktmark (valfritt)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {properties.map((property: any) => (
                          <SelectItem key={property.id} value={property.id.toString()}>
                            {property.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Date and Time */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Calendar className="h-5 w-5 -mt-1.5" />
                Datum och tid
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="huntDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Startdatum *</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="huntEndDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Slutdatum</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormDescription>
                        Lämna tomt för endagsjakt
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="huntTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Starttid</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="endTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sluttid</FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="rsvpDeadline"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sista svarsdatum</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormDescription>
                      När ska deltagarna senast svara på inbjudan?
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Location and Meeting */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <MapPin className="h-5 w-5 -mt-1.5" />
                Plats och samlingsplats
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="meetingPoint"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Samlingsplats</FormLabel>
                    <FormControl>
                      <Input placeholder="T.ex. Bergsvik skjutbana, parkering" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Navigation Integration */}
              <div className="space-y-3">
                <label className="text-sm font-medium">Navigering med OpenStreetMap</label>
                <div className="space-y-2">
                  <Input
                    placeholder="Ange adress eller koordinater (t.ex. 59.3293, 18.0686)"
                    value={locationInput}
                    onChange={(e) => handleLocationChange(e.target.value)}
                  />
                  <p className="text-xs text-gray-600">
                    Skriv in en adress eller koordinater. 
                    Detta genererar automatiskt en navigeringslänk för deltagarna.
                  </p>
                  
                  {mapsUrl && (
                    <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
                      <MapPin className="h-4 w-4 text-blue-600" />
                      <span className="text-sm text-blue-700">Navigeringslänk skapad</span>
                      <a 
                        href={mapsUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 text-sm underline"
                      >
                        Testa länk
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <FormField
                control={form.control}
                name="drivingInstructions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Körbeskrivning</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Detaljerad beskrivning av hur man tar sig till platsen..."
                        className="min-h-[100px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>
                      Ytterligare instruktioner som komplement till Google Maps länken ovan.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Hunt Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Shield className="h-5 w-5 -mt-1.5" />
                Jaktdetaljer
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="allowedAnimals"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tillåtna djur att jaga</FormLabel>
                    <div className="space-y-4 p-4 border rounded-lg">
                      {/* Klövvilt section */}
                      <div>
                        <h6 className="text-sm font-semibold text-gray-700 mb-2">Klövvilt</h6>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {SPECIES_CATEGORIES.KLÖVVILT.map((species) => (
                            <div key={species} className="flex items-center space-x-2">
                              <Checkbox
                                id={species}
                                checked={field.value?.includes(species) || false}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    field.onChange([...(field.value || []), species]);
                                    addAnimalQuota(species);
                                  } else {
                                    field.onChange(field.value?.filter(s => s !== species) || []);
                                    removeAnimalQuota(species);
                                  }
                                }}
                              />
                              <label htmlFor={species} className="text-sm capitalize">
                                {species}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Småvilt section */}
                      <div>
                        <h6 className="text-sm font-semibold text-gray-700 mb-2">Småvilt</h6>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {SPECIES_CATEGORIES.SMÅVILT.map((species) => (
                            <div key={species} className="flex items-center space-x-2">
                              <Checkbox
                                id={species}
                                checked={field.value?.includes(species) || false}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    field.onChange([...(field.value || []), species]);
                                    addAnimalQuota(species);
                                  } else {
                                    field.onChange(field.value?.filter(s => s !== species) || []);
                                    removeAnimalQuota(species);
                                  }
                                }}
                              />
                              <label htmlFor={species} className="text-sm capitalize">
                                {species}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Rovdjur section */}
                      <div>
                        <h6 className="text-sm font-semibold text-gray-700 mb-2">Rovdjur</h6>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {SPECIES_CATEGORIES.ROVDJUR.map((species) => (
                            <div key={species} className="flex items-center space-x-2">
                              <Checkbox
                                id={species}
                                checked={field.value?.includes(species) || false}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    field.onChange([...(field.value || []), species]);
                                    addAnimalQuota(species);
                                  } else {
                                    field.onChange(field.value?.filter(s => s !== species) || []);
                                    removeAnimalQuota(species);
                                  }
                                }}
                              />
                              <label htmlFor={species} className="text-sm capitalize">
                                {species}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Fågel section */}
                      <div>
                        <h6 className="text-sm font-semibold text-gray-700 mb-2">Fågel</h6>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                          {SPECIES_CATEGORIES.FÅGEL.map((species) => (
                            <div key={species} className="flex items-center space-x-2">
                              <Checkbox
                                id={species}
                                checked={field.value?.includes(species) || false}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    field.onChange([...(field.value || []), species]);
                                    addAnimalQuota(species);
                                  } else {
                                    field.onChange(field.value?.filter(s => s !== species) || []);
                                    removeAnimalQuota(species);
                                  }
                                }}
                              />
                              <label htmlFor={species} className="text-sm capitalize">
                                {species}
                              </label>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Animal Quotas */}
              {Object.keys(animalQuotas).length > 0 && (
                <div className="space-y-4">
                  <h4 className="text-sm font-medium">Antal och krav per djurart</h4>
                  {Object.entries(animalQuotas).map(([species, quota]) => (
                    <div key={species} className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h5 className="font-medium capitalize">{species}</h5>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeAnimalQuota(species)}
                          className="text-red-600"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium">Antal</label>
                          <Input
                            type="number"
                            min="0"
                            value={quota.count}
                            onChange={(e) => updateAnimalQuota(species, 'count', parseInt(e.target.value) || 0)}
                            placeholder="Antal tillåtna"
                          />
                        </div>
                        
                        <div>
                          <label className="text-sm font-medium">Specifika krav</label>
                          <Input
                            value={quota.details}
                            onChange={(e) => updateAnimalQuota(species, 'details', e.target.value)}
                            placeholder={
                              securityData?.speciesQuotas?.[species]?.defaultDetails || 
                              "T.ex. minst 4 horn, tjur över 3 år"
                            }
                          />
                        </div>
                      </div>
                      
                      {securityData?.speciesQuotas?.[species]?.suggestions && (
                        <div className="flex flex-wrap gap-1">
                          {securityData.speciesQuotas[species].suggestions.map((suggestion: string) => (
                            <Badge
                              key={suggestion}
                              variant="outline"
                              className="cursor-pointer hover:bg-gray-100"
                              onClick={() => updateAnimalQuota(species, 'details', suggestion)}
                            >
                              {suggestion}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {/* Subtypes section */}
                      {securityData?.speciesQuotas?.[species]?.subtypes && (
                        <div className="mt-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <h6 className="text-sm font-medium text-gray-700">Underarter</h6>
                            <select
                              className="text-sm border rounded px-2 py-1"
                              onChange={(e) => {
                                if (e.target.value) {
                                  addSubtypeQuota(species, e.target.value);
                                  e.target.value = "";
                                }
                              }}
                            >
                              <option value="">Lägg till underart...</option>
                              {Object.entries(securityData.speciesQuotas[species].subtypes).map(([subtypeKey, subtypeData]: [string, any]) => (
                                <option key={subtypeKey} value={subtypeKey}>
                                  {subtypeData.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {quota.subtypes && Object.entries(quota.subtypes).map(([subtype, subtypeQuota]) => {
                            const subtypeConfig = securityData.speciesQuotas[species].subtypes[subtype];
                            return (
                              <div key={subtype} className="border-l-2 border-gray-200 pl-4 space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-medium">{subtypeConfig?.label || subtype}</span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeSubtypeQuota(species, subtype)}
                                    className="text-red-600 h-6 w-6 p-0"
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <Input
                                      type="number"
                                      min="0"
                                      value={subtypeQuota.count}
                                      onChange={(e) => updateSubtypeQuota(species, subtype, 'count', parseInt(e.target.value) || 0)}
                                      placeholder="Antal"
                                      className="text-sm"
                                    />
                                  </div>
                                  <div>
                                    <Input
                                      value={subtypeQuota.details}
                                      onChange={(e) => updateSubtypeQuota(species, subtype, 'details', e.target.value)}
                                      placeholder={subtypeConfig?.defaultDetails || "Krav"}
                                      className="text-sm"
                                    />
                                  </div>
                                </div>

                                {subtypeConfig?.suggestions && (
                                  <div className="flex flex-wrap gap-1">
                                    {subtypeConfig.suggestions.map((suggestion: string) => (
                                      <Badge
                                        key={suggestion}
                                        variant="outline"
                                        className="cursor-pointer hover:bg-gray-100 text-xs"
                                        onClick={() => updateSubtypeQuota(species, subtype, 'details', suggestion)}
                                      >
                                        {suggestion}
                                      </Badge>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Hunt Leader Contact */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <User className="h-5 w-5 -mt-1.5" />
                Jaktledare kontaktinfo
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="huntLeaderName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Namn</FormLabel>
                      <FormControl>
                        <Input placeholder="Jaktledarens namn" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="huntLeaderPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefon</FormLabel>
                      <FormControl>
                        <Input placeholder="070-123 45 67" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="huntLeaderEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>E-post</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="jaktledare@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>


            </CardContent>
          </Card>

          {/* Radio */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Radio className="h-5 w-5 -mt-1.5" />
                Radio
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="radioType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Typ av radiokommunikation</FormLabel>
                    <FormControl>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger>
                          <SelectValue placeholder="Välj radiotyp" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="öppen_kanal">Öppen kanal</SelectItem>
                          <SelectItem value="pilotton">Pilotton</SelectItem>
                          <SelectItem value="ingen">Ingen radio</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormDescription>
                      Välj typ av radiokommunikation för jakten.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {(radioType === "öppen_kanal" || radioType === "pilotton") && (
                <FormField
                  control={form.control}
                  name="radioFrequency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {radioType === "pilotton" ? "Pilottonkanal och frekvens" : "Radiokanal"}
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder={radioType === "pilotton" ? "Kanal 2, 155.500 MHz" : "Kanal 1"}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        {radioType === "pilotton" 
                          ? "Ange både kanal och frekvens för pilotton"
                          : "Ange vilken kanal som ska användas för jakten"
                        }
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {radioType === "pilotton" && (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium mb-3">Pilottoninstruktioner för vanliga radioapparater</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* Motorola TLKR Series */}
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">Motorola TLKR T80/T92</span>
                          <a 
                            href="https://www.motorolasolutions.com/content/dam/msi/docs/products/two_way_radios/consumer_radios/tlkr_series/tlkr_t80_extreme/static_files/tlkr_t80_extreme_user_guide_swedish.pdf"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-xs"
                          >
                            Instruktioner →
                          </a>
                        </div>
                        <p className="text-xs text-gray-600">Populär i Sverige. Meny → CTCSS för pilotton</p>
                      </div>

                      {/* Baofeng UV-5R */}
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">Baofeng UV-5R</span>
                          <a 
                            href="https://www.miklor.com/uv5r/pdf/UV-5R_Manual.pdf"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-xs"
                          >
                            Instruktioner →
                          </a>
                        </div>
                        <p className="text-xs text-gray-600">Meny 13 (R-CTCS) och Meny 14 (T-CTCS)</p>
                      </div>

                      {/* Midland G7 Pro */}
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">Midland G7 Pro</span>
                          <a 
                            href="https://www.midlandeurope.com/download/g7-pro-manual/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-xs"
                          >
                            Instruktioner →
                          </a>
                        </div>
                        <p className="text-xs text-gray-600">Godkänd för Sverige. Pilotton via menyknapp</p>
                      </div>

                      {/* Kenwood TH-D75A */}
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">Kenwood TH-D75A</span>
                          <a 
                            href="https://www.kenwood.com/i/products/info/amateur/th-d75/pdf/th-d75_instruction_manual_e.pdf"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-xs"
                          >
                            Instruktioner →
                          </a>
                        </div>
                        <p className="text-xs text-gray-600">Professionell radio populär bland jägare</p>
                      </div>

                      {/* Yaesu FT-4XE */}
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">Yaesu FT-4XE</span>
                          <a 
                            href="https://www.yaesu.com/downloadFile.cfm?FileID=16129&FileCatID=158"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-xs"
                          >
                            Instruktioner →
                          </a>
                        </div>
                        <p className="text-xs text-gray-600">Licensfri 446 MHz med CTCSS-stöd</p>
                      </div>

                      {/* Icom IC-F29DR */}
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">Icom IC-F29DR</span>
                          <a 
                            href="https://www.icom.co.jp/world/support/download/manual/pdf/IC-F29DR_F29DT_E_1.pdf"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-xs"
                          >
                            Instruktioner →
                          </a>
                        </div>
                        <p className="text-xs text-gray-600">Digital radio med CTCSS/DCS-stöd</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                    <h5 className="text-sm font-medium text-blue-900 mb-2">Vanliga pilottonfrekvenser i Sverige</h5>
                    <p className="text-sm text-blue-800">67.0, 71.9, 74.4, 77.0, 79.7, 82.5, 88.5, 94.8, 100.0, 103.5 Hz</p>
                    <p className="text-xs text-blue-600 mt-1">Välj samma frekvens för alla deltagare i jakten</p>
                  </div>
                </div>
              )}

              {radioType === "öppen_kanal" && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <p className="text-sm text-blue-800">
                    <strong>Öppen kanal:</strong> All kommunikation sker på samma kanal. 
                    Håll kommunikationen kort och tydlig. Vänta på paus innan du sänder.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Safety and Rules */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Shield className="h-5 w-5 -mt-1.5" />
                Säkerhet och regler
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="securityDetails"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel>Säkerhetsdetaljer</FormLabel>
                      {securityData?.template && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={loadSecurityTemplate}
                        >
                          <Shield className="h-4 w-4 mr-1" />
                          Använd säkerhetsmall
                        </Button>
                      )}
                    </div>
                    <FormControl>
                      <Textarea 
                        placeholder="Viktiga säkerhetsregler, skjutsektorer, varningar..."
                        className="min-h-[150px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>
                      Ange viktiga säkerhetsregler för jakten. Klicka på "Använd säkerhetsmall" för en förifylld mall som du kan anpassa.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="wehuntCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>WeHunt kod</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="T.ex. WH2024-ABC123"
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>
                      Ange WeHunt kod för att integrera med WeHunt appen för spårning och kommunikation.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>



          {/* Additional Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Ytterligare inställningar</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="maxParticipants"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Max antal deltagare</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        min="1"
                        placeholder="Lämna tomt för obegränsat"
                        {...field}
                        onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="additionalNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ytterligare information</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Annan viktig information för deltagarna..."
                        className="min-h-[100px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex items-center space-x-6">
                <FormField
                  control={form.control}
                  name="requiresRsvp"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Kräv OSA</FormLabel>
                        <FormDescription>
                          Deltagare måste svara på inbjudan
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isPublic"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Offentlig inbjudan</FormLabel>
                        <FormDescription>
                          Synlig för alla användare
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="autoConnectAcceptedUsers"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>Anslut jägare automatiskt</FormLabel>
                        <FormDescription>
                          Jägare som accepterar inbjudan läggs automatiskt till som vänner i Huntbase
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="showParticipantsToAll"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Visa deltagare för alla</FormLabel>
                      <FormDescription>
                        Låt alla deltagare se vem som har svarat på inbjudan
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Recipients */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Send className="h-5 w-5 -mt-1.5" />
                Mottagare
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Manual entry */}
              <div className="flex gap-2">
                <Input
                  placeholder="Namn (valfritt)"
                  value={currentName}
                  onChange={(e) => setCurrentName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addRecipient())}
                />
                <Input
                  placeholder="E-postadress *"
                  type="email"
                  value={currentEmail}
                  onChange={(e) => setCurrentEmail(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addRecipient())}
                  required
                />
                <Button type="button" onClick={addRecipient} disabled={!currentEmail}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {/* CSV Import */}
              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-medium">Importera från CSV-fil</h4>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={downloadSampleCSV}
                  >
                    <Download className="h-4 w-4 mr-1" />
                    Ladda ner mall
                  </Button>
                </div>
                
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => csvInputRef.current?.click()}
                    className="flex-1"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Välj CSV-fil
                  </Button>
                </div>
                
                <p className="text-xs text-gray-600 mt-2">
                  CSV-format: email,namn (en kontakt per rad). Namn är valfritt.
                </p>
                
                <input
                  ref={csvInputRef}
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleCSVUpload}
                  className="hidden"
                />
              </div>

              {recipients.length > 0 && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">
                      {(initialData?.status === "active" || initialData?.status === "skickad") ? 
                        `${recipients.length} deltagare som har svarat` : 
                        `${recipients.length} mottagare tillagda`
                      }
                    </span>
                    {(initialData?.status !== "active" && initialData?.status !== "skickad") && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setRecipients([])}
                        className="text-red-600 hover:text-red-700"
                      >
                        <X className="h-4 w-4 mr-1" />
                        Rensa alla
                      </Button>
                    )}
                  </div>
                  
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {recipients.map((recipient, index) => (
                      <div key={index} className={`border rounded-lg p-3 ${(initialData?.status === "active" || initialData?.status === "skickad") ? "bg-blue-50 border-blue-200" : "bg-gray-50"}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex-1">
                            <div className="font-bold text-sm">{recipient.name || recipient.email}</div>
                            {recipient.name && (
                              <div className="text-xs text-gray-600">{recipient.email}</div>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {!isMultiDay && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => addStandToRecipient(index)}
                                disabled={(recipient.assignedStands?.length || 0) >= 4}
                                className="h-7 px-2 text-xs"
                              >
                                <Plus className="h-3 w-3 mr-1" />
                                Pass
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeRecipient(recipient.email)}
                              className="text-red-600 hover:text-red-700 h-7 px-2"
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                        
                        {/* Multi-day or single-day stand assignment view */}
                        <div className="mt-2">
                          {isMultiDay ? (
                            // Multi-day view - horizontal layout
                            <div className="grid grid-cols-2 gap-2">
                              {Array.from({length: huntDays}, (_, dayIndex) => {
                                const day = dayIndex + 1;
                                const dayStands = recipient.assignedStands?.filter(s => s.day === day || (!s.day && day === 1)) || [];
                                
                                return (
                                  <div key={day} className="border rounded p-2 bg-gray-50">
                                    <div className="flex items-center justify-between mb-1">
                                      <span className="text-xs font-medium text-gray-700">Dag {day}</span>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => addStandToRecipient(index, day)}
                                        className="h-4 w-4 p-0 text-blue-600"
                                      >
                                        <Plus className="h-3 w-3" />
                                      </Button>
                                    </div>
                                    {dayStands.length === 0 ? (
                                      <span className="text-xs text-gray-400 italic block text-center py-1">Inga pass</span>
                                    ) : (
                                      <div className="space-y-1">
                                        {dayStands.map((stand, standLocalIndex) => {
                                          const globalIndex = recipient.assignedStands?.findIndex(s => s === stand) || 0;
                                          return (
                                            <div key={globalIndex} className="flex items-center gap-1 bg-white border rounded px-1 py-1">
                                              <Input
                                                placeholder="Pass..."
                                                value={stand.standName || ""}
                                                onChange={(e) => updateRecipientStand(index, globalIndex, 'standName', e.target.value)}
                                                className="h-5 text-xs flex-1 px-1"
                                              />
                                              <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeStandFromRecipient(index, globalIndex)}
                                                className="text-red-600 hover:text-red-700 h-5 w-5 p-0"
                                              >
                                                <X className="h-2 w-2" />
                                              </Button>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            // Single day view (existing)
                            recipient.assignedStands && recipient.assignedStands.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {recipient.assignedStands.map((stand, standIndex) => (
                                  <div key={standIndex} className="flex items-center gap-1 bg-white border rounded px-2 py-1">
                                    <span className="text-xs text-gray-600">{stand.description}:</span>
                                    <Input
                                      placeholder="Torn24..."
                                      value={stand.standName || ""}
                                      onChange={(e) => updateRecipientStand(index, standIndex, 'standName', e.target.value)}
                                      className="h-6 text-xs w-20 px-1"
                                    />
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => removeStandFromRecipient(index, standIndex)}
                                      className="text-red-600 hover:text-red-700 h-6 w-6 p-0"
                                    >
                                      <X className="h-2 w-2" />
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {duplicateWarnings.length > 0 && (
                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                  <div className="flex items-start">
                    <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5 mr-2 flex-shrink-0" />
                    <div>
                      <h4 className="text-sm font-medium text-yellow-800 mb-1">
                        Varning: Flera jägare har samma pass
                      </h4>
                      <ul className="text-sm text-yellow-700 space-y-1">
                        {duplicateWarnings.map((warning, index) => (
                          <li key={index}>{warning}</li>
                        ))}
                      </ul>
                      <p className="text-xs text-yellow-600 mt-2">
                        Detta kan vara avsiktligt om jägare delar pass, men kontrollera att det är korrekt.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <p className="text-sm text-gray-600">
                {(initialData?.status === "active" || initialData?.status === "skickad") ? 
                  "Lägg till nya deltagare till din aktiva jakt. De kommer att hamna i en separat sektion tills de svarar på inbjudan." :
                  "Lägg till e-postadresser manuellt eller importera från CSV-fil. Du kan också spara utkastet och lägga till mottagare senare."
                }
              </p>
              
              {/* New Recipients Section for Active Invitations */}
              {(initialData?.status === "active" || initialData?.status === "skickad") && newRecipients.length > 0 && (
                <div className="mt-4 pt-4 border-t border-green-200 bg-green-50 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-green-800 mb-3 flex items-center gap-2">
                    <Send className="h-4 w-4" />
                    Nya deltagare att skicka inbjudan till ({newRecipients.length})
                  </h4>
                  <div className="space-y-2">
                    {newRecipients.map((recipient, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-md">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                            <Send className="h-4 w-4 text-green-600" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">{recipient.name || recipient.email}</p>
                            {recipient.name && (
                              <p className="text-xs text-gray-600">{recipient.email}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button 
                            type="button" 
                            size="sm"
                            onClick={() => {
                              // Send invitation for this specific recipient
                              handleSendNow([recipient]);
                            }}
                            disabled={sendInvitationMutation.isPending}
                            className="bg-orange-500 hover:bg-orange-600"
                          >
                            {sendInvitationMutation.isPending ? "Skickar..." : "Skicka"}
                          </Button>
                          <Button 
                            type="button" 
                            size="sm"
                            variant="outline"
                            onClick={() => removeRecipient(recipient.email)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                  {newRecipients.length > 1 && (
                    <div className="mt-3 pt-3 border-t border-green-200">
                      <Button 
                        type="button" 
                        onClick={() => handleSendNow(newRecipients)}
                        disabled={sendInvitationMutation.isPending}
                        className="bg-orange-500 hover:bg-orange-600"
                      >
                        {sendInvitationMutation.isPending ? "Skickar..." : "Skicka till alla nya"}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            {(initialData?.status === "active" || initialData?.status === "skickad") && (
              <Button 
                type="button" 
                variant="outline"
                onClick={() => window.location.href = '/hunt-invitations'}
              >
                Avbryt
              </Button>
            )}
            <Button 
              type="button" 
              variant={(initialData?.status === "active" || initialData?.status === "skickad") ? "default" : "outline"}
              onClick={handleSaveDraft}
              disabled={saveDraftMutation.isPending}
              className={(initialData?.status === "active" || initialData?.status === "skickad") ? "bg-black hover:bg-gray-800 text-white" : ""}
            >
              {saveDraftMutation.isPending ? "Sparar..." : ((initialData?.status === "active" || initialData?.status === "skickad") ? "Spara" : "Spara utkast")}
            </Button>
            {(initialData?.status !== "active" && initialData?.status !== "skickad") && (
              <Button 
                type="button" 
                onClick={handleSendNow}
                disabled={sendInvitationMutation.isPending}
                className="bg-orange-500 hover:bg-orange-600"
              >
                {sendInvitationMutation.isPending ? "Skickar..." : "Skicka nu"}
              </Button>
            )}
          </div>
        </form>
      </Form>
    </div>
  );
}