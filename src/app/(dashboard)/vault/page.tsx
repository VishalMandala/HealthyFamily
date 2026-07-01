'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import {
  FolderHeart, Upload, Search, Grid3X3, List,
  FileText, File, Eye, Trash2, X, CheckCircle2,
  CloudUpload, FileImage, FileScan, Shield, User,
  RefreshCw, Loader2, Sparkles
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useProfileStore, useHealthIntelligenceStore } from '@/lib/store';
import { DOCUMENT_CATEGORIES } from '@/lib/constants';
import { cn, formatProfileName } from '@/lib/utils';
import { format } from 'date-fns';
import { createClient } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { parseDocumentWithAI } from '@/app/actions/ai-parsing';
import HealthTimeline from './HealthTimeline';

export default function VaultPage() {
  const { profiles } = useProfileStore();
  const [documents, setDocuments] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const currentProfileId = activeProfileId || profiles[0]?.id;

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mounted, setMounted] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<{ name: string; progress: number; status: 'uploading' | 'done' | 'error' }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();
  const [parsingDocIds, setParsingDocIds] = useState<string[]>([]);
  const [isSyncingAbha, setIsSyncingAbha] = useState(false);

  useEffect(() => { 
    setMounted(true); 
  }, []);

  useEffect(() => {
    if (currentProfileId) {
      fetchDocuments(currentProfileId);
    }
  }, [currentProfileId]);

  const fetchDocuments = async (profileId: string) => {
    const { data, error } = await supabase
      .from('fhir_document_reference')
      .select('*')
      .eq('profile_id', profileId)
      .order('created_at', { ascending: false });
    
    if (data) {
      setDocuments(data.map(d => ({
        id: d.id,
        profileId: d.profile_id,
        title: d.title,
        category: d.type_display, // Mapped from category during migration
        fileUrl: d.content_url,
        date: d.date,
        tags: ['FHIR'],
        fileType: d.content_type,
        isParsed: d.is_parsed
      })));
    }
  };

  const handleParseDocument = async (docId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!currentProfileId) return;
    
    setParsingDocIds(prev => [...prev, docId]);
    toast.info("AI is analyzing the document...");
    
    const result = await parseDocumentWithAI(docId, currentProfileId);
    
    setParsingDocIds(prev => prev.filter(id => id !== docId));
    if (result.success) {
      if (result.metricsCount === 0) {
        toast.success("Document analyzed, but no measurable metrics found.");
      } else {
        toast.success(`Success! Extracted ${result.metricsCount} health metrics.`);
      }
      fetchDocuments(currentProfileId); // Refresh to update is_parsed status
    } else {
      toast.error(result.error || "Failed to analyze document");
    }
  };

  const handleAbhaSync = async () => {
    if (!currentProfileId) return;
    setIsSyncingAbha(true);
    toast.info("Syncing records from ABHA Network...");
    
    try {
      const res = await fetch('/api/abha/sync-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: currentProfileId })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error);
      
      toast.success("Successfully synced records from ABHA!");
      fetchDocuments(currentProfileId);
    } catch (e: any) {
      toast.error(e.message || "Failed to sync ABHA records");
    } finally {
      setIsSyncingAbha(false);
    }
  };

  if (!mounted) return <div className="animate-pulse space-y-4"><div className="h-12 bg-muted rounded-xl" /><div className="h-64 bg-muted rounded-xl" /></div>;

  const filtered = documents.filter(doc => {
    const matchesSearch = !searchQuery ||
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.tags?.some((t: string) => t.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = !selectedCategory || doc.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getProfileName = (profileId: string) => {
    const p = profiles.find(p => p.id === profileId);
    return p ? formatProfileName(p) : 'Unknown';
  };

  const getCategoryInfo = (cat: string) =>
    DOCUMENT_CATEGORIES.find(c => c.value === cat) || DOCUMENT_CATEGORIES[5];

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleViewDocument = async (doc: any, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent card click if it's on a button
    
    // Attempt to generate signed URL
    const { data, error } = await supabase.storage
      .from('vault_files')
      .createSignedUrl(doc.fileUrl, 300); // 5 minute TTL
      
    if (error || !data?.signedUrl) {
      toast.error('Failed to access document. It may have been deleted.');
      return;
    }
    
    window.open(data.signedUrl, '_blank');
  };

  const processUpload = async (files: FileList | File[]) => {
    if (!currentProfileId) {
      toast.error("Please select a profile first");
      return;
    }

    const fileArray = Array.from(files);
    const newUploads = fileArray.map(f => ({
      name: f.name,
      progress: 0,
      status: 'uploading' as const,
    }));
    setUploadingFiles(prev => [...prev, ...newUploads]);
    setShowUploadModal(true);

    for (let index = 0; index < fileArray.length; index++) {
      const file = fileArray[index];
      const currentLength = uploadingFiles.length; 
      const totalIndex = currentLength + index;

      try {
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        let type: 'pdf' | 'image' | 'dicom' | 'other' = 'other';
        if (['pdf'].includes(ext)) type = 'pdf';
        else if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) type = 'image';
        else if (['dicom', 'dcm'].includes(ext)) type = 'dicom';

        const category = type === 'dicom' ? 'scan' : (type === 'image' ? 'prescription' : 'lab_report');

        const formData = new FormData();
        formData.append('file', file);
        formData.append('profileId', currentProfileId);
        formData.append('category', category);

        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error || 'Upload failed');
        }

        const { document: dbDoc } = await response.json();

        setDocuments(prev => [{
          id: dbDoc.id,
          profileId: dbDoc.profile_id,
          title: dbDoc.title,
          category: dbDoc.type_display,
          fileUrl: dbDoc.content_url, // This is now a storage path, not a public URL
          date: dbDoc.date,
          tags: ['FHIR'],
          fileType: dbDoc.content_type,
          isParsed: dbDoc.is_parsed
        }, ...prev]);

        setUploadingFiles(prev =>
          prev.map((f, i) => i === totalIndex ? { ...f, progress: 100, status: 'done' } : f)
        );

        // Auto-parse in background for supported types
        if (['lab_report', 'prescription', 'scan'].includes(category)) {
          setParsingDocIds(prev => [...prev, dbDoc.id]);
          toast.info(`Analyzing ${dbDoc.title} in the background...`);
          
          parseDocumentWithAI(dbDoc.id, currentProfileId).then((result) => {
            setParsingDocIds(prev => prev.filter(id => id !== dbDoc.id));
            if (result.success) {
              if (result.metricsCount && result.metricsCount > 0) {
                toast.success(`Extracted ${result.metricsCount} metrics from ${dbDoc.title}. View them in Intelligence!`, { duration: 5000 });
              }
              setDocuments(prev => prev.map(d => d.id === dbDoc.id ? { ...d, isParsed: true } : d));
            } else {
              toast.error(result.error || `Failed to analyze ${dbDoc.title}`);
            }
          }).catch(console.error);
        }

      } catch (error: any) {
        console.error("Upload error:", error);
        toast.error(error.message || `Failed to upload ${file.name}`);
        setUploadingFiles(prev =>
          prev.map((f, i) => i === totalIndex ? { ...f, progress: 100, status: 'error' } : f)
        );
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      processUpload(e.dataTransfer.files);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processUpload(e.target.files);
    }
  };

  const getFileIcon = (filename: string) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext || '')) return <FileImage className="w-5 h-5 text-purple-500" />;
    if (['pdf'].includes(ext || '')) return <FileText className="w-5 h-5 text-red-500" />;
    if (['dicom', 'dcm'].includes(ext || '')) return <FileScan className="w-5 h-5 text-blue-500" />;
    return <File className="w-5 h-5 text-gray-500" />;
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await supabase.from('fhir_document_reference').delete().eq('id', id);
      setDocuments(prev => prev.filter(d => d.id !== id));
      toast.success("Document deleted");
    } catch (e) {
      console.error(e);
      toast.error("Failed to delete document");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-10">
      
      {/* Profile Selector */}
      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        {profiles.map((profile) => (
          <button
            key={profile.id}
            onClick={() => setActiveProfileId(profile.id)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all flex-shrink-0 flex items-center gap-2 ${
              currentProfileId === profile.id
                ? 'bg-foreground text-background shadow-md'
                : 'bg-card border text-muted-foreground hover:bg-muted'
            }`}
          >
            <User className="w-4 h-4" />
            {formatProfileName(profile)}
          </button>
        ))}
      </div>

      {/* Header with upload */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Health Vault</h2>
          <div className="flex items-center gap-1.5 mt-1">
            <Shield className="w-3.5 h-3.5 text-[#22C55E]" />
            <span className="text-xs text-[#22C55E] font-medium">End-to-end encrypted · HIPAA compliant</span>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href="/vault/chat">
            <Button className="gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/30 transition-all hover:scale-105">
              <Sparkles className="w-4 h-4" /> Ask Health Vault AI
            </Button>
          </Link>
          {profiles.find(p => p.id === currentProfileId)?.isAbhaLinked && (
            <Button variant="outline" className="gap-1.5 bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800" onClick={handleAbhaSync} disabled={isSyncingAbha}>
              <RefreshCw className={cn("w-4 h-4", isSyncingAbha && "animate-spin")} /> 
              Sync from ABHA
            </Button>
          )}
          <Button variant="outline" className="gap-1.5" onClick={() => setShowUploadModal(true)}>
            <Upload className="w-4 h-4" /> Upload Document
          </Button>
        </div>
      </div>

      {/* Drag and Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={cn(
          'relative border-2 border-dashed rounded-2xl p-8 lg:p-12 text-center cursor-pointer transition-all duration-300',
          isDragOver
            ? 'border-[#2563EB] bg-[#2563EB]/5 scale-[1.02]'
            : 'border-border hover:border-[#2563EB]/50 hover:bg-muted/30'
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png,.webp,.dicom,.dcm"
          onChange={handleFileSelect}
          className="hidden"
        />
        <CloudUpload className={cn(
          'w-12 h-12 mx-auto mb-4 transition-colors',
          isDragOver ? 'text-[#2563EB]' : 'text-muted-foreground'
        )} />
        <h3 className="text-base font-semibold text-foreground">
          {isDragOver ? 'Drop files here!' : 'Drag & drop your health documents'}
        </h3>
        <p className="text-sm text-muted-foreground mt-2">
          Upload prescriptions, lab reports, scans, and insurance documents for {getProfileName(currentProfileId!)}.
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Supported: PDF, JPEG, PNG, DICOM · Max 25MB per file
        </p>
      </div>

      {/* Upload Progress Modal */}
      {showUploadModal && uploadingFiles.length > 0 && (
        <Card className="card-healthcare border-[#2563EB]/30">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <CloudUpload className="w-4 h-4 text-[#2563EB]" />
                Uploading Documents
              </CardTitle>
              <button onClick={() => { setShowUploadModal(false); setUploadingFiles([]); }} className="text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {uploadingFiles.map((file, i) => (
              <div key={i} className="flex items-center gap-3">
                {file.status === 'done' ? (
                  <CheckCircle2 className="w-5 h-5 text-[#22C55E] flex-shrink-0" />
                ) : (
                  getFileIcon(file.name)
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
                  <div className="h-1.5 bg-muted rounded-full mt-1 overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-500',
                        file.status === 'done' ? 'bg-[#22C55E]' : (file.status === 'error' ? 'bg-red-500' : 'bg-[#2563EB]')
                      )}
                      style={{ width: `${file.progress}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {file.status === 'done' ? '✅ Done' : (file.status === 'error' ? '❌ Error' : `${Math.round(file.progress)}%`)}
                </span>
              </div>
            ))}
            {uploadingFiles.every(f => f.status === 'done' || f.status === 'error') && (
              <div className="p-3 rounded-lg bg-[#22C55E]/10 text-center">
                <p className="text-sm font-medium text-[#22C55E]">
                  🎉 Uploads completed!
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Search and filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search reports, prescriptions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('grid')}
            className={cn('p-2 rounded-lg transition-colors touch-target', viewMode === 'grid' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted')}
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={cn('p-2 rounded-lg transition-colors touch-target', viewMode === 'list' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted')}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Category pills */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 lg:mx-0 lg:px-0">
        <button
          onClick={() => setSelectedCategory(null)}
          className={cn(
            'px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap touch-target',
            !selectedCategory
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground hover:bg-muted/80'
          )}
        >
          All
        </button>
        {DOCUMENT_CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => setSelectedCategory(cat.value)}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap touch-target',
              selectedCategory === cat.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            )}
          >
            <span>{cat.icon}</span>
            {cat.label}
          </button>
        ))}
      </div>

      {/* Visual Health Timelines */}
      {currentProfileId && (
        <HealthTimeline profileId={currentProfileId} />
      )}

      {/* Documents */}
      {filtered.length > 0 ? (
        <div className={cn(
          viewMode === 'grid'
            ? 'grid sm:grid-cols-2 lg:grid-cols-3 gap-4'
            : 'space-y-3'
        )}>
          {filtered.map((doc: any) => {
            const catInfo = getCategoryInfo(doc.category);
            const profileName = getProfileName(doc.profileId);

            if (viewMode === 'list') {
              return (
                <Card key={doc.id} className="card-healthcare group hover:shadow-md transition-shadow cursor-pointer" onClick={(e) => handleViewDocument(doc, e)}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <div className="p-2.5 rounded-xl flex-shrink-0" style={{ backgroundColor: `${catInfo.color}15` }}>
                        <FileText className="w-5 h-5" style={{ color: catInfo.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-foreground line-clamp-1">{doc.title}</h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {profileName} · {format(new Date(doc.date), 'MMM d, yyyy')}
                        </p>
                      </div>
                      <Badge variant="secondary" className="text-[10px]" style={{ backgroundColor: `${catInfo.color}15`, color: catInfo.color }}>
                        {catInfo.label}
                      </Badge>
                      
                      {/* AI Parse Button for List View */}
                      {['lab_report', 'prescription', 'scan'].includes(doc.category) && (
                        doc.isParsed ? (
                          <Badge variant="outline" className="bg-green-50 text-green-600 border-green-200 dark:bg-green-900/20 text-[10px] ml-2">
                            ✨ Parsed
                          </Badge>
                        ) : (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="h-7 text-xs px-2 ml-2 bg-indigo-50 text-indigo-600 border-indigo-200 hover:bg-indigo-100 hover:text-indigo-700 dark:bg-indigo-900/20 dark:border-indigo-800"
                            onClick={(e) => handleParseDocument(doc.id, e)}
                            disabled={parsingDocIds.includes(doc.id)}
                          >
                            {parsingDocIds.includes(doc.id) ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : "✨ Analyze"}
                          </Button>
                        )
                      )}

                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-auto">
                        <button className="p-1.5 rounded-lg hover:bg-muted" onClick={(e) => handleViewDocument(doc, e)}><Eye className="w-3.5 h-3.5 text-muted-foreground" /></button>
                        <button className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950" onClick={(e) => handleDelete(doc.id, e)}><Trash2 className="w-3.5 h-3.5 text-red-500" /></button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            }

            return (
              <Card key={doc.id} className="card-healthcare group overflow-hidden hover:shadow-md transition-shadow cursor-pointer" onClick={(e) => handleViewDocument(doc, e)}>
                <CardContent className="p-0">
                  <div className="h-32 flex flex-col items-center justify-center relative border-b border-border/40" style={{ backgroundColor: `${catInfo.color}08` }}>
                    <span className="text-3xl mb-2">{catInfo.icon}</span>
                    <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">{catInfo.label}</p>
                    <div className="absolute inset-0 bg-black/5 backdrop-blur-[1px] flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-200">
                      <button className="p-2 rounded-md bg-white shadow-sm border border-border/50 hover:bg-muted text-foreground" onClick={(e) => handleViewDocument(doc, e)}><Eye className="w-4 h-4" /></button>
                      <button className="p-2 rounded-md bg-white shadow-sm border border-border/50 hover:bg-red-50 text-red-500" onClick={(e) => handleDelete(doc.id, e)}><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                  <div className="p-4">
                    <h4 className="text-sm font-medium text-foreground line-clamp-1">{doc.title}</h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      {profileName} · {format(new Date(doc.date), 'MMM d, yyyy')}
                    </p>
                    <div className="flex flex-wrap gap-1 mt-2.5">
                      {doc.tags?.slice(0, 3).map((tag: string) => (
                        <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 py-0 h-5">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    
                    {/* AI Parse Button for Grid View */}
                    {['lab_report', 'prescription', 'scan'].includes(doc.category) && (
                      <div className="mt-3 flex">
                        {doc.isParsed ? (
                          <Badge variant="outline" className="bg-green-50 text-green-600 border-green-200 dark:bg-green-900/20 text-xs w-full justify-center py-1">
                            ✨ AI Parsed
                          </Badge>
                        ) : (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="w-full text-xs bg-indigo-50 text-indigo-600 border-indigo-200 hover:bg-indigo-100 hover:text-indigo-700 dark:bg-indigo-900/20 dark:border-indigo-800"
                            onClick={(e) => handleParseDocument(doc.id, e)}
                            disabled={parsingDocIds.includes(doc.id)}
                          >
                            {parsingDocIds.includes(doc.id) ? (
                              <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Analyzing...</>
                            ) : (
                              "✨ Analyze with AI"
                            )}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="card-healthcare">
          <CardContent className="py-16 text-center">
            <FolderHeart className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-base font-semibold text-foreground">No documents found</h3>
            <p className="text-sm text-muted-foreground mt-1">
              {searchQuery ? 'Try a different search term' : 'Upload your first health document'}
            </p>
            <Button className="mt-4 gap-1.5" onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-4 h-4" /> Upload Document
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
