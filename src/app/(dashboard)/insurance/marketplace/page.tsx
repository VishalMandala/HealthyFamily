'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, Search, ArrowLeft, Building, Star, CheckCircle2, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { PurchaseModal } from '@/components/insurance/PurchaseModal';
import { createClient } from '@/lib/supabase/client';

export default function MarketplacePage() {
  const [plans, setPlans] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  
  const [selectedPlan, setSelectedPlan] = useState<any | null>(null);
  const supabase = createClient();

  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const { data, error } = await supabase
          .from('insurance_marketplace_plans')
          .select('*')
          .order('base_premium', { ascending: true });
          
        if (error) throw error;
        
        if (data) {
          // Format keys to camelCase to match the existing MockPlan interface
          const formattedPlans = data.map(p => ({
            id: p.id,
            providerName: p.provider_name,
            planName: p.plan_name,
            type: p.type,
            basePremium: p.base_premium,
            features: p.features,
            details: p.details,
            rating: p.rating,
            networkHospitals: p.network_hospitals
          }));
          setPlans(formattedPlans);
        }
      } catch (err) {
        console.error('Failed to fetch marketplace plans:', err);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchPlans();
  }, [supabase]);

  const filteredPlans = useMemo(() => {
    return plans.filter(p => {
      const matchesSearch = p.providerName.toLowerCase().includes(search.toLowerCase()) || p.planName.toLowerCase().includes(search.toLowerCase());
      const matchesType = typeFilter === 'all' ? true : p.type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [plans, search, typeFilter]);

  return (
    <div className="flex flex-col gap-6 pb-12 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
        <div>
          <Link href="/insurance" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground mb-2 transition-colors">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Wallet
          </Link>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Building className="w-6 h-6 text-primary" />
            Insurance Marketplace
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Compare and purchase the best health insurance plans for you and your family.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 bg-card border border-border p-4 rounded-lg shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search by provider or plan name..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-10 w-full"
          />
        </div>
        <div className="flex gap-2">
          <Button 
            variant={typeFilter === 'all' ? 'default' : 'outline'} 
            onClick={() => setTypeFilter('all')}
            className="h-10"
          >
            All Plans
          </Button>
          <Button 
            variant={typeFilter === 'family_floater' ? 'default' : 'outline'} 
            onClick={() => setTypeFilter('family_floater')}
            className="h-10"
          >
            Family Floater
          </Button>
          <Button 
            variant={typeFilter === 'individual' ? 'default' : 'outline'} 
            onClick={() => setTypeFilter('individual')}
            className="h-10"
          >
            Individual
          </Button>
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
          <p className="text-muted-foreground font-medium">Loading marketplace plans...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPlans.map(plan => (
          <motion.div
            key={plan.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex h-full"
          >
            <Card className="flex flex-col w-full overflow-hidden border border-border shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-300">
              <div className="p-5 border-b border-border/40 bg-gradient-to-r from-muted/50 to-background flex-1">
                <div className="flex justify-between items-start mb-3">
                  <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                    {plan.type === 'family_floater' ? 'Family Floater' : 'Individual'}
                  </Badge>
                  <div className="flex items-center gap-1 text-sm font-medium text-amber-500 bg-amber-50 dark:bg-amber-950/30 px-2 py-0.5 rounded border border-amber-200 dark:border-amber-900/50">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {plan.rating}
                  </div>
                </div>
                <h3 className="font-semibold text-lg text-foreground leading-tight mb-1">{plan.planName}</h3>
                <p className="text-sm font-medium text-muted-foreground">{plan.providerName}</p>
                
                <div className="mt-4 space-y-2">
                  {plan.features.slice(0, 3).map((f: string, i: number) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </div>
                  ))}
                  <div className="text-xs font-medium text-primary mt-2">
                    +{plan.features.length - 3} more benefits
                  </div>
                </div>
              </div>
              
              <div className="p-5 bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-auto">
                <div>
                  <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider mb-1">Starting From</p>
                  <p className="text-xl font-bold text-foreground flex items-baseline gap-1">
                    ₹{plan.basePremium.toLocaleString('en-IN')}
                    <span className="text-xs font-normal text-muted-foreground">/yr</span>
                  </p>
                </div>
                <Button 
                  onClick={() => setSelectedPlan(plan)}
                  className="shadow-sm w-full sm:w-auto"
                >
                  View & Buy
                </Button>
              </div>
            </Card>
          </motion.div>
        ))}
        {filteredPlans.length === 0 && (
          <div className="col-span-full py-12 text-center text-muted-foreground">
            No plans found matching your search criteria.
          </div>
        )}
      </div>
      )}

      <PurchaseModal 
        plan={selectedPlan} 
        open={!!selectedPlan} 
        onClose={() => setSelectedPlan(null)} 
      />
    </div>
  );
}
