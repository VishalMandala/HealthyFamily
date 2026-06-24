'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, Plus, CreditCard, ChevronRight, Copy, User,
  Calendar, Building, TrendingUp, AlertCircle, Trash2, ShieldCheck, X
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useInsuranceStore, useProfileStore } from '@/lib/store';
import { HealthInsurancePolicy, PolicyType } from '@/lib/types';
import { differenceInDays } from 'date-fns';
import { toast } from 'sonner';
import { formatProfileName } from '@/lib/utils';

const PROVIDERS = [
  'Star Health and Allied Insurance',
  'HDFC ERGO General Insurance',
  'ICICI Lombard',
  'Niva Bupa Health Insurance',
  'Care Health Insurance',
  'Aditya Birla Health Insurance',
  'Bajaj Allianz General Insurance',
  'SBI General Insurance',
  'Tata AIG General Insurance',
  'Reliance General Insurance',
  'United India Insurance',
  'New India Assurance',
  'National Insurance',
  'Oriental Insurance'
];

export default function InsuranceWalletPage() {
  const { policies, addPolicy, deletePolicy } = useInsuranceStore();
  const { profiles } = useProfileStore();
  
  const [mounted, setMounted] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newPolicy, setNewPolicy] = useState<Partial<HealthInsurancePolicy>>({
    type: 'family_floater',
    providerName: '',
    planName: '',
    policyNumber: '',
    coverageAmount: 500000,
    utilizedAmount: 0,
    status: 'active'
  });
  const [selectedProfiles, setSelectedProfiles] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPolicy.providerName || !newPolicy.policyNumber || !newPolicy.renewalDate) {
      toast.error("Please fill in all required fields.");
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        ...newPolicy,
        coveredMembers: selectedProfiles.map(id => ({ profileId: id }))
      };
      await addPolicy(payload as any);
      toast.success("Insurance Policy added to wallet!");
      setShowAdd(false);
      setNewPolicy({ type: 'family_floater', providerName: '', planName: '', policyNumber: '', coverageAmount: 500000, utilizedAmount: 0, status: 'active' });
      setSelectedProfiles([]);
    } catch (err: any) {
      toast.error(err.message || "Failed to add policy");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleProfile = (id: string) => {
    if (selectedProfiles.includes(id)) {
      setSelectedProfiles(selectedProfiles.filter(p => p !== id));
    } else {
      setSelectedProfiles([...selectedProfiles, id]);
    }
  };

  const getDaysToRenewal = (date: string) => differenceInDays(new Date(date), new Date());

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="flex flex-col gap-8 pb-12 max-w-7xl mx-auto">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground flex items-center gap-2">
            <Shield className="w-5 h-5 text-green-500" />
            Smart Insurance Wallet
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your family's health insurance policies, track coverage limits, and easily access your digital cards.
          </p>
        </div>
        <Button 
          variant="default"
          size="sm"
          className="h-9 shadow-none rounded-md"
          onClick={() => setShowAdd(true)}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Policy
        </Button>
      </div>

      {/* ── Add Policy Form ── */}
      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <Card className="border border-green-500/20 bg-green-50/50 dark:bg-green-950/10 shadow-sm rounded-xl overflow-hidden mb-6">
              <div className="p-5 border-b border-border/40 flex justify-between items-center bg-background/50">
                <h3 className="font-semibold text-foreground flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-green-500" />
                  Add New Insurance Policy
                </h3>
                <button onClick={() => setShowAdd(false)} className="text-muted-foreground hover:text-foreground">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5">
                <form onSubmit={handleAddSubmit} className="space-y-6">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Provider Name *</label>
                      <Select 
                        value={newPolicy.providerName}
                        onValueChange={(val) => setNewPolicy({...newPolicy, providerName: val || ''})}
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="Select Provider" />
                        </SelectTrigger>
                        <SelectContent>
                          {PROVIDERS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Plan Name *</label>
                      <Input 
                        placeholder="e.g. Optima Restore" 
                        value={newPolicy.planName}
                        onChange={e => setNewPolicy({...newPolicy, planName: e.target.value})}
                        required
                        className="h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Policy Number *</label>
                      <Input 
                        placeholder="POL-123456789" 
                        value={newPolicy.policyNumber}
                        onChange={e => setNewPolicy({...newPolicy, policyNumber: e.target.value})}
                        required
                        className="h-9 font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Group / TPA Number (Optional)</label>
                      <Input 
                        placeholder="GRP-9876" 
                        value={newPolicy.groupNumber}
                        onChange={e => setNewPolicy({...newPolicy, groupNumber: e.target.value})}
                        className="h-9 font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Policy Type *</label>
                      <Select 
                        value={newPolicy.type}
                        onValueChange={(val: any) => setNewPolicy({...newPolicy, type: val as PolicyType})}
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue placeholder="Select Type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="individual">Individual</SelectItem>
                          <SelectItem value="family_floater">Family Floater</SelectItem>
                          <SelectItem value="corporate">Corporate (Employer)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Renewal Date *</label>
                      <Input 
                        type="date"
                        value={newPolicy.renewalDate}
                        onChange={e => setNewPolicy({...newPolicy, renewalDate: e.target.value})}
                        required
                        className="h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Coverage Amount (₹) *</label>
                      <Input 
                        type="number"
                        min="0"
                        value={newPolicy.coverageAmount || ''}
                        onChange={e => setNewPolicy({...newPolicy, coverageAmount: Number(e.target.value)})}
                        required
                        className="h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground">Premium Amount (₹) (Optional)</label>
                      <Input 
                        type="number"
                        min="0"
                        value={newPolicy.premiumAmount || ''}
                        onChange={e => setNewPolicy({...newPolicy, premiumAmount: Number(e.target.value)})}
                        className="h-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-medium text-foreground">Covered Family Members</label>
                    <div className="flex flex-wrap gap-2">
                      {profiles.map(p => (
                        <div 
                          key={p.id}
                          onClick={() => toggleProfile(p.id)}
                          className={`px-3 py-1.5 rounded-md border text-sm font-medium cursor-pointer transition-colors ${
                            selectedProfiles.includes(p.id) 
                              ? 'bg-green-500 text-white border-green-600' 
                              : 'bg-background hover:bg-muted text-muted-foreground'
                          }`}
                        >
                          {formatProfileName(p)}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-border/40">
                    <Button type="button" variant="ghost" onClick={() => setShowAdd(false)} className="mr-2 h-9">Cancel</Button>
                    <Button type="submit" disabled={isSubmitting} className="h-9">
                      {isSubmitting ? 'Saving...' : 'Save Policy'}
                    </Button>
                  </div>
                </form>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Policies Grid ── */}
      {policies.length === 0 && !showAdd ? (
        <div className="flex flex-col items-center justify-center text-center p-12 max-w-md mx-auto space-y-6 animate-fade-in mt-6 border border-dashed border-border rounded-xl bg-muted/5">
          <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
            <CreditCard className="w-10 h-10 text-green-500" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-foreground">No Policies Found</h2>
            <p className="text-muted-foreground text-sm">You haven't added any health insurance policies to your wallet yet.</p>
          </div>
          <Button onClick={() => setShowAdd(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Add Your First Policy
          </Button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          {policies.map(policy => {
            const daysToRenewal = getDaysToRenewal(policy.renewalDate);
            const utilizedPct = Math.min((policy.utilizedAmount / policy.coverageAmount) * 100, 100);
            
            return (
              <Card key={policy.id} className="relative overflow-hidden border border-border shadow-md group">
                {/* Visual Glass Header (Resembling a physical card) */}
                <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-r from-green-500/90 to-emerald-600/90" />
                
                <div className="relative p-5 pt-6 text-white space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-xl font-bold tracking-tight shadow-sm">{policy.providerName}</h3>
                      <p className="text-sm font-medium opacity-90">{policy.planName}</p>
                    </div>
                    <Badge variant="outline" className="bg-white/20 border-white/30 text-white backdrop-blur-md uppercase tracking-wider text-[10px]">
                      {policy.type.replace('_', ' ')}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center gap-6 mt-4">
                    <div className="space-y-1">
                      <p className="text-[10px] uppercase tracking-wider opacity-80 font-semibold">Policy Number</p>
                      <div className="flex items-center gap-2">
                        <p className="font-mono text-lg font-medium">{policy.policyNumber}</p>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(policy.policyNumber);
                            toast.success("Policy number copied");
                          }}
                          className="hover:bg-white/20 p-1 rounded transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5 opacity-80" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-5 bg-card space-y-6">
                  {/* Coverage Visualizer */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm font-medium">
                      <span className="text-muted-foreground">Coverage Utilization</span>
                      <span className="text-foreground">{formatCurrency(policy.utilizedAmount)} / {formatCurrency(policy.coverageAmount)}</span>
                    </div>
                    <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${utilizedPct > 80 ? 'bg-red-500' : utilizedPct > 50 ? 'bg-amber-500' : 'bg-green-500'}`}
                        style={{ width: `${utilizedPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-border/40 pt-4">
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground uppercase font-semibold">Renewal Date</p>
                      <p className={`font-medium flex items-center gap-1.5 ${daysToRenewal <= 30 ? 'text-amber-500' : 'text-foreground'}`}>
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(policy.renewalDate).toLocaleDateString()}
                        {daysToRenewal <= 30 && <AlertCircle className="w-3 h-3" />}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] text-muted-foreground uppercase font-semibold">Covered Members</p>
                      <div className="flex -space-x-2 overflow-hidden">
                        {policy.coveredMembers?.map((cm, i) => {
                          const p = profiles.find(pr => pr.id === cm.profileId);
                          if (!p) return null;
                          return (
                            <div key={cm.id} className="inline-block h-6 w-6 rounded-full ring-2 ring-background bg-primary flex items-center justify-center text-[9px] font-bold text-white shadow-sm" title={formatProfileName(p)}>
                              {formatProfileName(p).charAt(0)}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  
                  {/* Actions Footer */}
                  <div className="flex justify-end gap-2 pt-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950 h-8"
                      onClick={async () => {
                        if (confirm('Remove this policy from your wallet?')) {
                          try { await deletePolicy(policy.id); toast.success('Policy removed'); }
                          catch(e) { toast.error('Failed to remove'); }
                        }
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
