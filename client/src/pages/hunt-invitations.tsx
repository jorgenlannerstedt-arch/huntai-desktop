import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar, Clock, Users, MapPin, Plus, Send, Eye, Edit, Trash2, Mail, Map, CheckCircle, XCircle, Clock4, BookOpen } from "lucide-react";
import Navigation from "@/components/navigation";
import BackButton from "@/components/back-button";
import HuntInvitationForm from "@/components/hunt-invitation-form";
import { formatDistanceToNow } from "date-fns";
import { sv } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";

// Helper functions
function getStatusColor(status: string) {
  switch (status) {
    case "draft": 
    case "utkast": 
      return "bg-red-500";
    case "sent": 
    case "skickad": 
      return "bg-yellow-600";
    case "active": 
    case "aktiv": 
      return "bg-green-500";
    case "cancelled": 
    case "avbruten": 
      return "bg-red-500";
    case "arkiv": 
    case "archive": 
    case "archived": 
      return "bg-gray-400";
    default: 
      return "bg-gray-500";
  }
}

function getStatusText(status: string) {
  switch (status) {
    case "draft": 
    case "utkast": 
      return "Utkast";
    case "sent": 
    case "skickad": 
      return "Skickad";
    case "active": 
    case "aktiv": 
      return "Aktiv";
    case "cancelled": 
    case "avbruten": 
      return "Avbruten";
    case "arkiv": 
    case "archive": 
    case "archived": 
      return "Arkiv";
    default: 
      return status;
  }
}

