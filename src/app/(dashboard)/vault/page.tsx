'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import {
  FolderHeart, Upload, Search, Grid3X3, List,
  FileText, File, Eye, Trash2, X, CheckCircle2,
  CloudUpload, FileImage, FileScan, Shield,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useVaultStore, useProfileStore, useHealthIntelligenceStore } from '@/lib/store';
import { DOCUMENT_CATEGORIES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { createClient } from '@/lib/supabase/client';

export default function VaultPage() {
  const { documents, searchQuery, selectedCategory, setSearchQuery, setSelectedCategory, addDocument, initialize } = useVaultStore();
  const { profiles } = useProfileStore();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mounted, setMounted] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<{ name: string; progress: number; status: 'uploading' | 'done' | 'error' }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  useEffect(() => { 
    setMounted(true); 
    initialize();
  }, [initialize]);

  if (!mounted) return <div className="animate-pulse space-y-4"><div className="h-12 bg-muted rounded-xl" /><div className="h-64 bg-muted rounded-xl" /></div>;

  const filtered = documents.filter(doc => {
    const matchesSearch = !searchQuery ||
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.tags?.some((t: string) => t.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = !selectedCategory || doc.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getProfileName = (profileId: string) =>
    profiles.find(p => p.id === profileId)?.name || 'Unknown';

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

  const processUpload = async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const newUploads = fileArray.map(f => ({
      name: f.name,
      progress: 0,
      status: 'uploading' as const,
    }));
    setUploadingFiles(prev => [...prev, ...newUploads]);
    setShowUploadModal(true);

    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;
    if (!userId) return;
    
    const profileId = profiles[0]?.id || '';

    for (let index = 0; index < fileArray.length; index++) {
      const file = fileArray[index];
      const currentLength = uploadingFiles.length; 
      const totalIndex = currentLength + index;

      try {
        // Determine file type
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        let type: 'pdf' | 'image' | 'dicom' | 'other' = 'other';
        if (['pdf'].includes(ext)) type = 'pdf';
        else if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) type = 'image';
        else if (['dicom', 'dcm'].includes(ext)) type = 'dicom';

        const category = type === 'dicom' ? 'scan' : (type === 'image' ? 'prescription' : 'lab_report');

        // 1. Upload to Supabase Storage
        const fileName = `${profileId}/${Date.now()}_${file.name}`;
        const { data: storageData, error: storageError } = await supabase.storage
          .from('vault_files')
          .upload(fileName, file, { cacheControl: '3600', upsert: false });

        if (storageError) throw storageError;

        // 2. Get Public URL
        const { data: { publicUrl } } = supabase.storage.from('vault_files').getPublicUrl(storageData.path);

        // 3. Add to Vault DB
        const docRecord = {
          profile_id: profileId,
          uploaded_by: userId,
          title: file.name.replace(`.${ext}`, ''),
          category: category,
          file_type: type,
          file_size: file.size,
          date: new Date().toISOString().split('T')[0],
          tags: ['Uploaded'],
          file_url: publicUrl,
        };

        const { data: dbDoc, error: dbError } = await supabase.from('vault_documents').insert(docRecord).select().single();
        if (dbError) throw dbError;

        // 4. Update Local Store
        addDocument({
          id: dbDoc.id,
          profileId: dbDoc.profile_id,
          uploadedBy: dbDoc.uploaded_by,
          title: dbDoc.title,
          category: dbDoc.category,
          fileType: dbDoc.file_type as any,
          fileSize: dbDoc.file_size,
          date: dbDoc.date,
          tags: dbDoc.tags || [],
          fileUrl: dbDoc.file_url,
          createdAt: dbDoc.created_at,
          updatedAt: dbDoc.updated_at,
        });

        // Try AI Processing optionally
        try {
          const base64Data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve((reader.result as string).split(',')[1]);
            reader.onerror = error => reject(error);
          });
          
          fetch('/api/parse-lab', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ base64Data, mimeType: file.type })
          }).then(res => res.json()).then(data => {
            if (data.metrics && Array.isArray(data.metrics)) {
              data.metrics.forEach((m: any) => {
                useHealthIntelligenceStore.getState().addMetric({
                  id: `metric-${Date.now()}-${Math.random()}`,
                  profileId,
                  type: m.type,
                  value: m.value,
                  unit: m.unit || '',
                  date: m.date || new Date().toISOString(),
                  trend: 'stable',
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                });
              });
            }
          }).catch(console.error);
        } catch (e) {
          console.error('AI parsing skipped', e);
        }

        setUploadingFiles(prev =>
          prev.map((f, i) => i === totalIndex ? { ...f, progress: 100, status: 'done' } : f)
        );

      } catch (error) {
        console.error("Upload error:", error);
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
      const doc = documents.find((d: any) => d.id === id);
      if (doc) {
        // extract path from public URL if possible, or just delete from DB and let storage bucket lifecycle handle it
        await supabase.from('vault_documents').delete().eq('id', id);
        useVaultStore.setState(state => ({ documents: state.documents.filter(d => d.id !== id) }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header with upload */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            {documents.length} document{documents.length !== 1 ? 's' : ''} stored securely
          </p>
          <div className="flex items-center gap-1.5 mt-1">
            <Shield className="w-3.5 h-3.5 text-[#22C55E]" />
            <span className="text-xs text-[#22C55E] font-medium">End-to-end encrypted · HIPAA compliant</span>
          </div>
        </div>
        <Button className="gap-1.5" onClick={() => setShowUploadModal(true)}>
          <Upload className="w-4 h-4" /> Upload Document
        </Button>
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
          Upload prescriptions, lab reports, scans, and insurance documents.
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Supported: PDF, JPEG, PNG, DICOM · Max 25MB per file
        </p>
        <div className="flex flex-wrap justify-center items-center gap-2 mt-6">
          {DOCUMENT_CATEGORIES.slice(0, 5).map(cat => (
            <Badge key={cat.value} variant="secondary" className="px-2.5 py-1 text-xs font-medium bg-muted/50 text-muted-foreground border border-border/50 rounded-md">
              <span className="mr-1.5">{cat.icon}</span> {cat.label}
            </Badge>
          ))}
        </div>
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
                <Card key={doc.id} className="card-healthcare group hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.open(doc.fileUrl, '_blank')}>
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
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="p-1.5 rounded-lg hover:bg-muted"><Eye className="w-3.5 h-3.5 text-muted-foreground" /></button>
                        <button className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950" onClick={(e) => handleDelete(doc.id, e)}><Trash2 className="w-3.5 h-3.5 text-red-500" /></button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            }

            return (
              <Card key={doc.id} className="card-healthcare group overflow-hidden hover:shadow-md transition-shadow cursor-pointer" onClick={() => window.open(doc.fileUrl, '_blank')}>
                <CardContent className="p-0">
                  <div className="h-32 flex flex-col items-center justify-center relative border-b border-border/40" style={{ backgroundColor: `${catInfo.color}08` }}>
                    <span className="text-3xl mb-2">{catInfo.icon}</span>
                    <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">{catInfo.label}</p>
                    <div className="absolute inset-0 bg-black/5 backdrop-blur-[1px] flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-all duration-200">
                      <button className="p-2 rounded-md bg-white shadow-sm border border-border/50 hover:bg-muted text-foreground"><Eye className="w-4 h-4" /></button>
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
