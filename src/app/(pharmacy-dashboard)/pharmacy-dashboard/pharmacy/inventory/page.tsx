'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Loader2, PackagePlus, AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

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

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Inventory Management</h1>
        <p className="text-muted-foreground mt-1">Manage stock levels, pricing, and reorder points.</p>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="text-lg flex items-center">
            <PackagePlus className="w-5 h-5 mr-2" /> Add New Medication
          </CardTitle>
        </CardHeader>
        <CardContent>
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
            <Button type="submit" disabled={isAdding || !newItemName}>
              {isAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
              Add Item
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {inventory.map((item) => (
          <Card key={item.id} className={`flex flex-col overflow-hidden transition-all ${item.stock_level <= item.reorder_point ? 'border-red-200 bg-red-50/10' : ''}`}>
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">{item.medication_name}</CardTitle>
                  <CardDescription>
                    Price: {item.unit_price ? `₹${item.unit_price}` : 'Not set'}
                  </CardDescription>
                </div>
                {item.stock_level <= item.reorder_point && (
                  <Badge variant="destructive" className="flex items-center">
                    <AlertTriangle className="w-3 h-3 mr-1" /> Low Stock
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex-1">
              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <span className="text-sm font-medium">Current Stock</span>
                <div className="flex items-center gap-3">
                  <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateStock(item.id, item.stock_level, -1)}>
                    -
                  </Button>
                  <span className="font-bold text-lg w-8 text-center">{item.stock_level}</span>
                  <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateStock(item.id, item.stock_level, 1)}>
                    +
                  </Button>
                </div>
              </div>
              <p className="text-xs text-muted-foreground text-center mt-3">Reorder Point: {item.reorder_point}</p>
            </CardContent>
            <CardFooter className="pt-0">
              <Button variant="ghost" size="sm" className="w-full text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => deleteItem(item.id)}>
                <Trash2 className="w-4 h-4 mr-2" /> Remove Item
              </Button>
            </CardFooter>
          </Card>
        ))}
        {inventory.length === 0 && (
          <div className="col-span-full py-12 flex flex-col items-center justify-center text-center bg-muted/20 border border-dashed rounded-2xl">
            <PackagePlus className="w-12 h-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium text-foreground">Inventory is empty</h3>
            <p className="text-muted-foreground text-sm max-w-sm mt-1">
              Start adding medications to track your pharmacy's stock levels.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
