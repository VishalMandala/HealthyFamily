'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Shield, Users, IndianRupee, Info, CheckCircle2, FileText, CreditCard, QrCode, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { useProfileStore, useInsuranceStore } from '@/lib/store';
import { formatProfileName } from '@/lib/utils';
import { PolicyType } from '@/lib/types';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';

interface MockPlan {
  id: string;
  providerName: string;
  planName: string;
  type: PolicyType;
  basePremium: number;
  features: string[];
  details?: {
    roomRent: string;
    coPay: string;
    waitingPeriod: string;
    prePostHospitalization: string;
    dayCare: string;
    maternity: string;
  };
}

interface PurchaseModalProps {
  plan: MockPlan | null;
  open: boolean;
  onClose: () => void;
}

const COVERAGE_OPTIONS = [
  { label: '₹5,00,000', value: 500000, multiplier: 1 },
  { label: '₹10,00,000', value: 1000000, multiplier: 1.6 },
  { label: '₹25,00,000', value: 2500000, multiplier: 2.5 },
  { label: '₹50,00,000', value: 5000000, multiplier: 3.8 },
  { label: '₹1,00,00,000 (1 Cr)', value: 10000000, multiplier: 5.5 },
];

export function PurchaseModal({ plan, open, onClose }: PurchaseModalProps) {
  const router = useRouter();
  const { profiles } = useProfileStore();
  const { addPolicy } = useInsuranceStore();
  
  const [step, setStep] = useState(1);
  const [coverage, setCoverage] = useState(COVERAGE_OPTIONS[0]);
  const [selectedProfiles, setSelectedProfiles] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'upi'>('razorpay');
  const [utrNumber, setUtrNumber] = useState('');

  // Load Razorpay script dynamically
  useEffect(() => {
    if (open && !document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]')) {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.head.appendChild(script);
    }
  }, [open]);

  if (!open || !plan) return null;

  const toggleProfile = (id: string) => {
    if (selectedProfiles.includes(id)) {
      setSelectedProfiles(selectedProfiles.filter(p => p !== id));
    } else {
      setSelectedProfiles([...selectedProfiles, id]);
    }
  };

  // Calculate dynamic premium
  const memberMultiplier = Math.max(1, selectedProfiles.length * 0.8); // 1st member is base, subsequent members add 80% to premium
  const estimatedPremium = Math.round(plan.basePremium * coverage.multiplier * memberMultiplier);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
  };

  const handleRedirect = () => {
    // Phase 1: Redirect to Insurer via Affiliate Link
    const PROVIDER_AFFILIATE_LINKS: Record<string, string> = {
      'HDFC ERGO': 'https://www.hdfcergo.com/health-insurance',
      'Niva Bupa': 'https://www.nivabupa.com/health-insurance.html',
      'Care Health Insurance': 'https://www.careinsurance.com/health-insurance.html',
      'Star Health': 'https://www.starhealth.in/health-insurance',
      'ICICI Lombard': 'https://www.icicilombard.com/health-insurance',
      'Aditya Birla': 'https://www.adityabirlacapital.com/healthinsurance/'
    };

    const baseUrl = PROVIDER_AFFILIATE_LINKS[plan.providerName] || 'https://www.policybazaar.com/health-insurance/';
    const mockAffiliateLink = `${baseUrl}?utm_source=healthyfamily_affiliate_network&plan=${encodeURIComponent(plan.planName)}&coverage=${coverage.value}`;
    
    // Open in new tab
    window.open(mockAffiliateLink, '_blank');
    
    // Move to Step 3: Upload Prompt
    setStep(3);
  };

  const handleNextStep = () => {
    if (selectedProfiles.length === 0) {
      toast.error("Please select at least one family member to cover.");
      return;
    }
    setStep(2);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-card w-full max-w-2xl rounded-xl shadow-lg border border-border flex flex-col max-h-[90vh] overflow-hidden"
      >
        <div className="flex items-center justify-between p-5 border-b border-border bg-muted/20">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Shield className="w-6 h-6 text-primary" />
              {step === 1 ? 'Configure Your Policy' : step === 2 ? 'Complete Your Purchase' : 'Next Steps'}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {step === 1 ? `Configure your ${plan.planName} policy details.` : step === 2 ? `Redirecting to ${plan.providerName}` : `Track your new policy`}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="shrink-0 h-8 w-8">
            <X className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="p-6 overflow-y-auto space-y-8">
          {/* Policy Overview (Hide on Step 3) */}
          {step !== 3 && (
            <div className="flex flex-col md:flex-row justify-between gap-6 border border-border rounded-lg p-5 bg-card shadow-sm">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{plan.providerName}</p>
                <h3 className="text-2xl font-bold text-foreground">{plan.planName}</h3>
                <div className="flex items-center gap-2 mt-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase">
                    {plan.type.replace('_', ' ')}
                  </span>
                </div>
              </div>
              
              <div className="bg-primary/5 rounded-lg p-4 min-w-[200px] border border-primary/20 flex flex-col justify-center items-center text-center">
                <p className="text-xs font-medium text-muted-foreground mb-1">Estimated Annual Premium</p>
                <p className="text-3xl font-bold text-primary flex items-baseline justify-center gap-1">
                  {formatCurrency(estimatedPremium)}
                  <span className="text-xs font-normal text-muted-foreground">/yr</span>
                </p>
                <p className="text-[10px] text-muted-foreground mt-2 flex items-center justify-center gap-1">
                  <Info className="w-3 h-3" /> Includes all taxes
                </p>
              </div>
            </div>
          )}

          {step === 1 ? (
            <div className="grid md:grid-cols-2 gap-8">
              {/* Left Column: Configuration */}
              <div className="space-y-6">
                <div className="space-y-3">
                  <label className="text-sm font-semibold flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-primary" />
                    Select Coverage Amount
                  </label>
                  <Select 
                    value={coverage.value.toString()} 
                    onValueChange={(val) => {
                      const option = COVERAGE_OPTIONS.find(o => o.value.toString() === val);
                      if (option) setCoverage(option);
                    }}
                  >
                    <SelectTrigger className="w-full h-12 text-base">
                      <SelectValue placeholder="Select Coverage" />
                    </SelectTrigger>
                    <SelectContent>
                      {COVERAGE_OPTIONS.map(opt => (
                        <SelectItem key={opt.value} value={opt.value.toString()}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Higher coverage provides more security against rising medical costs.
                  </p>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-semibold flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" />
                    Select Family Members to Cover
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {profiles.map(p => (
                      <div 
                        key={p.id}
                        onClick={() => toggleProfile(p.id)}
                        className={`flex items-center justify-between px-4 py-3 rounded-md border cursor-pointer transition-all ${
                          selectedProfiles.includes(p.id) 
                            ? 'border-primary bg-primary/5 ring-1 ring-primary ring-offset-0' 
                            : 'border-border bg-card hover:bg-muted'
                        }`}
                      >
                        <span className="text-sm font-medium">{formatProfileName(p)}</span>
                        <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                          selectedProfiles.includes(p.id) ? 'bg-primary border-primary text-primary-foreground' : 'border-input'
                        }`}>
                          {selectedProfiles.includes(p.id) && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                    ))}
                  </div>
                  {selectedProfiles.length === 0 && (
                    <p className="text-xs text-red-500 font-medium">You must select at least one member.</p>
                  )}
                </div>
              </div>

              {/* Right Column: Features Summary */}
              <div className="space-y-4">
                <h4 className="text-sm font-semibold">Plan Information</h4>
                
                <Accordion type="single" defaultValue="highlights" className="w-full bg-card border border-border rounded-lg overflow-hidden shadow-sm">
                  <AccordionItem value="highlights" className="border-b border-border">
                    <AccordionTrigger className="px-4 py-3 hover:bg-muted/50 font-medium text-sm">
                      Plan Highlights
                    </AccordionTrigger>
                    <AccordionContent className="px-4 pb-4 pt-1 space-y-3 bg-muted/20">
                      {plan.features.map((feature, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <span className="text-sm text-foreground">{feature}</span>
                        </div>
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                  
                  {plan.details && (
                    <AccordionItem value="details" className="border-none">
                      <AccordionTrigger className="px-4 py-3 hover:bg-muted/50 font-medium text-sm">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-muted-foreground" />
                          Comprehensive Details
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-4 pb-4 pt-1">
                        <div className="grid grid-cols-1 gap-y-3 gap-x-4 text-sm mt-1">
                          <div>
                            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-0.5">Room Rent Limit</p>
                            <p className="text-foreground">{plan.details.roomRent}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-0.5">Co-Payment</p>
                            <p className="text-foreground">{plan.details.coPay}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-0.5">Waiting Period</p>
                            <p className="text-foreground">{plan.details.waitingPeriod}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-0.5">Pre & Post Hospitalization</p>
                            <p className="text-foreground">{plan.details.prePostHospitalization}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-0.5">Day Care</p>
                              <p className="text-foreground text-xs leading-relaxed">{plan.details.dayCare}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-0.5">Maternity</p>
                              <p className="text-foreground text-xs leading-relaxed">{plan.details.maternity}</p>
                            </div>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  )}
                </Accordion>
              </div>
            </div>
          ) : step === 2 ? (
            <div className="space-y-6 text-center py-6">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Shield className="w-10 h-10 text-primary" />
              </div>
              <h3 className="text-2xl font-bold">Almost there!</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                You will now be redirected securely to the official <strong>{plan.providerName}</strong> portal to complete your application and payment.
              </p>
              
              <div className="bg-amber-50 dark:bg-amber-950/30 p-4 rounded-lg border border-amber-200 dark:border-amber-900 max-w-lg mx-auto mt-6 text-left">
                <p className="text-sm text-amber-800 dark:text-amber-300">
                  <strong>Important:</strong> After completing your purchase on the insurer's website, don't forget to return here to add your new policy to your Smart Insurance Wallet!
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6 text-center py-10">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-10 h-10 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold">Did you complete your purchase?</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                We've opened the {plan.providerName} portal in a new tab. Once you've successfully purchased your policy and received your PDF, you can track it here!
              </p>
            </div>
          )}
        </div>

        <div className="p-5 border-t border-border bg-muted/30 flex justify-end gap-3">
          {step === 1 ? (
            <>
              <Button variant="outline" onClick={onClose} className="h-11 px-6">Cancel</Button>
              <Button 
                onClick={handleNextStep} 
                className="h-11 px-8 text-base font-semibold shadow-md"
                disabled={selectedProfiles.length === 0}
              >
                Proceed to Insurer
              </Button>
            </>
          ) : step === 2 ? (
            <>
              <Button variant="outline" onClick={() => setStep(1)} className="h-11 px-6">Back</Button>
              <Button 
                onClick={handleRedirect} 
                className="h-11 px-8 text-base font-semibold shadow-md gap-2"
              >
                Go to {plan.providerName} Portal
              </Button>
            </>
          ) : (
            <Button 
              onClick={() => {
                onClose();
                router.push('/insurance');
              }} 
              className="h-11 px-8 text-base font-semibold shadow-md"
            >
              Go to My Insurance Wallet
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
