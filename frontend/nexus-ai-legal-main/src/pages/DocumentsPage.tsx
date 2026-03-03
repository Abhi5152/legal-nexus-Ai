import React, { useState } from 'react';
import { useCases } from '@/hooks/useCases';
import { UploadDocumentDialog } from '@/components/UploadDocumentDialog';
import { useDocuments, useDeleteDocument, useGetDocumentUrl } from '@/hooks/useDocuments';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  FileText,
  Upload,
  Search,
  Filter,
  Download,
  Eye,
  Trash2,
  FolderOpen,
  File,
  FileImage,
  Loader2,
} from 'lucide-react';
import { format } from 'date-fns';
import { Document } from '@/types';

const getFileIcon = (type: string) => {
  if (type?.includes('pdf')) return FileText;
  if (type?.includes('image')) return FileImage;
  return File;
};

const formatFileSize = (bytes: number) => {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export function DocumentsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [caseFilter, setCaseFilter] = useState<string>('all');
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);

  const { data: documents = [], isLoading: docsLoading } = useDocuments();
  const { data: cases = [], isLoading: casesLoading } = useCases();
  const deleteDocument = useDeleteDocument();
  const getDocumentUrl = useGetDocumentUrl();

  const isLoading = docsLoading || casesLoading;

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.tags || []).some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCase = caseFilter === 'all' || doc.caseId === caseFilter;
    return matchesSearch && matchesCase;
  });

  const handleViewDocument = async (doc: Document) => {
    if (doc.filePath) {
      const url = await getDocumentUrl.mutateAsync(doc.filePath);
      window.open(url, '_blank');
    }
  };

  const handleDownloadDocument = async (doc: Document) => {
    if (doc.filePath) {
      const url = await getDocumentUrl.mutateAsync(doc.filePath);
      const link = document.createElement('a');
      link.href = url;
      link.download = doc.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDeleteDocument = (doc: Document) => {
    if (confirm('Are you sure you want to delete this document?')) {
      deleteDocument.mutate(doc);
    }
  };

  const pdfCount = documents.filter(d => d.type?.includes('pdf') || d.fileType?.includes('pdf')).length;
  const imageCount = documents.filter(d => d.type?.includes('image') || d.fileType?.includes('image')).length;
  const totalSize = documents.reduce((acc, d) => acc + (d.size || d.fileSize || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Document Management
          </h1>
          <p className="text-muted-foreground">
            Securely store and manage all your legal documents
          </p>
        </div>
        <div>
          <Button
            variant="gold"
            onClick={() => setUploadDialogOpen(true)}
          >
            <Upload className="w-4 h-4 mr-2" />
            Upload Document
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {isLoading ? (
          [...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))
        ) : (
          <>
            <Card>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-3 rounded-lg bg-accent/10">
                  <FolderOpen className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="text-2xl font-bold font-display">{documents.length}</p>
                  <p className="text-sm text-muted-foreground">Total Documents</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-3 rounded-lg bg-info/10">
                  <FileText className="w-5 h-5 text-info" />
                </div>
                <div>
                  <p className="text-2xl font-bold font-display">{pdfCount}</p>
                  <p className="text-sm text-muted-foreground">PDF Files</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-3 rounded-lg bg-success/10">
                  <FileImage className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold font-display">{imageCount}</p>
                  <p className="text-sm text-muted-foreground">Images</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center gap-4">
                <div className="p-3 rounded-lg bg-white">
                  <File className="w-5 h-5 text-black" />
                </div>
                <div>
                  <p className="text-2xl font-bold font-display">{formatFileSize(totalSize)}</p>
                  <p className="text-sm text-muted-foreground">Total Size</p>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search documents by name or tags..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Select value={caseFilter} onValueChange={setCaseFilter}>
          <SelectTrigger className="w-full sm:w-60">
            <Filter className="w-4 h-4 mr-2" />
            <SelectValue placeholder="Filter by Case" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Cases</SelectItem>
            {cases.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.caseNumber}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Document List */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display">Documents</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {isLoading ? (
              [...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-16" />
              ))
            ) : filteredDocs.length > 0 ? (
              filteredDocs.map((doc) => {
                const FileIcon = getFileIcon(doc.type || doc.fileType || '');
                const linkedCase = cases.find((c) => c.id === doc.caseId);

                return (
                  <div
                    key={doc.id}
                    className="flex items-center gap-4 p-4 rounded-lg border border-border hover:bg-muted/50 transition-colors"
                  >
                    <div className="p-3 rounded-lg bg-muted">
                      <FileIcon className="w-5 h-5 text-muted-foreground" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">{doc.name}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{formatFileSize(doc.size || doc.fileSize || 0)}</span>
                        <span>•</span>
                        <span>v{doc.version}</span>
                        <span>•</span>
                        <span>{format(doc.uploadedAt || doc.createdAt || new Date(), 'dd MMM yyyy')}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {(doc.tags || []).map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>

                    {linkedCase && (
                      <Badge variant="secondary" className="text-xs">
                        {linkedCase.caseNumber}
                      </Badge>
                    )}

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleViewDocument(doc)}
                        disabled={getDocumentUrl.isPending}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleDownloadDocument(doc)}
                        disabled={getDocumentUrl.isPending}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => handleDeleteDocument(doc)}
                        disabled={deleteDocument.isPending}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12">
                <FolderOpen className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No documents found</p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => setUploadDialogOpen(true)}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Your First Document
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Upload Dialog */}
      <UploadDocumentDialog
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
      />
    </div>
  );
}
