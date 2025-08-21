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
import { Switch } from "@/components/ui/switch";
import { Camera, X, Plus, Send, Users, Calendar, Clock, MapPin, Shield, Car, FileText, Upload, Download, User, AlertTriangle, Radio, Trash2, Eye, Settings, CheckCircle, XCircle, Clock4, Trees, UtensilsCrossed, ChevronDown } from "lucide-react";
import { z } from "zod";
import { SPECIES_OPTIONS, SPECIES_CATEGORIES } from "@shared/schema";

const huntInvitationSchema = z.object({
  title: z.string().min(1, "Rubrik krävs"),
  description: z.string().optional(),
  huntForareDescription: z.string().optional(),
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

  autoConnectAcceptedUsers: z.boolean().default(false),
  huntLeaderName: z.string().min(1, "Jaktledarens namn är obligatoriskt"),
  huntLeaderPhone: z.string().min(1, "Jaktledarens telefonnummer är obligatoriskt"),
  huntLeaderEmail: z.string().optional(),
  drivingInstructions: z.string().optional(),
  additionalNotes: z.string().optional(),
  maxParticipants: z.number().optional(),
  rsvpDeadline: z.string().optional(),
  showParticipantsToAll: z.boolean().default(true),
  radioType: z.string().optional(),
  radioFrequency: z.string().optional(),
  sendReminderOneWeekBefore: z.boolean().default(false),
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
  forceFullMode?: boolean; // Force full invitation mode (no save-the-date option)
}

export default function HuntInvitationForm({ onSuccess, initialData, forceFullMode = false }: HuntInvitationFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const backgroundImageInputRef = useRef<HTMLInputElement>(null);
  const contentBackgroundImageInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/hunt-invitations/${id}`, "DELETE");
    },
    onSuccess: () => {
      toast({
        title: "Jaktinbjudan raderad",
        description: "Jaktinbjudan har raderats framgångsrikt",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/hunt-invitations"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: "Kunde inte radera jaktinbjudan",
        variant: "destructive",
      });
    },
  });

  const [headerImage, setHeaderImage] = useState<string | null>(initialData?.headerImageUrl || null);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(initialData?.backgroundImageUrl || null);
  const [contentBackgroundImage, setContentBackgroundImage] = useState<string | null>(initialData?.contentBackgroundImageUrl || null);
  const [recipients, setRecipients] = useState<Array<{ email: string; firstName?: string; lastName?: string; name?: string; phone?: string; role?: string; personalMessage?: string }>>([]);
  const [newRecipients, setNewRecipients] = useState<Array<{ email: string; firstName?: string; lastName?: string; name?: string; phone?: string; role?: string; personalMessage?: string }>>([]);
  const [currentEmail, setCurrentEmail] = useState("");
  const [currentFirstName, setCurrentFirstName] = useState("");
  const [currentLastName, setCurrentLastName] = useState("");
  const [currentPhone, setCurrentPhone] = useState("");
  const [currentRole, setCurrentRole] = useState("Skytt");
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
  // Determine if we should force full mode based on status or prop
  // Phase 2 (sent/skickad) and Phase 3 (active/aktiv) should only show full invitations
  const shouldForceFullMode = forceFullMode || 
    (initialData?.status === 'active' || initialData?.status === 'aktiv') ||
    (initialData?.status === 'sent' || initialData?.status === 'skickad');
  const [invitationType, setInvitationType] = useState<'save-the-date' | 'full'>(shouldForceFullMode ? 'full' : 'save-the-date');
  
  // Track current invitation ID for preview functionality
  const [currentInvitationId, setCurrentInvitationId] = useState<number | null>(initialData?.id || null);
  
  // Mode-specific content storage
  const [modeSpecificContent, setModeSpecificContent] = useState({
    'save-the-date': {
      description: '',
      huntForareDescription: '',
      additionalNotes: ''
    },
    'full': {
      description: '',
      huntForareDescription: '',
      additionalNotes: ''
    }
  });
  const [huntHosts, setHuntHosts] = useState<Array<{ firstName: string; lastName: string; phone: string; email: string; isPrimaryContact: boolean }>>(() => {
    if (initialData?.huntHosts && Array.isArray(initialData.huntHosts) && initialData.huntHosts.length > 0) {
      return initialData.huntHosts;
    }
    return [{ firstName: "", lastName: "", phone: "", email: "", isPrimaryContact: true }];
  });
  
  // Hunt day configurations for the new date-based list system
  const [huntDayConfigs, setHuntDayConfigs] = useState<Array<{
    date: string;
    time: string;
    isHuntDay: boolean;
    isArrivalDay: boolean;
    meetingPoint: string;
    googleMapsAddress: string;
    mapsUrl: string;
    drivingInstructions: string;
    sameAsAbove: boolean;
  }>>(() => {
    // Initialize from initialData if available
    console.log("🔄 Client: Checking initialData for huntDayConfigs:", initialData);
    console.log("🔄 Client: initialData?.huntDayConfigs:", initialData?.huntDayConfigs);
    console.log("🔄 Client: typeof huntDayConfigs:", typeof initialData?.huntDayConfigs);
    console.log("🔄 Client: Array.isArray(huntDayConfigs):", Array.isArray(initialData?.huntDayConfigs));
    
    if (initialData?.huntDayConfigs && Array.isArray(initialData.huntDayConfigs)) {
      console.log("🔄 Client: Initializing huntDayConfigs from initialData:", initialData.huntDayConfigs);
      console.log("🔄 Client: DETAILED huntDayConfigs:", JSON.stringify(initialData.huntDayConfigs, null, 2));
      return initialData.huntDayConfigs.map(config => ({
        ...config,
        sameAsAbove: false // Ensure this field exists
      }));
    }
    console.log("🔄 Client: No huntDayConfigs in initialData, starting with empty array");
    return [];
  });
  

  
  // Generate hunt days from date range
  const generateHuntDaysFromRange = (startDate: string, endDate: string) => {
    if (!startDate) return [];
    
    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : start;
    const days = [];
    
    for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
      days.push({
        date: date.toISOString().split('T')[0],
        time: form.getValues("huntTime") || "",
        isHuntDay: false,
        isArrivalDay: false,
        meetingPoint: form.getValues("meetingPoint") || "",
        googleMapsAddress: locationInput || "",
        mapsUrl: mapsUrl || "",
        drivingInstructions: form.getValues("drivingInstructions") || "",
        sameAsAbove: false
      });
    }
    
    return days;
  };
  
  // Update hunt day configurations when dates change
  const updateHuntDayConfig = (index: number, field: string, value: any) => {
    console.log("🔧 Client: Updating hunt day config:", { index, field, value });
    setHuntDayConfigs(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      console.log("🔧 Client: Updated hunt day configs:", updated);
      console.log("🔧 Client: Updated config for index", index, ":", updated[index]);
      return updated;
    });
  };

  // Force re-render when huntDayConfigs change
  useEffect(() => {
    console.log("🔄 Client: huntDayConfigs state changed:", huntDayConfigs);
  }, [huntDayConfigs]);

  // State for collapsible hunt day sections
  const [collapsedDays, setCollapsedDays] = useState<Set<number>>(new Set());




  


  // Fetch user's properties
  const { data: properties = [], isLoading: propertiesLoading } = useQuery({
    queryKey: ["/api/properties"],
    retry: false,
  });

  // Fetch security template and species quotas
  const { data: securityData, isLoading: securityLoading } = useQuery({
    queryKey: ["/api/security-template"],
    retry: false,
  });

  // Fetch fresh recipient data for existing invitations to show updated RSVP status and comments
  const { data: freshRecipients, isLoading: recipientsLoading } = useQuery({
    queryKey: [`/api/hunt-invitations/${initialData?.id}/recipients`],
    enabled: !!(initialData?.id && (initialData?.status === "active" || initialData?.status === "skickad")),
    refetchInterval: 10000, // Refetch every 10 seconds for faster testing
    retry: false,
    onSuccess: (data) => {
      console.log('🔍 Raw API recipient data:', JSON.stringify(data, null, 2));
    },
  });

  // Check if essential data is still loading
  const isFormLoading = propertiesLoading || securityLoading;

  // Initialize recipients when editing existing invitation, using fresh data if available
  useEffect(() => {
    // Use fresh recipient data if available (for active invitations), otherwise use initial data
    const recipientSource = freshRecipients || initialData?.recipients;
    
    if (recipientSource && Array.isArray(recipientSource)) {
      const formattedRecipients = recipientSource.map((r: any) => ({
        email: r.recipientEmail,
        firstName: r.recipientFirstName || undefined,
        lastName: r.recipientLastName || undefined,
        name: r.recipientName || undefined,
        phone: r.recipientPhone || undefined,
        role: r.recipientRole || "Skytt",
        personalMessage: r.personalMessage || undefined,
        status: r.status || 'pending',
        specialRequests: r.specialRequests || undefined,
        rsvpAt: r.rsvpAt || undefined
      }));
      setRecipients(formattedRecipients);
      
      // Log when we're using fresh data vs initial data
      if (freshRecipients) {
        console.log('🔄 Using fresh recipient data with updated RSVP status and comments');
        console.log('🔍 Fresh recipient data:', JSON.stringify(formattedRecipients, null, 2));
      } else {
        console.log('📋 Using initial recipient data');
        console.log('🔍 Initial recipient data:', JSON.stringify(formattedRecipients, null, 2));
      }
    }
  }, [initialData, freshRecipients]);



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
      huntForareDescription: initialData?.huntForareDescription || "",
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

      autoConnectAcceptedUsers: initialData?.autoConnectAcceptedUsers || false,
      huntLeaderName: initialData?.huntLeaderName || "",
      huntLeaderPhone: initialData?.huntLeaderPhone || "",
      huntLeaderEmail: initialData?.huntLeaderEmail || "",
      drivingInstructions: initialData?.drivingInstructions || "",
      additionalNotes: initialData?.additionalNotes || "",
      maxParticipants: initialData?.maxParticipants || undefined,
      rsvpDeadline: formatDateForInput(initialData?.rsvpDeadline),
      showParticipantsToAll: initialData?.showParticipantsToAll ?? true,
      propertyId: initialData?.propertyId || undefined,
      radioType: RADIO_TYPE_REVERSE_MAP[initialData?.radioType as keyof typeof RADIO_TYPE_REVERSE_MAP] || "öppen_kanal",
      radioFrequency: initialData?.radioFrequency || "",
      sendReminderOneWeekBefore: initialData?.sendReminderOneWeekBefore === true ? true : false,
    },
  });

  // Watch radio type for Pilotton detection
  const radioType = useWatch({
    control: form.control,
    name: "radioType",
    defaultValue: "öppen_kanal"
  });

  // Initialize mode-specific content from initial data
  useEffect(() => {
    if (initialData) {
      setModeSpecificContent({
        'save-the-date': {
          description: initialData.description || '',
          huntForareDescription: initialData.huntForareDescription || '',
          additionalNotes: initialData.additionalNotes || ''
        },
        'full': {
          description: initialData.description || '',
          huntForareDescription: initialData.huntForareDescription || '',
          additionalNotes: initialData.additionalNotes || ''
        }
      });
    }
  }, [initialData]);
  
  // Watch for date changes and update hunt day configurations
  const huntDate = useWatch({ control: form.control, name: "huntDate" });
  const huntEndDate = useWatch({ control: form.control, name: "huntEndDate" });
  
  useEffect(() => {
    if (huntDate) {
      if (huntDayConfigs.length === 0) {
        // Generate new hunt days if no configurations exist
        console.log("🔄 Client: No existing huntDayConfigs, generating new ones from date range");
        const newDays = generateHuntDaysFromRange(huntDate, huntEndDate || "");
        setHuntDayConfigs(newDays);
      } else {
        // Update existing hunt day configurations when dates change
        console.log("🔄 Client: Updating existing huntDayConfigs for new date range");
        const newDays = generateHuntDaysFromRange(huntDate, huntEndDate || "");
        
        // Preserve existing configuration data where possible
        const updatedDays = newDays.map((newDay, index) => {
          const existingDay = huntDayConfigs[index];
          if (existingDay) {
            // Keep existing configuration but update the date
            return {
              ...existingDay,
              date: newDay.date
            };
          }
          // For new days beyond existing configurations, use defaults
          return newDay;
        });
        
        setHuntDayConfigs(updatedDays);
      }
    } else if (huntDate === "" && huntDayConfigs.length > 0) {
      // Clear hunt day configs if hunt date is cleared
      console.log("🔄 Client: Hunt date cleared, clearing huntDayConfigs");
      setHuntDayConfigs([]);
    }
  }, [huntDate, huntEndDate]);

  // Debug form values
  useEffect(() => {
    const subscription = form.watch((values) => {

    });
    return () => subscription.unsubscribe();
  }, [form]);

  const saveDraftMutation = useMutation({
    mutationFn: async (data: FormData & { headerImageUrl?: string; mapsUrl?: string; animalQuotas?: any }) => {
      console.log("🔄 Client: saveDraftMutation starting with data:", data);
      console.log("🔄 Client: huntDayConfigs in mutation:", data.huntDayConfigs);
      
      // Preserve existing status if editing, otherwise set to "utkast"
      // Phase 2 (sent/skickad) and Phase 3 (active/aktiv) should preserve their status
      const currentStatus = initialData?.status || "utkast";
      console.log("🔄 Client: Preserving invitation status:", currentStatus);
      const draftData = { ...data, status: currentStatus };
      
      console.log("🔄 Client: Final mutation data with status:", currentStatus, "and huntDayConfigs:", draftData.huntDayConfigs);
      
      // Save the invitation first
      console.log("🔄 Client: About to make API call - initialData?.id:", initialData?.id);
      console.log("🔄 Client: API call data:", draftData);
      
      let invitation: any;
      if (initialData?.id) {
        console.log("🔄 Client: Making PUT request to update invitation", initialData.id);
        console.log("🔄 Client: PUT URL:", `/api/hunt-invitations/${initialData.id}`);
        console.log("🔄 Client: PUT method: PUT");
        console.log("🔄 Client: PUT data keys:", Object.keys(draftData));
        invitation = await apiRequest(`/api/hunt-invitations/${initialData.id}`, "PUT", draftData);
        console.log("🔄 Client: PUT response:", invitation);
      } else {
        console.log("🔄 Client: Making POST request to create new invitation");
        invitation = await apiRequest("/api/hunt-invitations", "POST", draftData);
        console.log("🔄 Client: POST response:", invitation);
      }
      
      // Now save recipients if we have an invitation ID
      const invitationId = invitation?.id || initialData?.id;
      if (invitationId) {
        // In Phase 2/3, we need to save both existing recipients and new recipients
        const allRecipients = [...recipients, ...newRecipients];
        
        try {
          await apiRequest(`/api/hunt-invitations/${invitationId}/recipients`, "PUT", { recipients: allRecipients });
          
          // Clear new recipients after successful save
          setNewRecipients([]);
          
        } catch (error) {
          console.error("Error saving recipients for draft:", error);
          throw error;
        }
      } else {
        throw new Error("No invitation ID found");
      }
      
      return invitation;
    },
    onSuccess: (savedInvitation) => {
      // Update current invitation ID for preview functionality
      if (savedInvitation?.id) {
        setCurrentInvitationId(savedInvitation.id);
      }
      
      // Show appropriate message based on invitation status
      const isActiveInvitation = initialData?.status === 'active' || initialData?.status === 'aktiv';
      
      // Determine appropriate message based on invitation status  
      const currentStatus = initialData?.status || "utkast";
      const isDraft = currentStatus === "utkast";
      const isSent = currentStatus === "skickad" || currentStatus === "sent";
      const isActive = currentStatus === "aktiv" || currentStatus === "active";
      
      let title, description;
      if (isDraft) {
        title = "Utkast sparat";
        description = "Ditt utkast har sparats framgångsrikt!";
      } else if (isSent || isActive) {
        title = "Jaktinbjudan uppdaterad";
        description = "Jaktinbjudan har uppdaterats framgångsrikt!";
      } else {
        title = "Sparat";
        description = "Ändringar har sparats framgångsrikt!";
      }
      
      toast({
        title,
        description,
      });
      
      console.log("🔄 Client: Save successful - huntDayConfigs saved to invitation:", savedInvitation?.id);
      
      // Invalidate queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ["/api/hunt-invitations"] });
      queryClient.invalidateQueries({ queryKey: ["/api/hunt-invitations", initialData?.id] });
    },
    onError: (error) => {
      console.error("🚨 saveDraftMutation error:", error);
      console.error("🚨 Error details:", {
        message: error?.message,
        stack: error?.stack,
        response: (error as any)?.response,
        status: (error as any)?.status
      });
      
      toast({
        title: "Fel",
        description: `Kunde inte spara utkast. Försök igen. (${error?.message || 'Okänt fel'})`,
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
          console.error("Error details:", (error as any)?.message);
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

  // Function to save current mode content before switching
  const saveCurrentModeContent = () => {
    const currentDescription = form.getValues('description');
    const currentHuntForareDescription = form.getValues('huntForareDescription');
    const currentAdditionalNotes = form.getValues('additionalNotes');
    
    setModeSpecificContent(prev => ({
      ...prev,
      [invitationType]: {
        description: currentDescription || '',
        huntForareDescription: currentHuntForareDescription || '',
        additionalNotes: currentAdditionalNotes || ''
      }
    }));
  };

  // Function to load content for the new mode
  const loadModeContent = (newMode: 'save-the-date' | 'full') => {
    const modeContent = modeSpecificContent[newMode];
    form.setValue('description', modeContent.description);
    form.setValue('huntForareDescription', modeContent.huntForareDescription);
    form.setValue('additionalNotes', modeContent.additionalNotes);
  };

  // Function to handle mode switching
  const handleModeSwitch = (newMode: 'save-the-date' | 'full') => {
    saveCurrentModeContent();
    setInvitationType(newMode);
    loadModeContent(newMode);
  };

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

  const handleBackgroundImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processBackgroundImageFile(file);
    }
  };

  const processBackgroundImageFile = (file: File) => {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setBackgroundImage(e.target?.result as string);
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

  const handleContentBackgroundImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processContentBackgroundImageFile(file);
    }
  };

  const processContentBackgroundImageFile = (file: File) => {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setContentBackgroundImage(e.target?.result as string);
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
    if ((!currentFirstName && !currentLastName) || !currentEmail) {
      toast({
        title: "Namn och e-postadress krävs",
        description: "Du måste ange minst ett namn och e-postadress för att lägga till en mottagare.",
        variant: "destructive",
      });
      return;
    }
    
    if (!recipients.find(r => r.email === currentEmail) && !newRecipients.find(r => r.email === currentEmail)) {
      const combinedName = [currentFirstName, currentLastName].filter(Boolean).join(' ');
      const newRecipient = { 
        email: currentEmail, 
        firstName: currentFirstName || undefined,
        lastName: currentLastName || undefined,
        name: combinedName || undefined,  // Keep for backward compatibility
        phone: currentPhone || undefined,
        role: currentRole 
      };
      
      // If editing an active invitation (Phase 2 or Phase 3), track as new recipient
      if (initialData?.status === "active" || initialData?.status === "skickad") {
        setNewRecipients([...newRecipients, newRecipient]);
      } else {
        setRecipients([...recipients, newRecipient]);
      }
      
      setCurrentEmail("");
      setCurrentFirstName("");
      setCurrentLastName("");
      setCurrentPhone("");
      setCurrentRole("Skytt");
    }
  };

  const removeRecipient = (email: string) => {
    setRecipients(recipients.filter(r => r.email !== email));
    setNewRecipients(newRecipients.filter(r => r.email !== email));
  };

  const updateRecipientPersonalMessage = (email: string, message: string) => {
    // Update recipients array
    setRecipients(prev => prev.map(r => 
      r.email === email ? { ...r, personalMessage: message } : r
    ));
    // Update newRecipients array
    setNewRecipients(prev => prev.map(r => 
      r.email === email ? { ...r, personalMessage: message } : r
    ));
  };





  const parseCSV = (csvText: string): Array<{ email: string; firstName?: string; lastName?: string; name?: string; phone?: string; role?: string }> => {
    const lines = csvText.split('\n').filter(line => line.trim());
    const contacts: Array<{ email: string; firstName?: string; lastName?: string; name?: string; phone?: string; role?: string }> = [];
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      // Handle both comma and semicolon separators
      const parts = line.split(/[,;]/).map(part => part.trim().replace(/"/g, ''));
      
      if (parts.length >= 2) {
        const email = parts[0];
        const firstName = parts[1];
        const lastName = parts[2] || undefined;
        const phone = parts[3] || undefined; // Phone number (optional)
        const role = parts[4] || "Skytt"; // Default role if not provided
        
        // Basic email validation and first name requirement
        if (email.includes('@') && email.includes('.') && firstName && firstName.trim()) {
          const combinedName = [firstName, lastName].filter(Boolean).join(' ');
          contacts.push({ 
            email, 
            firstName, 
            lastName, 
            name: combinedName, // Keep for backward compatibility
            phone, 
            role 
          });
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
          ...contact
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
    const sampleData = "email,förnamn,efternamn,telefon,roll\njohn.doe@example.com,John,Doe,070-123-4567,Skytt\njane.smith@example.com,Jane,Smith,070-234-5678,Hundförare\ntest.user@example.com,Test,User,070-345-6789,Drev";
    const blob = new Blob([sampleData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kontaktlista_mall.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const downloadRecipientsList = () => {
    // Combine both recipients and newRecipients arrays
    const allRecipients = [...recipients, ...newRecipients];
    
    if (allRecipients.length === 0) {
      toast({
        title: "Inga mottagare",
        description: "Det finns inga mottagare att ladda ned.",
        variant: "destructive",
      });
      return;
    }

    // Create CSV header
    const header = "email,förnamn,efternamn,telefon,roll";
    
    // Convert all recipients to CSV format
    const csvRows = allRecipients.map(recipient => {
      const email = recipient.email || '';
      const firstName = recipient.firstName || '';
      const lastName = recipient.lastName || '';
      const phone = recipient.phone || '';
      const role = recipient.role || 'Skytt';
      return `${email},${firstName},${lastName},${phone},${role}`;
    });

    // Combine header and data
    const csvData = [header, ...csvRows].join('\n');
    
    // Create and download the file
    const blob = new Blob([csvData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mottagarlista.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    
    toast({
      title: "Nedladdning klar",
      description: `Mottagarlista med ${allRecipients.length} personer har laddats ned.`,
    });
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
      const leaderName = huntLeaderName || (primaryHost ? `${primaryHost.firstName} ${primaryHost.lastName}`.trim() : "");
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
    setHuntHosts([...huntHosts, { firstName: "", lastName: "", phone: "", email: "", isPrimaryContact: false }]);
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
    console.log("🔄 Client: Form submitted - about to convert data");
    const formData = convertFormDataForServer(data);
    console.log("🔄 Client: Submitting form data to server:", formData);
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
    
    console.log("🔄 Client: Converting form data for server - current huntDayConfigs:", huntDayConfigs);
    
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
      huntDayConfigs, // Include hunt day configurations
      radioType: radioTypeForDb, // Convert to database format
      recipients, // Include recipients with personal messages
      ...(headerImage && { headerImageUrl: headerImage }),
      ...(backgroundImage && { backgroundImageUrl: backgroundImage }),
      ...(contentBackgroundImage && { contentBackgroundImageUrl: contentBackgroundImage }),
      ...(mapsUrl && { mapsUrl }),
    };
    
    console.log("🔄 Client: Final converted data with huntDayConfigs:", converted.huntDayConfigs);
    return converted;
  };

  const handleSaveDraft = async () => {
    console.log("🔄 Client: handleSaveDraft called - starting save process");
    const data = form.getValues();
    console.log("🔄 Client: Form values before conversion:", data);
    const convertedData = convertFormDataForServer(data);
    
    // Preserve existing status if editing, otherwise set to "utkast"
    const currentStatus = initialData?.status || "utkast";
    const formData = {
      ...convertedData,
      status: currentStatus
    };
    
    console.log("🔄 Client: About to save draft with huntDayConfigs:", formData.huntDayConfigs);
    saveDraftMutation.mutate(formData as any);
  };

  const handlePreviewEmail = (recipientEmail?: string) => {
    const formData = form.getValues();
    
    // Get property name for the current property
    const selectedProperty = (properties as any[])?.find((p: any) => p.id === formData.propertyId);
    
    // Create preview data object
    const previewData = {
      ...formData,
      propertyName: selectedProperty?.name || 'Jaktmark',
      logoUrl: '/api/logo-standing',
      headerImageUrl: headerImage || '/api/landing-background'
    };
    
    // Open preview in new window using the current invitation ID
    const invitationId = currentInvitationId || initialData?.id;
    if (!invitationId) {
      toast({
        title: "Fel",
        description: "Spara inbjudan först innan förhandsgranskning",
        variant: "destructive"
      });
      return;
    }
    
    // Include invitation type and optionally recipient email in preview URL
    // Map 'full' to 'full-invitation' for the email preview
    const emailType = invitationType === 'full' ? 'full-invitation' : invitationType;
    let previewUrl = `/api/email-preview/hunt-invitation/${invitationId}?type=${emailType}`;
    if (recipientEmail) {
      previewUrl += `&recipient=${encodeURIComponent(recipientEmail)}`;
    }
    

    window.open(previewUrl, '_blank', 'width=900,height=700,scrollbars=yes,resizable=yes');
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

  // Show loading state while essential data loads
  if (isFormLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-center py-12">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto"></div>
            <p className="text-gray-600">Laddar formulärdata...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Toggle Section - only show if not in force full mode */}
      {!shouldForceFullMode && (
        <div className="flex justify-end">
          <div className="flex items-center space-x-3 bg-white rounded-lg border p-3">
            <span className={`text-sm font-medium ${invitationType === 'save-the-date' ? 'text-orange-600' : 'text-gray-600'}`}>
              Save the date
            </span>
            <Switch
              checked={invitationType === 'full'}
              onCheckedChange={(checked) => handleModeSwitch(checked ? 'full' : 'save-the-date')}
              className="data-[state=checked]:bg-orange-500"
            />
            <span className={`text-sm font-medium ${invitationType === 'full' ? 'text-orange-600' : 'text-gray-600'}`}>
              Fullständig jaktinbjudan
            </span>
          </div>
        </div>
      )}

      {/* Header Image Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Trash2 className="h-5 w-5 -mt-1.5" />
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
                <Trash2 className="h-4 w-4" />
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

      {/* Background Image Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Trash2 className="h-5 w-5 -mt-1.5" />
            Bakgrundsbild (Valfri)
          </CardTitle>
          <p className="text-sm text-gray-600">
            Lägg till en bakgrundsbild som visas bakom inbjudan för en mer personlig touch
          </p>
        </CardHeader>
        <CardContent>
          {backgroundImage ? (
            <div className="relative">
              <img 
                src={backgroundImage} 
                alt="Bakgrund" 
                className="w-full h-48 object-cover rounded-lg"
              />
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="absolute top-2 right-2"
                onClick={() => setBackgroundImage(null)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div 
              className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors border-gray-300 hover:border-gray-400"
              onClick={() => backgroundImageInputRef.current?.click()}
            >
              <Camera className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="mb-2 text-gray-600">
                Klicka eller dra och släpp en bakgrundsbild
              </p>
              <p className="text-sm text-gray-500">PNG, JPG upp till 10MB</p>
            </div>
          )}
          <input
            ref={backgroundImageInputRef}
            type="file"
            accept="image/*"
            onChange={handleBackgroundImageUpload}
            className="hidden"
          />
        </CardContent>
      </Card>

      {/* Content Background Image Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Trash2 className="h-5 w-5 -mt-1.5" />
            Innehållsbakgrund (Valfri)
          </CardTitle>
          <p className="text-sm text-gray-600">
            Lägg till en bakgrundsbild specifikt för innehållsområdet (text och knappar)
          </p>
        </CardHeader>
        <CardContent>
          {contentBackgroundImage ? (
            <div className="relative">
              <img 
                src={contentBackgroundImage} 
                alt="Innehållsbakgrund" 
                className="w-full h-48 object-cover rounded-lg"
              />
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="absolute top-2 right-2"
                onClick={() => setContentBackgroundImage(null)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div 
              className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors border-gray-300 hover:border-gray-400"
              onClick={() => contentBackgroundImageInputRef.current?.click()}
            >
              <Camera className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <p className="mb-2 text-gray-600">
                Klicka eller dra och släpp en innehållsbakgrund
              </p>
              <p className="text-sm text-gray-500">PNG, JPG upp till 10MB (rekommenderat: 800x1200px)</p>
            </div>
          )}
          <input
            ref={contentBackgroundImageInputRef}
            type="file"
            accept="image/*"
            onChange={handleContentBackgroundImageUpload}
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
                    <FormLabel>Text till inbjudan</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder={invitationType === 'save-the-date' ? 
                          "Kort beskrivning för Save the Date - mer detaljer kommer senare..." : 
                          "Detaljerad beskrivning av jakten, vad skyttarna kan förvänta sig..."
                        }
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

          {/* Date */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Calendar className="h-5 w-5 -mt-1.5" />
                Datum
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                      <FormDescription className="text-xs">
                        (Lämnas tom för endagsjakt)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="rsvpDeadline"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sista svarsdatum</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormDescription className="text-xs">
                        När ska deltagarna senast svara?
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Hunt Hosts - Show in both Save the Date and full invitation modes */}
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
                  
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="text-sm font-medium">Förnamn *</label>
                      <Input
                        placeholder="Förnamn"
                        value={host.firstName}
                        onChange={(e) => updateHuntHost(index, 'firstName', e.target.value)}
                      />
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium">Efternamn *</label>
                      <Input
                        placeholder="Efternamn"
                        value={host.lastName}
                        onChange={(e) => updateHuntHost(index, 'lastName', e.target.value)}
                      />
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium">Telefon *</label>
                      <Input
                        placeholder="070-123 45 67"
                        value={host.phone}
                        onChange={(e) => updateHuntHost(index, 'phone', e.target.value)}
                      />
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium">E-post *</label>
                      <Input
                        type="email"
                        placeholder="namn@exempel.se"
                        value={host.email}
                        onChange={(e) => updateHuntHost(index, 'email', e.target.value)}
                      />
                    </div>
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

          {/* Property Selection - Show in both Save the Date and full invitation modes */}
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
                        {(properties as any[])?.map((property: any) => (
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

          {/* Hunt Days Configuration - Only show in full invitation mode */}
          {invitationType === 'full' && huntDayConfigs.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <MapPin className="h-5 w-5 -mt-1.5" />
                Jaktdagar och samlingsplatser
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {huntDayConfigs.map((dayConfig, index) => {
                const date = new Date(dayConfig.date).toLocaleDateString('sv-SE', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long'
                });
                

                
                return (
                  <div key={index} className="border rounded-lg p-4 space-y-4">
                    {/* Hunt Day Toggle */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div>
                          <p className="font-medium capitalize">{date}</p>
                          <p className="text-sm text-gray-600">{dayConfig.date}</p>
                        </div>
                        <Button
                          type="button"
                          variant={dayConfig.isArrivalDay ? "default" : "outline"}
                          size="sm"
                          onClick={() => {
                            console.log("🔧 Client: Socialt button clicked - current dayConfig:", dayConfig);
                            setHuntDayConfigs(prev => {
                              const currentConfig = prev[index];
                              console.log("🔧 Client: Current config from state:", currentConfig);
                              console.log("🔧 Client: About to toggle isArrivalDay from", currentConfig.isArrivalDay, "to", !currentConfig.isArrivalDay);
                              
                              const updated = [...prev];
                              updated[index] = { 
                                ...currentConfig, 
                                isArrivalDay: !currentConfig.isArrivalDay,
                                isHuntDay: false // Clear the other button
                              };
                              console.log("🔧 Client: Updated config:", updated[index]);
                              return updated;
                            });
                          }}
                          className={dayConfig.isArrivalDay ? "bg-blue-600 hover:bg-blue-700" : ""}
                        >
                          <UtensilsCrossed className="h-4 w-4 mr-2" />
                          Socialt
                        </Button>
                        <Button
                          type="button"
                          variant={dayConfig.isHuntDay ? "default" : "outline"}
                          size="sm"
                          onClick={() => {
                            console.log("🔧 Client: Jaktdag button clicked - current dayConfig:", dayConfig);
                            setHuntDayConfigs(prev => {
                              const currentConfig = prev[index];
                              console.log("🔧 Client: Current config from state:", currentConfig);
                              console.log("🔧 Client: About to toggle isHuntDay from", currentConfig.isHuntDay, "to", !currentConfig.isHuntDay);
                              
                              const updated = [...prev];
                              updated[index] = { 
                                ...currentConfig, 
                                isHuntDay: !currentConfig.isHuntDay,
                                isArrivalDay: false // Clear the other button
                              };
                              console.log("🔧 Client: Updated config:", updated[index]);
                              return updated;
                            });
                          }}
                          className={dayConfig.isHuntDay ? "bg-green-600 hover:bg-green-700" : ""}
                        >
                          <Trees className="h-4 w-4 mr-2" />
                          Jaktdag
                        </Button>
                      </div>
                      
                      {/* Chevron for collapsible functionality */}
                      {(dayConfig.isHuntDay || dayConfig.isArrivalDay) && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setCollapsedDays(prev => {
                              const newSet = new Set(prev);
                              if (newSet.has(index)) {
                                newSet.delete(index);
                              } else {
                                newSet.add(index);
                              }
                              return newSet;
                            });
                          }}
                          className="p-1 h-8 w-8"
                        >
                          <ChevronDown 
                            className={`h-4 w-4 transition-transform ${
                              collapsedDays.has(index) ? 'rotate-180' : ''
                            }`} 
                          />
                        </Button>
                      )}

                    </div>
                    
                    {/* Hunt Day Configuration Fields */}
                    {(dayConfig.isHuntDay || dayConfig.isArrivalDay) && !collapsedDays.has(index) && (
                      <div className="space-y-4 pl-4 border-l-2 border-green-200">
                        {/* Time */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm font-medium">Tid *</label>
                            <Input
                              type="time"
                              value={dayConfig.time}
                              onChange={(e) => updateHuntDayConfig(index, 'time', e.target.value)}
                              className="mt-1"
                            />
                          </div>
                        </div>

                        {/* Meeting Point and Navigation on same line */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="text-sm font-medium">Plats</label>
                            <Input
                              placeholder="T.ex. Bergsvik skjutbana, parkering"
                              value={dayConfig.meetingPoint}
                              onChange={(e) => updateHuntDayConfig(index, 'meetingPoint', e.target.value)}
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium">Navigering med OpenStreetMap</label>
                            <Input
                              placeholder="Ange adress eller koordinater"
                              value={dayConfig.googleMapsAddress}
                              onChange={(e) => {
                                updateHuntDayConfig(index, 'googleMapsAddress', e.target.value);
                                // Generate maps URL for this specific day
                                const url = generateMapsUrl(e.target.value);
                                updateHuntDayConfig(index, 'mapsUrl', url);
                              }}
                              className="mt-1"
                            />
                            {dayConfig.mapsUrl && (
                              <div className="flex items-center gap-2 mt-2 p-2 bg-blue-50 rounded">
                                <MapPin className="h-3 w-3 text-blue-600" />
                                <a 
                                  href={dayConfig.mapsUrl} 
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

                        {/* Driving Instructions */}
                        <div>
                          <label className="text-sm font-medium">Körbeskrivning (eller annan information)</label>
                          <Textarea 
                            placeholder="Detaljerad beskrivning av hur man tar sig till platsen..."
                            className="min-h-[80px] mt-1"
                            value={dayConfig.drivingInstructions}
                            onChange={(e) => updateHuntDayConfig(index, 'drivingInstructions', e.target.value)}
                          />
                        </div>
                      </div>
                    )}
                    

                  </div>
                );
              })}
            </CardContent>
          </Card>
          )}
          
          {/* Fallback for old format when no hunt days configured yet */}
          {invitationType === 'full' && huntDayConfigs.length === 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <MapPin className="h-5 w-5 -mt-1.5" />
                Plats och samlingsplats
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-600">
                Fyll i datum ovan för att konfigurera jaktdagar och samlingsplatser.
              </p>
            </CardContent>
          </Card>
          )}

          {/* Hunt Details - Only show in full invitation mode */}
          {invitationType === 'full' && (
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
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                              (securityData as any)?.speciesQuotas?.[species]?.defaultDetails || 
                              "Ange typ och krav"
                            }
                          />
                        </div>

                        {(securityData as any)?.speciesQuotas?.[species]?.subtypes && (
                          <div>
                            <label className="text-sm font-medium">Lägg till underart</label>
                            <select
                              className="w-full h-10 text-sm border border-input rounded-md px-3 py-2 bg-background ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                              onChange={(e) => {
                                if (e.target.value) {
                                  addSubtypeQuota(species, e.target.value);
                                  e.target.value = "";
                                }
                              }}
                            >
                              <option value="">Välj underart...</option>
                              {Object.entries((securityData as any).speciesQuotas[species].subtypes).map(([subtypeKey, subtypeData]: [string, any]) => (
                                <option key={subtypeKey} value={subtypeKey}>
                                  {subtypeData.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>

                      {/* Subtypes section */}
                      {quota.subtypes && Object.keys(quota.subtypes).length > 0 && (
                        <div className="mt-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <h6 className="text-sm font-medium text-gray-700">Underarter</h6>
                            <span className="text-xs text-gray-500">Total får ej överstiga {quota.count}</span>
                          </div>

                          {quota.subtypes && Object.entries(quota.subtypes).map(([subtype, subtypeQuota]) => {
                            const subtypeConfig = (securityData as any).speciesQuotas[species].subtypes[subtype];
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
                                      onChange={(e) => {
                                        const newValue = parseInt(e.target.value) || 0;
                                        const currentTotal = quota.subtypes ? 
                                          Object.entries(quota.subtypes).reduce((sum, [key, sub]) => 
                                            key === subtype ? sum + newValue : sum + (sub.count || 0), 0
                                          ) : newValue;
                                        
                                        if (currentTotal <= quota.count) {
                                          updateSubtypeQuota(species, subtype, 'count', newValue);
                                        }
                                      }}
                                      placeholder="Antal"
                                      className={`text-sm ${
                                        quota.subtypes && Object.values(quota.subtypes).reduce((sum, sub) => sum + (sub.count || 0), 0) > quota.count 
                                          ? 'border-red-500' : ''
                                      }`}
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
          )}

          {/* Hunt Leader Contact - Only show in full invitation mode */}
          {invitationType === 'full' && (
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
                      <FormLabel>Namn *</FormLabel>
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
                      <FormLabel>Telefon *</FormLabel>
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
          )}

          {/* Radio - Only show in full invitation mode */}
          {invitationType === 'full' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Radio className="h-5 w-5 -mt-1.5" />
                Radio
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="radioType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium">Typ av radiokommunikation</FormLabel>
                    <FormControl>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger className="bg-white border-gray-300 hover:border-gray-400 focus:border-blue-500">
                          <SelectValue placeholder="Välj radiotyp" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="öppen_kanal">Öppen kanal</SelectItem>
                          <SelectItem value="pilotton">Pilotton</SelectItem>
                          <SelectItem value="ingen">Ingen radio</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormDescription className="text-xs text-gray-600">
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
                      <FormLabel className="text-sm font-medium">
                        {radioType === "pilotton" ? "Pilottonkanal och frekvens" : "Radiokanal"}
                      </FormLabel>
                      <FormControl>
                        <Input
                          className="bg-white border-gray-300 hover:border-gray-400 focus:border-blue-500"
                          placeholder={radioType === "pilotton" ? "Kanal 2, 155.500 MHz" : "Kanal 1"}
                          {...field}
                        />
                      </FormControl>
                      <FormDescription className="text-xs text-gray-600">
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



              {radioType === "öppen_kanal" && (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Öppen kanal:</strong> All kommunikation sker på samma kanal. 
                    Håll kommunikationen kort och tydlig. Vänta på paus innan du sänder.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
          )}

          {/* Safety and Rules - Only show in full invitation mode */}
          {invitationType === 'full' && (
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
                      {(securityData as any)?.template && (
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


            </CardContent>
          </Card>
          )}

          {/* Additional Settings */}
          {invitationType === 'full' && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Settings className="h-5 w-5 -mt-1.5" />
                  Ytterligare inställningar
                </CardTitle>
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
                          placeholder="Detaljerad övrig information som kan vara användbar för jakten..."
                          className="min-h-[100px]"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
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
                          Låt alla deltagare se vem som har svarat Ja på inbjudan
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="sendReminderOneWeekBefore"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border border-gray-200 rounded-lg bg-gray-50">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          className="mt-1 border-gray-400 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel className="text-sm font-medium cursor-pointer">
                          Skicka påminnelse till obesvarande 1 vecka innan jakten
                        </FormLabel>
                        <FormDescription className="text-xs text-gray-600">
                          Automatisk påminnelse skickas till deltagare som inte svarat på inbjudan
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          )}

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
              <div className="flex gap-2 flex-wrap">
                <Input
                  placeholder="Förnamn *"
                  value={currentFirstName}
                  onChange={(e) => setCurrentFirstName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addRecipient())}
                  required
                  className="flex-1 min-w-[120px]"
                />
                <Input
                  placeholder="Efternamn"
                  value={currentLastName}
                  onChange={(e) => setCurrentLastName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addRecipient())}
                  className="flex-1 min-w-[120px]"
                />
                <Input
                  placeholder="E-postadress *"
                  type="email"
                  value={currentEmail}
                  onChange={(e) => setCurrentEmail(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addRecipient())}
                  required
                  className="flex-1 min-w-[200px]"
                />
                <Input
                  placeholder="Telefonnummer"
                  type="tel"
                  value={currentPhone}
                  onChange={(e) => setCurrentPhone(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addRecipient())}
                  className="flex-1 min-w-[150px]"
                />
                <Select value={currentRole} onValueChange={setCurrentRole}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Roll" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Skytt">Skytt</SelectItem>
                    <SelectItem value="Hundförare">Hundförare</SelectItem>
                    <SelectItem value="Drev">Drev</SelectItem>
                  </SelectContent>
                </Select>
                <Button type="button" onClick={addRecipient} disabled={(!currentFirstName && !currentLastName) || !currentEmail}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {/* CSV Import */}
              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-medium">Importera från CSV-fil</h4>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={downloadSampleCSV}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Ladda ner mall
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={downloadRecipientsList}
                      disabled={recipients.length === 0 && newRecipients.length === 0}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Ladda ned mottagarlistan
                    </Button>
                  </div>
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
                  CSV-format: email,förnamn,efternamn,telefon,roll (en kontakt per rad).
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
                    <div className="flex gap-2">
                      {/* Refresh button for active invitations to get latest RSVP data */}
                      {(initialData?.status === "active" || initialData?.status === "skickad") && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            console.log('🔄 Manual refresh of recipient data');
                            queryClient.invalidateQueries({ queryKey: [`/api/hunt-invitations/${initialData?.id}/recipients`] });
                          }}
                          disabled={recipientsLoading}
                        >
                          <Settings className="h-4 w-4 mr-1" />
                          {recipientsLoading ? 'Uppdaterar...' : 'Uppdatera status'}
                        </Button>
                      )}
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
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                    {recipients
                      .sort((a, b) => {
                        const roleOrder = { "Skytt": 1, "Hundförare": 2, "Drev": 3 };
                        const roleA = roleOrder[a.role as keyof typeof roleOrder] || 4;
                        const roleB = roleOrder[b.role as keyof typeof roleOrder] || 4;
                        return roleA - roleB;
                      })
                      .map((recipient, index) => (
                      <div key={index} className={`border rounded-lg p-3 ${(initialData?.status === "active" || initialData?.status === "skickad") ? "bg-blue-50 border-blue-200" : "bg-gray-50"}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <div className="font-bold text-sm">
                                {recipient.firstName || recipient.lastName ? 
                                  [recipient.firstName, recipient.lastName].filter(Boolean).join(' ') : 
                                  recipient.name || recipient.email
                                }
                              </div>
                              <Badge variant="secondary" className="text-xs">
                                {recipient.role || "Skytt"}
                              </Badge>
                              {/* Show response status for sent/active invitations */}
                              {(initialData?.status === "sent" || initialData?.status === "skickad" || initialData?.status === "active" || initialData?.status === "aktiv") && (
                                <div className="flex items-center gap-1">
                                  <div className="text-xs bg-gray-100 px-1 rounded">
                                    Status: "{recipient.status}"
                                  </div>
                                  {recipient.status === 'yes' && (
                                    <div className="flex items-center gap-1 text-green-600">
                                      <CheckCircle className="h-3 w-3" />
                                      <span className="text-xs font-medium">Ja</span>
                                    </div>
                                  )}
                                  {recipient.status === 'no' && (
                                    <div className="flex items-center gap-1 text-red-600">
                                      <XCircle className="h-3 w-3" />
                                      <span className="text-xs font-medium">Nej</span>
                                    </div>
                                  )}
                                  {(recipient.status === 'pending' || !recipient.status) && (
                                    <div className="flex items-center gap-1 text-yellow-600">
                                      <Clock4 className="h-3 w-3" />
                                      <span className="text-xs font-medium">Väntar</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                            {(recipient.firstName || recipient.lastName || recipient.name) && (
                              <div className="text-xs text-gray-600">{recipient.email}</div>
                            )}
                            {recipient.phone && (
                              <div className="text-xs text-gray-600">{recipient.phone}</div>
                            )}
                            {/* Show RSVP timestamp if available */}
                            {recipient.rsvpAt && (
                              <div className="text-xs text-gray-500">
                                Svarade: {new Date(recipient.rsvpAt).toLocaleDateString('sv-SE', { 
                                  year: 'numeric', 
                                  month: 'short', 
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </div>
                            )}
                            {/* Show comments/special requests if available */}
                            {recipient.specialRequests && recipient.specialRequests.trim() && (
                              <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs">
                                <div className="font-medium text-blue-800 mb-1">Meddelande:</div>
                                <div className="text-blue-700">{recipient.specialRequests}</div>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeRecipient(recipient.email)}
                              className="text-red-600 hover:text-red-700 h-8 w-8 p-0"
                            >
                              <X className="h-6 w-6" />
                            </Button>
                          </div>
                        </div>
                        
                        {/* Personal Message Field */}
                        <div className="mt-2">
                          <Input
                            placeholder="Text på kuvert (om fler inbjudna på samma e-mail)"
                            value={recipient.personalMessage || ""}
                            onChange={(e) => updateRecipientPersonalMessage(recipient.email, e.target.value)}
                            className="text-sm"
                          />
                        </div>
                        
                        {/* Preview Button for each recipient */}
                        <div className="mt-2">
                          <div className="flex gap-2">
                            <Button 
                              type="button" 
                              variant="outline"
                              size="sm"
                              onClick={() => handlePreviewEmail(recipient.email)}
                              className="border-blue-500 text-blue-600 hover:bg-blue-50 text-xs"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              Se e-mail
                            </Button>
                            {invitationType === 'full' && (
                              <Button 
                                type="button" 
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  // Open actual web invitation page with recipient parameter
                                  const invitationId = currentInvitationId || initialData?.id;
                                  if (!invitationId) {
                                    toast({
                                      title: "Fel",
                                      description: "Spara inbjudan först",
                                      variant: "destructive"
                                    });
                                    return;
                                  }
                                  // Use the current invitation type for the web page view
                                  const viewParam = invitationType === 'full' ? '?view=full&' : '?';
                                  const webPageUrl = `/hosted-hunt-invitation/${invitationId}${viewParam}recipient=${encodeURIComponent(recipient.email)}`;
                                  window.open(webPageUrl, '_blank');
                                }}
                                className="border-green-500 text-green-600 hover:bg-green-50 text-xs"
                              >
                                <Eye className="h-3 w-3 mr-1" />
                                Se webbsida
                              </Button>
                            )}
                          </div>
                        </div>

                      </div>
                    ))}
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
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {newRecipients
                      .sort((a, b) => {
                        const roleOrder = { "Skytt": 1, "Hundförare": 2, "Drev": 3 };
                        const roleA = roleOrder[a.role as keyof typeof roleOrder] || 4;
                        const roleB = roleOrder[b.role as keyof typeof roleOrder] || 4;
                        return roleA - roleB;
                      })
                      .map((recipient, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-md">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                            <Send className="h-4 w-4 text-green-600" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-sm">
                                {recipient.firstName || recipient.lastName ? 
                                  [recipient.firstName, recipient.lastName].filter(Boolean).join(' ') : 
                                  recipient.name || recipient.email
                                }
                              </p>
                              <Badge variant="secondary" className="text-xs">
                                {recipient.role || "Skytt"}
                              </Badge>
                            </div>
                            {(recipient.firstName || recipient.lastName || recipient.name) && (
                              <p className="text-xs text-gray-600">{recipient.email}</p>
                            )}
                            {recipient.phone && (
                              <p className="text-xs text-gray-600">{recipient.phone}</p>
                            )}
                            
                            {/* Personal Message Field */}
                            <div className="mt-2">
                              <Input
                                placeholder="Text på kuvert (om fler inbjudna på samma e-mail)"
                                value={recipient.personalMessage || ""}
                                onChange={(e) => updateRecipientPersonalMessage(recipient.email, e.target.value)}
                                className="text-sm"
                              />
                            </div>
                            
                            {/* Preview Button for each recipient */}
                            <div className="mt-2">
                              <div className="flex gap-2">
                                <Button 
                                  type="button" 
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handlePreviewEmail(recipient.email)}
                                  className="border-blue-500 text-blue-600 hover:bg-blue-50 text-xs"
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  Se e-mail
                                </Button>
                                {invitationType === 'full' && (
                                  <Button 
                                    type="button" 
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      // Open actual web invitation page with recipient parameter
                                      const invitationId = currentInvitationId || initialData?.id;
                                      if (!invitationId) {
                                        toast({
                                          title: "Fel",
                                          description: "Spara inbjudan först",
                                          variant: "destructive"
                                        });
                                        return;
                                      }
                                      // Use the current invitation type for the web page view
                                      const viewParam = invitationType === 'full' ? '?view=full&' : '?';
                                      const webPageUrl = `/hosted-hunt-invitation/${invitationId}${viewParam}recipient=${encodeURIComponent(recipient.email)}`;
                                      window.open(webPageUrl, '_blank');
                                    }}
                                    className="border-green-500 text-green-600 hover:bg-green-50 text-xs"
                                  >
                                    <Eye className="h-3 w-3 mr-1" />
                                    Se webbsida
                                  </Button>
                                )}
                              </div>
                            </div>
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
                            className="h-8 w-8 p-0"
                          >
                            <X className="h-6 w-6" />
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

          <div className="flex justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              {initialData?.id && (initialData?.status === "utkast" || initialData?.status === "draft" || initialData?.status === "skickad" || initialData?.status === "sent") && (
                <Button 
                  type="button" 
                  variant="outline"
                  onClick={() => {
                    if (confirm('Är du säker på att du vill radera denna jaktinbjudan?')) {
                      deleteMutation.mutate(initialData.id);
                    }
                  }}
                  disabled={deleteMutation.isPending}
                  className="text-red-600 border-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
            <div className="flex gap-4">
              <Button 
                type="button" 
                variant="outline"
                onClick={() => window.location.href = '/hunt-invitations'}
              >
                Avbryt
              </Button>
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
                  onClick={() => handleSendNow()}
                  disabled={sendInvitationMutation.isPending}
                  className="bg-orange-500 hover:bg-orange-600 font-bold pt-3"
                >
                  {sendInvitationMutation.isPending ? "Skickar..." : "Skicka ut inbjudan"}
                </Button>
              )}
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}