export default function HuntInvitations() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedInvitation, setSelectedInvitation] = useState<any>(null);
  const [showEditForm, setShowEditForm] = useState(false);
  

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: invitations = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/hunt-invitations"],
    retry: false,
    refetchInterval: 10000, // Refresh every 10 seconds to get updated recipient data
    refetchIntervalInBackground: true, // Continue refreshing even when tab is not active
  });

  // Fetch hunt invitations where user is a recipient
  const { data: recipientInvitations = [] } = useQuery<any[]>({
    queryKey: ['/api/hunt-invitations/recipient'],
  });


  // Auto-update hunt invitation statuses based on dates
  const autoUpdateStatusMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/hunt-invitations/auto-update-status", "POST");
    },
    onSuccess: (data) => {
      if (data.updated > 0) {
        console.log(`Auto-updated ${data.updated} hunt invitations to active status`);
        queryClient.invalidateQueries({ queryKey: ["/api/hunt-invitations"] });
      }
    },
    onError: (error) => {
      console.error("Failed to auto-update hunt invitation statuses:", error);
    }
  });

  // Check for automatic status updates when component mounts
  useEffect(() => {
    autoUpdateStatusMutation.mutate();
  }, []);  // Only run once when component mounts





  // Get hunt invitations background
  const { data: huntInvitationsBackground } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/hunt-invitations-background'],
    staleTime: 0,
    refetchOnMount: true,
  });

  const deleteInvitationMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/hunt-invitations/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hunt-invitations"] });
      toast({
        title: "Raderad",
        description: "Jaktinbjudan har raderats",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error.message || "Kunde inte radera jaktinbjudan",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (invitation: any) => {
    setSelectedInvitation(invitation);
    setShowEditForm(true);
  };



  const sendInvitationMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/hunt-invitations/${id}/send`, "POST", {});
    },
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/hunt-invitations"] });
      toast({
        title: "Skickad",
        description: result.message || "Jaktinbjudan har skickats till alla mottagare",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error.message || "Kunde inte skicka jaktinbjudan",
        variant: "destructive",
      });
    },
  });

  const handleSend = (id: number) => {
    if (confirm("Är du säker på att du vill skicka denna jaktinbjudan? Den kan inte ångras.")) {
      sendInvitationMutation.mutate(id);
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Är du säker på att du vill radera denna jaktinbjudan?")) {
      deleteInvitationMutation.mutate(id);
    }
  };



  const getRsvpCounts = (recipients: any[]) => {
    const counts = {
      accepted: recipients.filter(r => r.status === "yes" || r.status === "accepted").length,
      declined: recipients.filter(r => r.status === "no" || r.status === "declined").length,
      pending: recipients.filter(r => !r.status || r.status === "pending").length,
    };
    return counts;
  };

  // Helper function to determine phase visibility and opacity
  const getPhaseVisibility = () => {
    const hasPhase1 = invitations.some((inv: any) => inv.status === 'draft' || inv.status === 'utkast');
    const hasPhase2 = invitations.some((inv: any) => inv.status === 'sent' || inv.status === 'skickad');
    const hasPhase3 = invitations.some((inv: any) => inv.status === 'active' || inv.status === 'aktiv');
    
    let maxActivePhase = 0;
    if (hasPhase1) maxActivePhase = 1;
    if (hasPhase2) maxActivePhase = 2;
    if (hasPhase3) maxActivePhase = 3;
    
    return {
      phase1: { visible: true, opacity: hasPhase1 ? 1 : 0.3 },
      phase2: { visible: maxActivePhase >= 1, opacity: hasPhase2 ? 1 : (maxActivePhase >= 1 ? 0.3 : 0.1) },
      phase3: { visible: maxActivePhase >= 2, opacity: hasPhase3 ? 1 : (maxActivePhase >= 2 ? 0.3 : 0.1) }
    };
  };

  if (isLoading) {
    return (
      <div 
        className="min-h-screen relative"
        style={{
          backgroundImage: huntInvitationsBackground?.imageUrl ? `url(${huntInvitationsBackground.imageUrl})` : 'none',
          backgroundColor: '#f0eddf',
          backgroundSize: '100vw auto',
          backgroundPosition: 'center top',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}
      >
        {/* Overlay for better readability */}
        <div className="absolute inset-0 bg-sage/90"></div>
        <div className="relative z-10">
          <Navigation />
          <div className="max-w-6xl mx-auto p-4">
            <div className="animate-pulse space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white rounded-lg h-32"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundImage: huntInvitationsBackground?.imageUrl ? `url(${huntInvitationsBackground.imageUrl})` : 'none',
        backgroundColor: '#f0eddf',
        backgroundSize: '100vw auto',
        backgroundPosition: 'center top',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed'
      }}
    >
      {/* Overlay for better readability */}
      <div className="absolute inset-0 bg-sage/90"></div>
      <div className="relative z-10">
        <Navigation />
        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="space-y-6">
          {/* Header */}
          <div className="mb-6">
            <BackButton text="Tillbaka till Jaktminnen" forceHome={true} />
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Bjud in till jakt</h1>
                <p className="text-gray-600 mt-1">Skapa och hantera dina jaktinbjudningar</p>
              </div>
              
              <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
              <DialogTrigger asChild>
                <Button className="bg-orange-500 hover:bg-orange-600 font-bold">
                  <Plus className="h-4 w-4 mr-2 font-bold stroke-[3]" />
                  <span className="mt-1">Skapa ny inbjudan</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Skapa jaktinbjudan</DialogTitle>
                </DialogHeader>
                <HuntInvitationForm onSuccess={() => setShowCreateForm(false)} />
              </DialogContent>
            </Dialog>
            </div>
          </div>

          {/* Edit Form Dialog */}
          <Dialog open={showEditForm} onOpenChange={setShowEditForm}>
            <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Uppdatera jaktinbjudan</DialogTitle>
              </DialogHeader>
              {selectedInvitation && (
                <HuntInvitationForm 
                  initialData={selectedInvitation}
                  onSuccess={() => {
                    setShowEditForm(false);
                    setSelectedInvitation(null);
                  }} 
                />
              )}
            </DialogContent>
          </Dialog>



          {/* Three-Column Layout for Hunt Phases */}
          {invitations.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <Send className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Inga inbjudningar ännu</h3>
                <p className="text-gray-600 mb-4">
                  Skapa din första jaktinbjudan för att börja bjuda in jägare till dina jakter.
                </p>
                <Button 
                  onClick={() => setShowCreateForm(true)}
                  className="bg-orange-500 hover:bg-orange-600"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Skapa första inbjudan
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              {(() => {
                const phaseVisibility = getPhaseVisibility();
                
                return (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Column 1: Bjud in (Phase 1) */}
                    <div 
                      className="bg-white/70 rounded-lg p-4 shadow-sm border-2 border-red-200 transition-opacity duration-300"
                      style={{ opacity: phaseVisibility.phase1.opacity }}
                    >
                <div className="flex items-center gap-4 mb-4">
                  <div className="text-3xl font-bold text-black">
                    1
                  </div>
                  <div className="w-px h-12 bg-gray-300"></div>
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">Bjud in</h2>
                    <p className="text-sm text-gray-600">Skapa och skicka inbjudningar</p>
                  </div>
                </div>
                
                <div className="space-y-3">
                  {invitations.filter((inv: any) => inv.status === 'draft' || inv.status === 'utkast').map((invitation: any) => (
                    <InvitationCard 
                      key={invitation.id} 
                      invitation={invitation} 
                      phase="invite"
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      onSend={handleSend}
                      getRsvpCounts={getRsvpCounts}
                    />
                  ))}
                  {invitations.filter((inv: any) => inv.status === 'draft' || inv.status === 'utkast').length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <p className="text-sm">Inga utkast för tillfället</p>
                    </div>
                  )}
                </div>
              </div>

                    {/* Column 2: Planera (Phase 2) */}
                    {phaseVisibility.phase2.visible && (
                      <div 
                        className="bg-white/70 rounded-lg p-4 shadow-sm border-2 border-yellow-400 transition-opacity duration-300"
                        style={{ opacity: phaseVisibility.phase2.opacity }}
                      >
                <div className="flex items-center gap-4 mb-4">
                  <div className="text-3xl font-bold text-black">
                    2
                  </div>
                  <div className="w-px h-12 bg-gray-300"></div>
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">Planera</h2>
                    <p className="text-sm text-gray-600">Planera jaktpass och deltagare</p>
                  </div>
                </div>
                
                <div className="space-y-3">
                  {invitations.filter((inv: any) => inv.status === 'sent' || inv.status === 'skickad').map((invitation: any) => (
                    <InvitationCard 
                      key={invitation.id} 
                      invitation={invitation} 
                      phase="plan"
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      onSend={handleSend}
                      getRsvpCounts={getRsvpCounts}
                    />
                  ))}
                  {invitations.filter((inv: any) => inv.status === 'sent' || inv.status === 'skickad').length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <p className="text-sm">Inga skickade inbjudningar</p>
                    </div>
                  )}
                </div>
                      </div>
                    )}

                    {/* Column 3: Genomför (Phase 3) */}
                    {phaseVisibility.phase3.visible && (
                      <div 
                        className="bg-white/70 rounded-lg p-4 shadow-sm border-2 border-green-200 transition-opacity duration-300"
                        style={{ opacity: phaseVisibility.phase3.opacity }}
                      >
                <div className="flex items-center gap-4 mb-4">
                  <div className="text-3xl font-bold text-black">
                    3
                  </div>
                  <div className="w-px h-12 bg-gray-300"></div>
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">Genomför</h2>
                    <p className="text-sm text-gray-600">Aktiv jakt och koordination</p>
                  </div>
                </div>
                
                <div className="space-y-3">
                  {invitations.filter((inv: any) => inv.status === 'active' || inv.status === 'aktiv').map((invitation: any) => (
                    <InvitationCard 
                      key={invitation.id} 
                      invitation={invitation} 
                      phase="execute"
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      onSend={handleSend}
                      getRsvpCounts={getRsvpCounts}
                    />
                  ))}
                  {invitations.filter((inv: any) => inv.status === 'active' || inv.status === 'aktiv').length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <p className="text-sm">Inga aktiva jakter</p>
                    </div>
                  )}
                </div>
                      </div>
                    )}
                  </div>
                );
              })()}


            </>
          )}

          {/* Two-column grid: Calendar on left, Archive on right */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-12">
            {/* Min kalender - Left Column (1/3) */}
            <div>
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Min jaktkalender</h2>
                <HuntCalendar invitations={invitations} recipientInvitations={recipientInvitations || []} />
              </div>
            </div>

            {/* Arkiv - Right Column (2/3) */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">Arkiv</h2>
                {(() => {
                  // Combine hosted and invited archived hunts
                  const archivedHostedHunts = invitations.filter((inv: any) => 
                    inv.status === 'completed' || inv.status === 'arkiv' || inv.status === 'archive' || inv.status === 'archived'
                  ).map((inv: any) => ({ ...inv, huntType: 'hosted' }));
                  
                  const archivedInvitedHunts = (recipientInvitations || []).filter((inv: any) => 
                    inv.status === 'completed' || inv.status === 'arkiv' || inv.status === 'archive' || inv.status === 'archived'
                  ).map((inv: any) => ({ ...inv, huntType: 'invited' }));
                  
                  const allArchivedHunts = [...archivedHostedHunts, ...archivedInvitedHunts]
                    .sort((a, b) => new Date(b.huntDate || 0).getTime() - new Date(a.huntDate || 0).getTime());
                  
                  if (allArchivedHunts.length === 0) {
                    return <p className="text-gray-500 text-center py-8">Inga arkiverade jaktinbjudningar</p>;
                  }
                  
                  return (
                    <>
                      <div className="space-y-4">
                        {allArchivedHunts.map((invitation: any) => (
                          <Card key={`${invitation.huntType}-${invitation.id}`} className="cursor-pointer hover:shadow-md transition-shadow">
                            <CardContent className="p-4">
                              <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center gap-2">
                                  {/* Color indicator */}
                                  <div className={`w-2 h-2 rounded-full ${invitation.huntType === 'hosted' ? 'bg-orange-500' : 'bg-blue-500'}`}></div>
                                  <h3 className="font-semibold text-gray-900">{invitation.title}</h3>
                                </div>
                                <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">
                                  {getStatusText(invitation.status)}
                                </span>
                              </div>
                              <p className="text-sm text-gray-600 mb-2">{invitation.description}</p>
                              <div className="flex justify-between items-center text-xs text-gray-500">
                                <span>
                                  {invitation.huntDate ? new Date(invitation.huntDate).toLocaleDateString('sv-SE') : 'Inget datum satt'}
                                </span>
                                <span>{invitation.recipients?.length || 0} deltagare</span>
                              </div>
                              
                              {/* Action buttons */}
                              <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-gray-100">
                                <Button 
                                  size="sm"
                                  className="bg-black text-white hover:bg-gray-800 h-8 px-3 text-xs"
                                  onClick={() => {/* Add edit handler */}}
                                >
                                  <Eye className="h-3 w-3 mr-1" />
                                  Inbjudan
                                </Button>
                                <Button 
                                  size="sm"
                                  className="bg-orange-500 text-white hover:bg-orange-600 h-8 px-3 text-xs"
                                >
                                  <Link href={`/hunt-journal/${invitation.id}`} className="flex items-center">
                                    <BookOpen className="h-3 w-3 mr-1" />
                                    Jaktjournal
                                  </Link>
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                      {/* Archive Legend */}
                      <div className="mt-6 pt-4 border-t border-gray-100 text-xs text-gray-600 flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                          <span>Värd för jakt</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          <span>Inbjuden till jakt</span>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
    </div>
  );
}

// InvitationCard component for reusable invitation cards  
const InvitationCard = ({ invitation, phase, onEdit, onDelete, onSend, getRsvpCounts }: any) => {
  const rsvpCounts = getRsvpCounts(invitation.recipients);
  const totalRecipients = invitation.recipients.length;

  return (
    <Card className="hover:shadow-md transition-shadow bg-white">
      <CardContent className="p-4">
        <div className="space-y-3">
          {/* Header */}
          <div className="space-y-2">
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-semibold text-gray-900 leading-tight pr-4">{invitation.title}</h3>
              <Badge className={`${getStatusColor(invitation.status)} ${(invitation.status === 'active' || invitation.status === 'aktiv') ? 'pulse-green' : ''} flex-shrink-0`}>
                {getStatusText(invitation.status)}
              </Badge>
            </div>
            

            
            <div className="text-xs text-gray-500">
              Skapad {new Date(invitation.createdAt).toLocaleDateString('sv-SE')}
            </div>
            
            {/* Jaktområde right after timestamp */}
            {invitation.property && (
              <div className="flex items-center gap-2 text-gray-600 text-sm">
                <MapPin className="h-4 w-4" />
                <span>{invitation.property.name}</span>
              </div>
            )}
          </div>

          {/* Key Details */}
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 text-gray-600">
              <Calendar className="h-4 w-4" />
              <span>
                {invitation.huntDate ? new Date(invitation.huntDate).toLocaleDateString('sv-SE') : 'Inget datum'}
                {invitation.huntEndDate && 
                  ` - ${new Date(invitation.huntEndDate).toLocaleDateString('sv-SE')}`
                }
                {invitation.huntTime && ` kl. ${invitation.huntTime}`}
              </span>
            </div>
            
            <div className="flex items-center gap-2 text-gray-600">
              <Users className="h-4 w-4" />
              <div>
                <span>{totalRecipients} {phase === "execute" ? "deltagare" : "mottagare"}</span>
                {phase === "plan" && invitation.rsvpDeadline && (
                  <div className="text-xs text-gray-500 mt-0.5">
                    {(() => {
                      const deadlineDate = new Date(invitation.rsvpDeadline);
                      const today = new Date();
                      const diffTime = deadlineDate.getTime() - today.getTime();
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                      
                      if (diffDays > 0) {
                        return `${diffDays} dagar kvar att svara`;
                      } else if (diffDays === 0) {
                        return `Sista dagen att svara`;
                      } else {
                        return `Svarsdatum passerat`;
                      }
                    })()}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RSVP Status - Simple summary only */}
          {totalRecipients > 0 && (phase === "plan" || phase === "execute") && (invitation.status === "sent" || invitation.status === "skickad" || invitation.status === "active" || invitation.status === "aktiv") && (
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>{rsvpCounts.accepted} ja</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                <span>{rsvpCounts.declined} nej</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                <span>{rsvpCounts.pending} väntar</span>
              </div>
            </div>
          )}

          {/* Phase-specific actions */}
          <div className="flex items-center justify-between pt-3 border-t border-gray-100">
            <div className="flex items-center">
              {phase === "plan" && (
                <Button 
                  size="sm"
                  className="bg-white text-black border border-black hover:bg-gray-50 h-9 px-3 text-sm"
                  onClick={() => window.location.href = `/hunt-invitations/${invitation.id}/pass-assignment`}
                >
                  <MapPin className="h-4 w-4 mr-1" />
                  Passfördelning
                </Button>
              )}
              {phase === "execute" && (
                <Button 
                  size="sm"
                  className="bg-white text-black border border-black hover:bg-gray-50 h-9 px-3 text-sm"
                  onClick={() => window.location.href = `/hunt-invitations/${invitation.id}/pass-assignment`}
                >
                  <MapPin className="h-4 w-4 mr-1" />
                  Redigera pass
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button 
                size="sm"
                className="bg-black text-white hover:bg-gray-800 h-9 px-3 text-sm"
                onClick={() => onEdit(invitation)}
              >
                <Eye className="h-4 w-4 mr-1" />
                Inbjudan
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// HuntCalendar component for displaying hunt dates
const HuntCalendar = ({ invitations, recipientInvitations }: { invitations: any[], recipientInvitations: any[] }) => {
  // Start with current month/year
  const now = new Date();
  const [currentDate, setCurrentDate] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  
  // Get current month and year
  const currentMonth = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  
  // Get first day of month and number of days
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
  const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);
  const startDate = new Date(firstDayOfMonth);
  startDate.setDate(startDate.getDate() - firstDayOfMonth.getDay());
  
  const daysInMonth = lastDayOfMonth.getDate();
  const startDay = firstDayOfMonth.getDay();
  
  // Create array of dates for calendar grid
  const calendarDays = [];
  for (let i = 0; i < 42; i++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + i);
    calendarDays.push(date);
  }
  
  // Function to check if a date has hunt activities
  const getHuntMarkers = (date: Date) => {
    // Create date string in local timezone format (YYYY-MM-DD)
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    const markers = [];
    
    // Check hosted hunts (orange markers) - include all statuses except archived
    const hostedHunts = invitations.filter(inv => {
      if (!inv.huntDate) return false;
      // Skip archived hunts for calendar display
      if (inv.status === 'completed' || inv.status === 'arkiv' || inv.status === 'archive' || inv.status === 'archived') return false;
      
      // Convert hunt dates to local date strings (YYYY-MM-DD)
      const huntStartDate = new Date(inv.huntDate);
      const huntStart = `${huntStartDate.getFullYear()}-${String(huntStartDate.getMonth() + 1).padStart(2, '0')}-${String(huntStartDate.getDate()).padStart(2, '0')}`;
      
      const huntEndDate = inv.huntEndDate ? new Date(inv.huntEndDate) : huntStartDate;
      const huntEnd = `${huntEndDate.getFullYear()}-${String(huntEndDate.getMonth() + 1).padStart(2, '0')}-${String(huntEndDate.getDate()).padStart(2, '0')}`;
      
      const matches = dateStr >= huntStart && dateStr <= huntEnd;
      
      return matches;
    });
    
    if (hostedHunts.length > 0) {
      markers.push({ type: 'hosting', count: hostedHunts.length, color: 'bg-orange-500', hunts: hostedHunts });
    }
    
    // Check invited hunts (blue markers)
    const invitedHunts = recipientInvitations.filter(inv => {
      if (!inv.huntDate) return false;
      
      // Convert hunt dates to local date strings (YYYY-MM-DD)
      const huntStartDate = new Date(inv.huntDate);
      const huntStart = `${huntStartDate.getFullYear()}-${String(huntStartDate.getMonth() + 1).padStart(2, '0')}-${String(huntStartDate.getDate()).padStart(2, '0')}`;
      
      const huntEndDate = inv.huntEndDate ? new Date(inv.huntEndDate) : huntStartDate;
      const huntEnd = `${huntEndDate.getFullYear()}-${String(huntEndDate.getMonth() + 1).padStart(2, '0')}-${String(huntEndDate.getDate()).padStart(2, '0')}`;
      
      return dateStr >= huntStart && dateStr <= huntEnd;
    });
    
    if (invitedHunts.length > 0) {
      markers.push({ type: 'invited', count: invitedHunts.length, color: 'bg-blue-500', hunts: invitedHunts });
    }
    
    return markers;
  };
  
  // Handle clicking on calendar dates
  const handleDateClick = (date: Date, markers: any[]) => {
    if (markers.length === 0) return;
    
    // Find invited hunts and open the first one
    const invitedMarker = markers.find(marker => marker.type === 'invited');
    if (invitedMarker && invitedMarker.hunts.length > 0) {
      const huntId = invitedMarker.hunts[0].id;
      window.location.href = `/hunt-invitations/${huntId}`;
    }
  };
  
  const monthNames = [
    'Januari', 'Februari', 'Mars', 'April', 'Maj', 'Juni',
    'Juli', 'Augusti', 'September', 'Oktober', 'November', 'December'
  ];
  
  const dayNames = ['Sön', 'Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör'];
  
  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };
  
  const goToNextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };
  
  return (
    <div className="w-full">
      {/* Calendar Header */}
      <div className="flex items-center justify-between mb-4">
        <button 
          onClick={goToPreviousMonth}
          className="p-1 hover:bg-gray-100 rounded"
        >
          <span className="text-gray-600">‹</span>
        </button>
        <h3 className="text-lg font-semibold text-gray-900">
          {monthNames[currentMonth]} {currentYear}
        </h3>
        <button 
          onClick={goToNextMonth}
          className="p-1 hover:bg-gray-100 rounded"
        >
          <span className="text-gray-600">›</span>
        </button>
      </div>
      
      {/* Day Names */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {dayNames.map(day => (
          <div key={day} className="text-xs font-medium text-gray-500 text-center p-1">
            {day}
          </div>
        ))}
      </div>
      
      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map((date, index) => {
          const isCurrentMonth = date.getMonth() === currentMonth;
          const isToday = date.toDateString() === new Date().toDateString();
          const markers = getHuntMarkers(date);
          
          return (
            <div
              key={index}
              className={`
                relative p-1 h-8 text-center text-sm
                ${isCurrentMonth ? 'text-gray-900' : 'text-gray-300'}
                ${isToday ? 'font-bold' : ''}
                hover:bg-gray-50 cursor-pointer
                ${markers.length > 0 ? 'cursor-pointer' : ''}
              `}
              onClick={() => handleDateClick(date, markers)}
            >
              <span>{date.getDate()}</span>
              
              {/* Hunt markers - full day event bars */}
              {markers.length > 0 && (
                <div className="absolute bottom-0 left-0 right-0 flex flex-col gap-0.5 px-0.5">
                  {markers.map((marker, idx) => (
                    <div
                      key={idx}
                      className={`h-1 rounded-sm ${marker.color}`}
                      title={`${marker.count} ${marker.type === 'hosting' ? 'värd för jakt' : 'inbjuden till jakt'}`}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      {/* Legend */}
      <div className="mt-4 text-xs text-gray-600 flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
          <span>Värd för jakt</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
          <span>Inbjuden till jakt</span>
        </div>
      </div>
    </div>
  );
};

