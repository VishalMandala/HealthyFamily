'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Loader2, PackagePlus, AlertTriangle, Plus, Trash2, ArrowUpCircle, ArrowDownCircle, Boxes } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { getPredictiveInventoryAlerts } from '@/app/actions/pharmacyDashboard';

type InventoryItem = {
  id: string;
  medication_name: string;
  stock_level: number;
  reorder_point: number;
  unit_price: number | null;
  pharmacy_id: string;
};

export default function PharmacyInventoryPage() {
  const supabase = createClient();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pharmacyId, setPharmacyId] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<any[]>([]);

  // New Item Form
  const [newItemName, setNewItemName] = useState('');
  const [newItemStock, setNewItemStock] = useState('');
  const [newItemReorder, setNewItemReorder] = useState('10');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    fetchInventory();
  }, [supabase]);

  async function fetchInventory() {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) {
      setLoading(false);
      return;
    }
    
    const { data: staffData } = await supabase
      .from('pharmacy_staff')
      .select('pharmacy_id')
      .eq('user_id', userData.user.id)
      .single();

    if (staffData?.pharmacy_id) {
      setPharmacyId(staffData.pharmacy_id);
      
      const { data, error } = await supabase
        .from('pharmacy_inventory')
        .select('*')
        .eq('pharmacy_id', staffData.pharmacy_id)
        .order('medication_name', { ascending: true });
        
      if (data) {
        setInventory(data as any);
      }

      const predictiveRes = await getPredictiveInventoryAlerts();
      if (predictiveRes.success) {
        setAlerts(predictiveRes.alerts || []);
      }
    }
    setLoading(false);
  }

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pharmacyId || !newItemName) return;

    setIsAdding(true);
    const { error } = await supabase.from('pharmacy_inventory').insert({
      pharmacy_id: pharmacyId,
      medication_name: newItemName,
      stock_level: parseInt(newItemStock || '0', 10),
      reorder_point: parseInt(newItemReorder || '10', 10),
      unit_price: newItemPrice ? parseFloat(newItemPrice) : null
    });

    if (error) {
      toast.error('Failed to add item: ' + error.message);
    } else {
      toast.success('Item added to inventory');
      setNewItemName('');
      setNewItemStock('');
      setNewItemPrice('');
      fetchInventory();
    }
    setIsAdding(false);
  };

  const updateStock = async (id: string, currentStock: number, change: number) => {
    const newStock = Math.max(0, currentStock + change);
    setInventory(inventory.map(item => item.id === id ? { ...item, stock_level: newStock } : item));
    
    const { error } = await supabase
      .from('pharmacy_inventory')
      .update({ stock_level: newStock })
      .eq('id', id);
      
    if (error) {
      toast.error('Failed to update stock');
      fetchInventory(); // Revert on failure
    } else {
      toast.success('Stock updated');
    }
  };

  const deleteItem = async (id: string) => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    
    const { error } = await supabase
      .from('pharmacy_inventory')
      .delete()
      .eq('id', id);
      
    if (error) {
      toast.error('Failed to delete item');
    } else {
      toast.success('Item deleted');
      fetchInventory();
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const container = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };
  
  const itemVariant = {
    hidden: { opacity: 0, scale: 0.95, y: 20 },
    show: { opacity: 1, scale: 1, y: 0 }
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Boxes className="w-8 h-8 text-primary" /> Inventory Management
          </h1>
          <p className="text-muted-foreground mt-1">Track stock levels, set automated reorder points, and manage pricing.</p>
        </div>
      </motion.div>

      {/* Predictive Analytics Alerts Banner */}
      {alerts.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }} 
          animate={{ opacity: 1, y: 0 }}
          className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/60 rounded-3xl p-5 shadow-sm relative overflow-hidden"
        >
          <div className="flex gap-3 relative z-10">
            <div className="bg-amber-100 dark:bg-amber-900/40 p-2 rounded-xl text-amber-700 dark:text-amber-400 h-fit shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 flex-1 min-w-0">
              <h3 className="text-base font-bold text-amber-900 dark:text-amber-400">
                Predictive Inventory Stock Warnings
              </h3>
              <p className="text-sm text-amber-700 dark:text-amber-500 leading-relaxed">
                Based on active local prescriptions in the HealthyFamily registry, the following stock levels are projected to deplete within 7 days:
              </p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 pt-2">
                {alerts.map((alert, i) => (
                  <div key={i} className="bg-white/80 dark:bg-black/30 border border-amber-200/60 p-3 rounded-2xl flex flex-col justify-between gap-1 text-xs">
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 block truncate">{alert.medication_name}</span>
                      <span className="text-slate-500 block mt-0.5">Runs out in: <b className="text-red-600 font-extrabold">{alert.days_remaining} days</b></span>
                    </div>
                    <div className="text-[10px] text-amber-800 dark:text-amber-500 pt-1 border-t border-amber-100/50 mt-1 flex justify-between items-center">
                      <span>Demand: {alert.daily_demand}u/day</span>
                      <span className="font-bold bg-amber-100 dark:bg-amber-900/60 px-2 py-0.5 rounded-full text-amber-800 dark:text-amber-400">Reorder {alert.recommended_reorder}u</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="border-primary/20 bg-primary/5 shadow-sm overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
          <CardHeader className="relative z-10 pb-4">
            <CardTitle className="text-lg flex items-center text-primary">
              <PackagePlus className="w-5 h-5 mr-2" /> Add New Medication
            </CardTitle>
          </CardHeader>
          <CardContent className="relative z-10">
          <form onSubmit={handleAddItem} className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input 
                placeholder="Medication Name (e.g. Paracetamol 500mg)" 
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                required
              />
            </div>
            <div className="w-full sm:w-24">
              <Input 
                type="number"
                placeholder="Stock" 
                value={newItemStock}
                onChange={(e) => setNewItemStock(e.target.value)}
              />
            </div>
            <div className="w-full sm:w-32">
              <Input 
                type="number"
                placeholder="Reorder" 
                value={newItemReorder}
                onChange={(e) => setNewItemReorder(e.target.value)}
              />
            </div>
            <div className="w-full sm:w-32">
              <Input 
                type="number"
                step="0.01"
                placeholder="Price (₹)" 
                value={newItemPrice}
                onChange={(e) => setNewItemPrice(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={isAdding || !newItemName} className="shadow-md hover:shadow-lg transition-all w-full sm:w-auto">
              {isAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
              Add Item
            </Button>
          </form>
        </CardContent>
        </Card>
      </motion.div>

      <motion.div 
        variants={container}
        initial="hidden"
        animate="show"
        className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
      >
        {inventory.map((item) => {
          const isLowStock = item.stock_level <= item.reorder_point;
          const matchAlert = alerts.find(a => a.id === item.id);
          const hasPredictiveWarning = !!matchAlert;
          return (
          <motion.div key={item.id} variants={itemVariant} layoutId={item.id}>
            <Card className={`flex flex-col overflow-hidden transition-all duration-300 h-full ${
              isLowStock 
                ? 'border-red-300 bg-gradient-to-b from-red-50/50 to-white dark:from-red-950/20 dark:to-background shadow-red-100 dark:shadow-red-900/20 shadow-lg relative' 
                : hasPredictiveWarning
                  ? 'border-amber-300 bg-gradient-to-b from-amber-50/30 to-white dark:from-amber-950/10 dark:to-background shadow-amber-50/50 shadow-md relative'
                  : 'hover:shadow-md border-border/60 hover:border-border'
            }`}>
              {(isLowStock || hasPredictiveWarning) && (
                <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${
                  isLowStock 
                    ? 'from-red-400 via-orange-400 to-red-400' 
                    : 'from-amber-400 via-yellow-400 to-amber-400'
                } animate-pulse`} />
              )}
              <CardHeader className="pb-3 flex-1">
                <div className="flex justify-between items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <CardTitle className="text-lg leading-tight break-words">{item.medication_name}</CardTitle>
                    <CardDescription className="mt-1.5 font-medium text-primary">
                      Price: {item.unit_price ? `₹${item.unit_price}` : 'Not set'}
                    </CardDescription>
                  </div>
                  {isLowStock ? (
                    <Badge variant="destructive" className="flex items-center shrink-0 shadow-sm animate-in zoom-in">
                      <AlertTriangle className="w-3 h-3 mr-1" /> Low
                    </Badge>
                  ) : hasPredictiveWarning ? (
                    <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200 flex items-center shrink-0 shadow-sm animate-in zoom-in">
                      <AlertTriangle className="w-3 h-3 mr-1" /> Warning
                    </Badge>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="pb-4">
                <div className={`p-4 rounded-xl flex flex-col gap-3 ${
                  isLowStock 
                    ? 'bg-red-100/50 dark:bg-red-900/20' 
                    : hasPredictiveWarning
                      ? 'bg-amber-50 dark:bg-amber-950/15'
                      : 'bg-muted/40'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-muted-foreground">Current Stock</span>
                    <span className="text-xs text-muted-foreground font-medium">Reorder at {item.reorder_point}</span>
                  </div>
                  
                  {hasPredictiveWarning && (
                    <div className="text-[11px] text-amber-800 dark:text-amber-400 bg-amber-100/50 dark:bg-amber-900/25 p-2.5 rounded-lg border border-amber-200/40 leading-normal">
                      ⚠️ Stockout predicted in <b>{matchAlert.days_remaining} days</b>. Daily demand: {matchAlert.daily_demand}u/day. Recommended reorder: <b>{matchAlert.recommended_reorder} units</b>.
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between bg-background border border-border/50 rounded-lg p-1 shadow-sm">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-10 w-10 rounded-md hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/30 transition-colors" 
                      onClick={() => updateStock(item.id, item.stock_level, -1)}
                    >
                      <ArrowDownCircle className="w-5 h-5" />
                    </Button>
                    
                    <div className="flex flex-col items-center justify-center flex-1 px-2">
                      <span className={`text-2xl font-bold tracking-tight ${isLowStock ? 'text-red-600 dark:text-red-400' : 'text-foreground'}`}>
                        {item.stock_level}
                      </span>
                    </div>
                    
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-10 w-10 rounded-md hover:bg-green-100 hover:text-green-600 dark:hover:bg-green-900/30 transition-colors" 
                      onClick={() => updateStock(item.id, item.stock_level, 1)}
                    >
                      <ArrowUpCircle className="w-5 h-5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="pt-0 pb-3 bg-muted/10 border-t border-border/40 mt-auto">
                <Button variant="ghost" size="sm" className="w-full text-red-500 hover:text-red-700 hover:bg-red-100 dark:hover:bg-red-900/30 mt-3 h-8" onClick={() => deleteItem(item.id)}>
                  <Trash2 className="w-3.5 h-3.5 mr-2" /> Remove Item
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
          );
        })}
        {inventory.length === 0 && (
          <motion.div variants={itemVariant} className="col-span-full py-16 flex flex-col items-center justify-center text-center bg-muted/10 border-2 border-dashed border-border/60 rounded-3xl">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
              <PackagePlus className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-foreground">Inventory is empty</h3>
            <p className="text-muted-foreground mt-2 max-w-sm">
              Start adding medications to track your pharmacy's stock levels and set automated alerts.
            </p>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
