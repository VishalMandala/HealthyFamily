'use client';

import React, { useState, useTransition, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Search, Plus, Upload, FileText, CheckCircle2, AlertTriangle, Loader2, Sparkles, Filter, Trash2, ArrowRight } from 'lucide-react';
import { bulkAddDoctorsToHospital } from '@/app/actions/hospitalDoctors';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import AddDoctorModal from './AddDoctorModal';

interface DoctorsRosterClientProps {
  doctorsList: any[];
  hospitalId: string;
}

export default function DoctorsRosterClient({ doctorsList, hospitalId }: DoctorsRosterClientProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('All');
  
  // Bulk Onboarding States
  const [bulkOpen, setBulkOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [rawText, setRawText] = useState('');
  const [parsedDoctors, setParsedDoctors] = useState<any[]>([]);
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Extract unique departments for filtering
  const departments = ['All', ...Array.from(new Set(doctorsList.map(d => d.department || 'Unassigned')))];

  // Filtering Logic
  const filteredDoctors = doctorsList.filter(link => {
    const docInfo = link.doctor;
    if (!docInfo) return false;

    const matchesSearch = 
      docInfo.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      docInfo.specialization.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (docInfo.email && docInfo.email.toLowerCase().includes(searchQuery.toLowerCase()));

    const dept = link.department || 'Unassigned';
    const matchesDept = selectedDept === 'All' || dept === selectedDept;

    return matchesSearch && matchesDept;
  });

  // CSV parsing helper
  const handleCSVParse = (text: string) => {
    try {
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length <= 1) {
        toast.error('CSV appears to be empty or contains no records.');
        return;
      }

      // Headers extraction
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/["']/g, ''));
      const emailIdx = headers.findIndex(h => h.includes('email'));
      const nameIdx = headers.findIndex(h => h.includes('name'));
      const specIdx = headers.findIndex(h => h.includes('spec'));
      const deptIdx = headers.findIndex(h => h.includes('dept') || h.includes('unit'));

      if (nameIdx === -1 || emailIdx === -1) {
        toast.error('CSV must include "Name" and "Email" columns.');
        return;
      }

      const rows = [];
      for (let i = 1; i < lines.length; i++) {
        // Regex to parse comma separated values while ignoring commas within quotes
        const matches = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(',');
        const cleanValues = matches.map(v => v.trim().replace(/^["']|["']$/g, ''));

        if (cleanValues.length === 0) continue;

        const email = cleanValues[emailIdx] || '';
        const name = cleanValues[nameIdx] || '';
        const specialization = specIdx !== -1 ? cleanValues[specIdx] : 'general';
        const department = deptIdx !== -1 ? cleanValues[deptIdx] : 'General Medicine';

        if (name && email) {
          rows.push({
            name,
            email,
            specialization: specialization || 'general',
            department: department || 'General Medicine',
            isValid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
          });
        }
      }

      setParsedDoctors(rows);
      if (rows.length > 0) {
        toast.success(`Successfully parsed ${rows.length} doctor profiles.`);
      } else {
        toast.error('No valid doctor rows parsed.');
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to parse CSV format.');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readCSVFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readCSVFile(file);
    }
  };

  const readCSVFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      handleCSVParse(text);
    };
    reader.readAsText(file);
  };

  const handlePasteSubmit = () => {
    if (!rawText.trim()) {
      toast.error('Please enter CSV data first.');
      return;
    }
    handleCSVParse(rawText);
  };

  const handleBulkOnboardSubmit = () => {
    const validDoctors = parsedDoctors.filter(d => d.isValid);
    if (validDoctors.length === 0) {
      toast.error('No valid doctor records to upload.');
      return;
    }

    startTransition(async () => {
      const result = await bulkAddDoctorsToHospital(hospitalId, validDoctors);
      if (result.success) {
        toast.success(`Successfully imported ${result.successCount} doctors! (${result.errorCount} skipped/failed)`);
        setBulkOpen(false);
        setParsedDoctors([]);
        setRawText('');
      } else {
        toast.error('Bulk upload failed.');
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Doctors Roster</h2>
          <p className="text-muted-foreground">
            Manage and credential medical specialists affiliated with your institution.
          </p>
        </div>
        
        <div className="flex gap-2 w-full sm:w-auto">
          <Button 
            variant="outline" 
            onClick={() => setBulkOpen(true)}
            className="flex-1 sm:flex-initial gap-1.5 border-blue-500/20 text-blue-600 hover:bg-blue-500/5 hover:text-blue-700"
          >
            <Upload className="h-4 w-4" />
            Bulk Onboard
          </Button>
          <AddDoctorModal hospitalId={hospitalId} />
        </div>
      </div>

      {/* Search and filter controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by doctor name, specialization, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
          <div className="flex gap-1.5 overflow-x-auto pb-1 max-w-[320px] sm:max-w-none no-scrollbar">
            {departments.map((dept) => (
              <button
                key={dept}
                onClick={() => setSelectedDept(dept)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedDept === dept
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-card border text-muted-foreground hover:bg-muted'
                }`}
              >
                {dept}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Roster Card */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Credentialed Staff</CardTitle>
              <CardDescription>
                Roster of affiliated professionals, synchronized across the platform.
              </CardDescription>
            </div>
            <Badge variant="outline" className="font-semibold text-blue-600 bg-blue-50 dark:bg-blue-950/30">
              {filteredDoctors.length} Specialists Online
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="font-bold">Doctor</TableHead>
                  <TableHead className="font-bold">Specialization</TableHead>
                  <TableHead className="font-bold">Department</TableHead>
                  <TableHead className="font-bold">Status</TableHead>
                  <TableHead className="text-right font-bold">Added On</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDoctors.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center h-64 text-muted-foreground">
                      <div className="flex flex-col items-center justify-center space-y-3">
                        <div className="relative w-44 h-44 rounded-2xl overflow-hidden border-2 border-dashed border-gray-200 dark:border-gray-700">
                          <img 
                            src="/images/hospital_roster_empty.png" 
                            alt="Empty Roster" 
                            className="object-cover w-full h-full opacity-80"
                          />
                        </div>
                        <div>
                          <h4 className="text-base font-semibold text-foreground">No Specialists Found</h4>
                          <p className="text-xs max-w-sm mx-auto mt-1">
                            We couldn't find any doctor matching your filters. Try adjusting your query or onboard new staff.
                          </p>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredDoctors.map((link) => {
                    const doctor = link.doctor;
                    if (!doctor) return null;

                    return (
                      <TableRow key={link.id} className="hover:bg-muted/20 transition-colors">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9 border border-border">
                              <AvatarImage src={doctor.avatar_url || ''} alt={doctor.name} />
                              <AvatarFallback className="bg-blue-100 text-blue-600 font-medium">
                                {doctor.name.replace('Dr. ', '').charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col">
                              <span className="font-semibold text-slate-900 dark:text-slate-100">{doctor.name}</span>
                              <span className="text-xs text-muted-foreground">{doctor.email}</span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium text-slate-700 dark:text-slate-300">
                          {doctor.specialization}
                        </TableCell>
                        <TableCell>
                          {link.department ? (
                            <Badge variant="secondary" className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300 font-medium">
                              {link.department}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-sm">Unassigned</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="default" className="bg-emerald-500 hover:bg-emerald-600 font-medium text-white shadow-sm">
                            Active
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground text-sm">
                          {new Date(link.created_at).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Onboarding Dialog */}
      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-blue-500" />
              Bulk Onboard Doctor Roster
            </DialogTitle>
            <DialogDescription>
              Import multiple specialists instantly using a CSV file or direct tabular data.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 my-2">
            {/* Template instructions */}
            <div className="p-3 bg-muted rounded-lg text-xs space-y-1 text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-foreground">Required Headers:</span>
              <code className="block bg-background px-2 py-1 rounded text-blue-600 mt-1">
                Name, Email, Specialization, Department
              </code>
              <span className="block mt-1">Example: <code className="text-blue-500">Dr. Sarah Connor, sarah@cyberdyne.com, Neurologist, Neurology</code></span>
            </div>

            {parsedDoctors.length === 0 ? (
              <div className="space-y-4">
                {/* Drag and Drop Zone */}
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                    isDragging
                      ? 'border-blue-600 bg-blue-500/5'
                      : 'border-border hover:border-blue-500/50 hover:bg-muted/40'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <Upload className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                  <p className="font-medium text-sm">Drag & drop your CSV file here or click to browse</p>
                  <p className="text-xs text-muted-foreground mt-1">Only .csv files supported</p>
                </div>

                <div className="relative flex items-center justify-center py-2">
                  <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                  <span className="relative bg-background px-3 text-xs text-muted-foreground uppercase font-semibold">Or Paste Data</span>
                </div>

                {/* Textarea Paste Option */}
                <div className="space-y-2">
                  <textarea
                    rows={4}
                    placeholder="Dr. Peter Venkman, peter@ghostbusters.org, Psychiatry, Parapsychology"
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    className="w-full text-sm font-mono border rounded-lg p-3 bg-muted/20 outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <Button size="sm" variant="secondary" className="w-full" onClick={handlePasteSubmit}>
                    Parse Tabular Data
                  </Button>
                </div>
              </div>
            ) : (
              /* Preview parsed results */
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-semibold">Roster Preview ({parsedDoctors.length} doctors found)</span>
                  <Button variant="ghost" size="sm" onClick={() => setParsedDoctors([])} className="text-red-500 hover:bg-red-50">
                    <Trash2 className="h-4 w-4 mr-1" /> Reset
                  </Button>
                </div>

                <div className="rounded-lg border max-h-[250px] overflow-y-auto">
                  <Table>
                    <TableHeader className="bg-muted/50 sticky top-0 z-10">
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Specialty</TableHead>
                        <TableHead>Dept</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {parsedDoctors.map((doc, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{doc.name}</TableCell>
                          <TableCell className="max-w-[150px] truncate">{doc.email}</TableCell>
                          <TableCell>{doc.specialization}</TableCell>
                          <TableCell>{doc.department}</TableCell>
                          <TableCell>
                            {doc.isValid ? (
                              <Badge className="bg-green-500 text-white">Valid</Badge>
                            ) : (
                              <Badge variant="destructive" className="flex items-center gap-0.5">
                                <AlertTriangle className="h-3 w-3" /> Error
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={() => { setBulkOpen(false); setParsedDoctors([]); setRawText(''); }} disabled={isPending}>
              Cancel
            </Button>
            {parsedDoctors.length > 0 && (
              <Button onClick={handleBulkOnboardSubmit} disabled={isPending}>
                {isPending ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Importing...</>
                ) : (
                  <>Import Active Roster <ArrowRight className="h-4 w-4 ml-1.5" /></>
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
