import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar, Clock, Users, MapPin, Plus, Send, Eye, Edit, Trash2, Mail } from "lucide-react";
import Navigation from "@/components/navigation";
import HuntInvitationForm from "@/components/hunt-invitation-form";
import { formatDistanceToNow } from "date-fns";
import { sv } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function HuntInvitations() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedInvitation, setSelectedInvitation] = useState<any>(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [viewInvitation, setViewInvitation] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: invitations = [], isLoading } = useQuery({
    queryKey: ["/api/hunt-invitations"],
    retry: false,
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

  const handleView = (invitation: any) => {
    setViewInvitation(invitation);
    setShowViewDialog(true);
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "draft": return "bg-gray-500";
      case "sent": return "bg-blue-500";
      case "cancelled": return "bg-red-500";
      default: return "bg-gray-500";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "draft": return "Utkast";
      case "sent": return "Skickad";
      case "cancelled": return "Avbruten";
      default: return status;
    }
  };

  const getRsvpCounts = (recipients: any[]) => {
    const counts = {
      accepted: recipients.filter(r => r.status === "accepted").length,
      declined: recipients.filter(r => r.status === "declined").length,
      pending: recipients.filter(r => r.status === "pending").length,
      maybe: recipients.filter(r => r.status === "maybe").length,
    };
    return counts;
  };

  if (isLoading) {
    return (
      <>
        <Navigation />
        <div className="min-h-screen bg-gray-50 p-4">
          <div className="max-w-6xl mx-auto">
            <div className="animate-pulse space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white rounded-lg h-32"></div>
              ))}
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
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

          {/* Edit Form Dialog */}
          <Dialog open={showEditForm} onOpenChange={setShowEditForm}>
            <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Redigera jaktinbjudan</DialogTitle>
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

          {/* Invitations List */}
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
            <div className="space-y-4">
              {invitations.map((invitation: any) => {
                const rsvpCounts = getRsvpCounts(invitation.recipients);
                const totalRecipients = invitation.recipients.length;

                return (
                  <Card key={invitation.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex justify-between items-start">
                        <div className="flex-1 space-y-3">
                          {/* Header */}
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="text-xl font-semibold text-gray-900">{invitation.title}</h3>
                              {invitation.description && (
                                <p className="text-gray-600 mt-1 line-clamp-2">{invitation.description}</p>
                              )}
                            </div>
                            
                            <div className="flex items-center gap-2 ml-4">
                              <Badge className={getStatusColor(invitation.status)}>
                                {getStatusText(invitation.status)}
                              </Badge>
                            </div>
                          </div>

                          {/* Key Details */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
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
                            
                            {invitation.meetingPoint && (
                              <div className="flex items-center gap-2 text-gray-600">
                                <MapPin className="h-4 w-4" />
                                <span className="truncate">{invitation.meetingPoint}</span>
                              </div>
                            )}
                            
                            <div className="flex items-center gap-2 text-gray-600">
                              <Users className="h-4 w-4" />
                              <span>{totalRecipients} mottagare</span>
                            </div>
                          </div>

                          {/* RSVP Status */}
                          {totalRecipients > 0 && invitation.status === "aktiv" && (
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
                                <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                                <span>{rsvpCounts.maybe} kanske</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                                <span>{rsvpCounts.pending} väntar</span>
                              </div>
                            </div>
                          )}

                          {/* Footer */}
                          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                            <span className="text-sm text-gray-500">
                              Skapad {formatDistanceToNow(new Date(invitation.createdAt), { 
                                addSuffix: true, 
                                locale: sv 
                              })}
                            </span>
                            
                            <div className="flex items-center gap-2">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleView(invitation)}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                Visa
                              </Button>
                              
                              {invitation.status === "utkast" && (
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleEdit(invitation)}
                                >
                                  <Edit className="h-4 w-4 mr-1" />
                                  Redigera
                                </Button>
                              )}
                              
                              {invitation.status === "utkast" && totalRecipients > 0 && (
                                <Button 
                                  size="sm" 
                                  className="bg-orange-500 hover:bg-orange-600"
                                  onClick={() => handleSend(invitation.id)}
                                  disabled={sendInvitationMutation.isPending}
                                >
                                  <Send className="h-4 w-4 mr-1" />
                                  Skicka
                                </Button>
                              )}
                              
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="text-red-600 hover:text-red-700"
                                onClick={() => handleDelete(invitation.id)}
                                disabled={deleteInvitationMutation.isPending}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* View Invitation Dialog */}
        <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Jaktinbjudan - {viewInvitation?.title}</DialogTitle>
            </DialogHeader>
            
            {viewInvitation && (
              <div className="space-y-6">
                {/* Status */}
                <div className="flex items-center gap-2">
                  <Badge className={getStatusColor(viewInvitation.status)}>
                    {getStatusText(viewInvitation.status)}
                  </Badge>
                </div>

                {/* Key Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Calendar className="h-4 w-4" />
                      <span>
                        {viewInvitation.huntDate 
                          ? new Date(viewInvitation.huntDate).toLocaleDateString('sv-SE')
                          : 'Datum ej angivet'}
                        {viewInvitation.huntEndDate && 
                          ` - ${new Date(viewInvitation.huntEndDate).toLocaleDateString('sv-SE')}`
                        }
                      </span>
                    </div>
                    
                    {viewInvitation.huntTime && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Clock className="h-4 w-4" />
                        <span>{viewInvitation.huntTime}</span>
                      </div>
                    )}
                    
                    {viewInvitation.meetingPoint && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin className="h-4 w-4" />
                        <span>{viewInvitation.meetingPoint}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Users className="h-4 w-4" />
                      <span>{viewInvitation.recipients?.length || 0} inbjudna</span>
                    </div>
                    
                    {viewInvitation.rsvpDeadline && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Clock className="h-4 w-4" />
                        <span>Svara senast: {new Date(viewInvitation.rsvpDeadline).toLocaleDateString('sv-SE')}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Description */}
                {viewInvitation.description && (
                  <div className="space-y-2">
                    <h4 className="font-medium text-gray-900">Beskrivning</h4>
                    <p className="text-gray-600 whitespace-pre-wrap">{viewInvitation.description}</p>
                  </div>
                )}

                {/* Recipients */}
                {viewInvitation.recipients && viewInvitation.recipients.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-medium text-gray-900">Inbjudna ({viewInvitation.recipients.length})</h4>
                    <div className="space-y-2">
                      {viewInvitation.recipients.map((recipient: any) => (
                        <div key={recipient.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div>
                            <p className="font-medium text-gray-900">
                              {recipient.recipientName || recipient.recipientEmail}
                            </p>
                            {recipient.recipientName && (
                              <p className="text-sm text-gray-600">{recipient.recipientEmail}</p>
                            )}
                          </div>
                          <div className="text-sm">
                            <Badge variant={
                              recipient.status === 'accepted' ? 'default' :
                              recipient.status === 'declined' ? 'destructive' :
                              recipient.status === 'maybe' ? 'secondary' : 'outline'
                            }>
                              {recipient.status === 'accepted' ? 'Accepterat' :
                               recipient.status === 'declined' ? 'Avböjt' :
                               recipient.status === 'maybe' ? 'Kanske' : 'Väntar'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-4 border-t">
                  {viewInvitation.status === "utkast" && (
                    <Button 
                      variant="outline"
                      onClick={() => {
                        setShowViewDialog(false);
                        handleEdit(viewInvitation);
                      }}
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Redigera
                    </Button>
                  )}
                  
                  <Button 
                    variant="outline" 
                    onClick={() => setShowViewDialog(false)}
                  >
                    Stäng
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}