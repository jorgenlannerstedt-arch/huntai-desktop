import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar, Clock, Users, MapPin, Plus, Send, Eye, Edit, Trash2, Mail, Map, CheckCircle, XCircle, Clock4 } from "lucide-react";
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
    default: 
      return status;
  }
}

export default function HuntInvitations() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedInvitation, setSelectedInvitation] = useState<any>(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showResponsesDialog, setShowResponsesDialog] = useState(false);
  const [selectedInvitationForResponses, setSelectedInvitationForResponses] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: invitations = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/hunt-invitations"],
    retry: false,
  });

  // Query for participants when viewing responses
  const { data: participants = [] } = useQuery<any[]>({
    queryKey: ["/api/hunt-invitations", selectedInvitationForResponses?.id, "participants"],
    enabled: !!selectedInvitationForResponses?.id,
    retry: false,
  });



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

  const handleViewResponses = (invitation: any) => {
    setSelectedInvitationForResponses(invitation);
    setShowResponsesDialog(true);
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
      accepted: recipients.filter(r => r.status === "accepted").length,
      declined: recipients.filter(r => r.status === "declined").length,
      pending: recipients.filter(r => r.status === "pending").length,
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
                <h1 className="text-3xl font-bold text-gray-900">Jaktinbjudningar</h1>
                <p className="text-gray-600 mt-1">Skapa och hantera dina jaktinbjudningar</p>
              </div>
              
              <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
              <DialogTrigger asChild>
                <Button className="bg-orange-500 hover:bg-orange-600">
                  <Plus className="h-4 w-4 mr-2" />
                  Ny inbjudan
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

          {/* Responses Dialog */}
          <Dialog open={showResponsesDialog} onOpenChange={setShowResponsesDialog}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Svar på inbjudan</DialogTitle>
              </DialogHeader>
              {selectedInvitationForResponses && (
                <div className="space-y-4">
                  <div className="text-sm text-gray-600">
                    <h3 className="font-semibold text-lg mb-2">{selectedInvitationForResponses.title}</h3>
                    <p>{participants.length} {participants.length === 1 ? 'person bjuden' : 'personer bjudna'}</p>
                  </div>
                  
                  <div className="space-y-3">
                    {participants.map((participant: any) => (
                      <div key={participant.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <div className="font-medium">
                            {participant.recipientFirstName && participant.recipientLastName 
                              ? `${participant.recipientFirstName} ${participant.recipientLastName}`
                              : participant.recipientName || participant.recipientEmail}
                          </div>
                          <div className="text-sm text-gray-500">{participant.recipientEmail}</div>
                          {participant.recipientRole && participant.recipientRole !== 'Skytt' && (
                            <div className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded mt-1 inline-block">
                              {participant.recipientRole}
                            </div>
                          )}
                          {participant.rsvpAt && (
                            <div className="text-xs text-gray-400 mt-1">
                              Svarade {new Date(participant.rsvpAt).toLocaleDateString('sv-SE')}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center ml-4">
                          {participant.status === 'accepted' && (
                            <div className="flex items-center gap-2 text-green-600">
                              <CheckCircle className="h-5 w-5" />
                              <span className="font-medium">Ja</span>
                            </div>
                          )}
                          {participant.status === 'declined' && (
                            <div className="flex items-center gap-2 text-red-600">
                              <XCircle className="h-5 w-5" />
                              <span className="font-medium">Nej</span>
                            </div>
                          )}
                          {participant.status === 'pending' && (
                            <div className="flex items-center gap-2 text-yellow-600">
                              <Clock4 className="h-5 w-5" />
                              <span className="font-medium">Väntar svar</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {participants.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <p>Inga deltagare ännu</p>
                    </div>
                  )}
                </div>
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
                      className="bg-white rounded-lg p-4 shadow-sm border-2 border-red-200 transition-opacity duration-300"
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
                      onViewResponses={handleViewResponses}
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
                        className="bg-white rounded-lg p-4 shadow-sm border-2 border-yellow-400 transition-opacity duration-300"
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
                      onViewResponses={handleViewResponses}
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
                        className="bg-white rounded-lg p-4 shadow-sm border-2 border-green-200 transition-opacity duration-300"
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
                      onViewResponses={handleViewResponses}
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

              {/* Archive Section */}
            <div className="mt-12">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Arkiv</h2>
                <p className="text-gray-600">Slutförda jakter - flyttas hit automatiskt dagen efter sista jaktdag</p>
              </div>
              
              <div className="space-y-4">
                {invitations.filter((inv: any) => 
                  inv.status === 'completed'
                ).length > 0 ? (
                  invitations.filter((inv: any) => 
                    inv.status === 'completed'
                  ).map((invitation: any) => (
                    <div key={invitation.id} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900">{invitation.title}</h3>
                          {invitation.description && (
                            <p className="text-gray-600 text-sm mt-1">{invitation.description}</p>
                          )}
                          
                          <div className="mt-3 space-y-1 text-sm">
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
                              <span>{invitation.recipients.length} deltagare</span>
                              {invitation.recipients.length > 0 && (
                                <span className="text-xs ml-2">
                                  ({getRsvpCounts(invitation.recipients).accepted} accepterade)
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2 ml-4">
                          <Badge variant="outline" className="text-green-600 border-green-600">
                            Genomförd
                          </Badge>
                          <Button 
                            size="sm"
                            className="bg-black text-white hover:bg-gray-800"
                            onClick={() => handleEdit(invitation)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            Inbjudan
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <Card className="text-center py-8">
                    <CardContent>
                      <div className="text-gray-500">
                        <p className="text-sm">Inga slutförda jakter ännu</p>
                        <p className="text-xs mt-1">Jakter flyttas hit automatiskt dagen efter sista jaktdag</p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
            </>
          )}
        </div>
      </main>
    </div>
  </div>
  );
}

// InvitationCard component for reusable invitation cards  
const InvitationCard = ({ invitation, phase, onEdit, onDelete, onSend, getRsvpCounts, onViewResponses }: any) => {
  const rsvpCounts = getRsvpCounts(invitation.recipients);
  const totalRecipients = invitation.recipients.length;

  return (
    <Card className="hover:shadow-md transition-shadow">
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

          {/* RSVP Status - Only show in phase 2 (plan) */}
          {totalRecipients > 0 && phase === "plan" && (invitation.status === "sent" || invitation.status === "skickad") && (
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
                  onClick={() => window.location.href = `/hunt-invitations/${invitation.id}/passfordelning`}
                >
                  <MapPin className="h-4 w-4 mr-1" />
                  Passfördelning
                </Button>
              )}
              {phase === "execute" && (
                <Button 
                  size="sm"
                  className="bg-white text-black border border-black hover:bg-gray-50 h-9 px-3 text-sm"
                  onClick={() => window.location.href = `/hunt-invitations/${invitation.id}/passfordelning`}
                >
                  <MapPin className="h-4 w-4 mr-1" />
                  Redigera pass
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              {(phase === "plan" || phase === "execute") && totalRecipients > 0 && (
                <Button 
                  size="sm"
                  variant="outline"
                  className="h-9 px-3 text-sm"
                  onClick={() => onViewResponses(invitation)}
                >
                  <Users className="h-4 w-4 mr-1" />
                  Svar
                </Button>
              )}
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