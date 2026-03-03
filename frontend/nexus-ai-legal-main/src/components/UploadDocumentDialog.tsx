import React, { useState, useRef } from 'react';
import { useCases } from '@/hooks/useCases';
import { useUploadDocument } from '@/hooks/useDocuments';
import { useCanPerformAction, useSubscription } from '@/hooks/useSubscription';
import { UpgradePrompt } from '@/components/UpgradePrompt';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Upload, FileText, Loader2, Lock } from 'lucide-react';

interface UploadDocumentDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function UploadDocumentDialog({ open, onOpenChange }: UploadDocumentDialogProps) {
    const [selectedCase, setSelectedCase] = useState<string>('none');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const { data: cases = [], isLoading: casesLoading } = useCases();
    const uploadDocument = useUploadDocument();
    const { canUploadDocument, getLimits, getUsage } = useCanPerformAction();
    const { data: subscription } = useSubscription();

    const currentTier = subscription?.tier || 'free';
    const limits = getLimits();
    const usage = getUsage();
    const canUpload = canUploadDocument();

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setSelectedFile(file);
        }
    };

    const handleUpload = async () => {
        if (!selectedFile) return;

        // Check subscription limit before allowing upload
        if (!canUpload) {
            setShowUpgradePrompt(true);
            return;
        }

        await uploadDocument.mutateAsync({
            file: selectedFile,
            caseId: selectedCase !== 'none' ? selectedCase : undefined,
        });

        // Reset and close
        setSelectedFile(null);
        setSelectedCase('none');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        onOpenChange(false);
    };

    const handleClose = () => {
        setSelectedFile(null);
        setSelectedCase('none');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        onOpenChange(false);
    };


    return (
        <>
            <UpgradePrompt
                open={showUpgradePrompt}
                onOpenChange={setShowUpgradePrompt}
                feature="documents"
                currentTier={currentTier}
            />

            <Dialog open={open} onOpenChange={handleClose}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Upload className="w-5 h-5" />
                            Upload Document
                        </DialogTitle>
                        <DialogDescription>
                            Upload a document and optionally link it to a case.
                        </DialogDescription>
                    </DialogHeader>

                    {/* Limit Warning */}
                    {!canUpload && (
                        <Alert variant="destructive" className="border-orange-500 bg-orange-500/10">
                            <Lock className="h-4 w-4" />
                            <AlertTitle>Document Limit Reached</AlertTitle>
                            <AlertDescription>
                                You've reached the maximum of {limits.documents} documents for your {currentTier} plan.
                                {' '}<span className="underline cursor-pointer hover:text-orange-400" onClick={() => setShowUpgradePrompt(true)}>Upgrade your plan</span> to upload more.
                            </AlertDescription>
                        </Alert>
                    )}

                    <div className="space-y-4 py-4">

                        {/* File Selection */}
                        <div className="space-y-2">
                            <Label>Select File</Label>
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileSelect}
                                className="hidden"
                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                            />
                            <div
                                className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                {selectedFile ? (
                                    <div className="flex items-center justify-center gap-2">
                                        <FileText className="w-5 h-5 text-primary" />
                                        <span className="text-sm font-medium truncate max-w-[200px]">
                                            {selectedFile.name}
                                        </span>
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <Upload className="w-8 h-8 mx-auto text-muted-foreground" />
                                        <p className="text-sm text-muted-foreground">
                                            Click to select a file
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            PDF, DOC, DOCX, JPG, PNG, GIF
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Case Selection */}
                        <div className="space-y-2">
                            <Label>Link to Case (Optional)</Label>
                            <Select value={selectedCase} onValueChange={setSelectedCase}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a case..." />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">
                                        <span className="text-muted-foreground">Not case related</span>
                                    </SelectItem>
                                    {casesLoading ? (
                                        <SelectItem value="loading" disabled>
                                            Loading cases...
                                        </SelectItem>
                                    ) : (
                                        cases.map((c) => (
                                            <SelectItem key={c.id} value={c.id}>
                                                {c.caseNumber} - {c.title}
                                            </SelectItem>
                                        ))
                                    )}
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                Select a case to link this document to, or leave as "Not case related" for general documents.
                            </p>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={handleClose}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleUpload}
                            disabled={!selectedFile || uploadDocument.isPending}
                        >
                            {uploadDocument.isPending ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Uploading...
                                </>
                            ) : (
                                <>
                                    <Upload className="w-4 h-4 mr-2" />
                                    Upload
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
