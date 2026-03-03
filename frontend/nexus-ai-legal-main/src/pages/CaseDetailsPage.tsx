import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCase, useDeleteCase } from '@/hooks/useCases';
import { useHearingsForCase } from '@/hooks/useHearings';
import { useDocumentsForCase } from '@/hooks/useDocuments';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ArrowLeft, 
  Edit, 
  Trash2, 
  Calendar, 
  User, 
  Phone, 
  Mail,
  FileText,
  Scale,
  Clock,
  Gavel
} from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const statusColors: Record<string, string> = {
  active: 'bg-green-500/20 text-green-400 border-green-500/30',
  pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  closed: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  archived: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
};

const caseTypeLabels: Record<string, string> = {
  civil: 'Civil',
  criminal: 'Criminal',
  family: 'Family',
  corporate: 'Corporate',
  constitutional: 'Constitutional',
  taxation: 'Taxation',
  labor: 'Labor',
  property: 'Property',
  other: 'Other',
};

export function CaseDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: caseData, isLoading: caseLoading } = useCase(id!);
  const { data: hearings = [], isLoading: hearingsLoading } = useHearingsForCase(id!);
  const { data: documents = [], isLoading: documentsLoading } = useDocumentsForCase(id!);
  const deleteCase = useDeleteCase();

  const handleDelete = async () => {
    try {
      await deleteCase.mutateAsync(id!);
      toast({
        title: 'Case Deleted',
        description: 'The case has been deleted successfully.',
      });
      navigate('/cases');
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete case. Please try again.',
        variant: 'destructive',
      });
    }
  };

  if (caseLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="text-center py-12">
        <Scale className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
        <h2 className="text-xl font-semibold mb-2">Case Not Found</h2>
        <p className="text-muted-foreground mb-4">
          The case you're looking for doesn't exist or has been deleted.
        </p>
        <Button onClick={() => navigate('/cases')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Cases
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/cases')}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-display text-2xl font-bold text-foreground">
                {caseData.title}
              </h1>
              <Badge className={statusColors[caseData.status]}>
                {caseData.status.charAt(0).toUpperCase() + caseData.status.slice(1)}
              </Badge>
            </div>
            <p className="text-muted-foreground">{caseData.caseNumber}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate(`/cases/${id}/edit`)}>
            <Edit className="w-4 h-4 mr-2" />
            Edit
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Case</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete this case? This action cannot be undone.
                  All associated hearings and documents will also be affected.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Case Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Scale className="w-5 h-5" />
                Case Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Case Type</p>
                  <p className="font-medium">{caseTypeLabels[caseData.caseType]}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Court</p>
                  <p className="font-medium">{caseData.court}</p>
                </div>
                {caseData.judge && (
                  <div>
                    <p className="text-sm text-muted-foreground">Presiding Judge</p>
                    <p className="font-medium">{caseData.judge}</p>
                  </div>
                )}
                {caseData.filingDate && (
                  <div>
                    <p className="text-sm text-muted-foreground">Filing Date</p>
                    <p className="font-medium">{format(new Date(caseData.filingDate), 'PPP')}</p>
                  </div>
                )}
              </div>
              {caseData.description && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Description</p>
                  <p className="text-foreground">{caseData.description}</p>
                </div>
              )}
              {caseData.applicableSections && caseData.applicableSections.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Applicable Sections</p>
                  <div className="flex flex-wrap gap-2">
                    {caseData.applicableSections.map((section, idx) => (
                      <Badge key={idx} variant="outline">{section}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tabs for Hearings and Documents */}
          <Tabs defaultValue="hearings">
            <TabsList>
              <TabsTrigger value="hearings">
                <Gavel className="w-4 h-4 mr-2" />
                Hearings ({hearings.length})
              </TabsTrigger>
              <TabsTrigger value="documents">
                <FileText className="w-4 h-4 mr-2" />
                Documents ({documents.length})
              </TabsTrigger>
            </TabsList>
            <TabsContent value="hearings" className="mt-4">
              <Card>
                <CardContent className="pt-6">
                  {hearingsLoading ? (
                    <div className="space-y-3">
                      {[...Array(3)].map((_, i) => (
                        <Skeleton key={i} className="h-16" />
                      ))}
                    </div>
                  ) : hearings.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Calendar className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>No hearings scheduled yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {hearings.map((hearing) => (
                        <div
                          key={hearing.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-full ${hearing.isCompleted ? 'bg-green-500/20' : 'bg-primary/20'}`}>
                              <Clock className={`w-4 h-4 ${hearing.isCompleted ? 'text-green-500' : 'text-primary'}`} />
                            </div>
                            <div>
                              <p className="font-medium">{hearing.purpose}</p>
                              <p className="text-sm text-muted-foreground">
                                {format(new Date(hearing.date), 'PPP p')} • {hearing.court}
                              </p>
                            </div>
                          </div>
                          <Badge variant={hearing.isCompleted ? 'default' : 'outline'}>
                            {hearing.isCompleted ? 'Completed' : 'Upcoming'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="documents" className="mt-4">
              <Card>
                <CardContent className="pt-6">
                  {documentsLoading ? (
                    <div className="space-y-3">
                      {[...Array(3)].map((_, i) => (
                        <Skeleton key={i} className="h-16" />
                      ))}
                    </div>
                  ) : documents.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>No documents uploaded yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-full bg-primary/20">
                              <FileText className="w-4 h-4 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{doc.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {doc.fileType} • {doc.createdAt ? format(new Date(doc.createdAt), 'PP') : 'Unknown date'}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Client Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Client Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-primary/20">
                  <User className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium">{caseData.clientName}</p>
                  <p className="text-sm text-muted-foreground">Client</p>
                </div>
              </div>
              {caseData.clientEmail && (
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-muted">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-medium">{caseData.clientEmail}</p>
                    <p className="text-sm text-muted-foreground">Email</p>
                  </div>
                </div>
              )}
              {caseData.clientPhone && (
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-muted">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-medium">{caseData.clientPhone}</p>
                    <p className="text-sm text-muted-foreground">Phone</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Next Hearing */}
          {caseData.nextHearingDate && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Next Hearing
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center p-4 rounded-lg bg-primary/10 border border-primary/20">
                  <p className="text-2xl font-bold text-primary">
                    {format(new Date(caseData.nextHearingDate), 'd')}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(caseData.nextHearingDate), 'MMMM yyyy')}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Notes */}
          {caseData.notes && typeof caseData.notes === 'string' && (
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-sm">{caseData.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
