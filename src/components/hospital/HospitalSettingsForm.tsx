'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Loader2, Save } from 'lucide-react';
import { updateHospitalProfile } from '@/app/actions/hospitalSettings';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, MapPin, Activity as ActivityIcon } from 'lucide-react';

export default function HospitalSettingsForm({ hospital }: { hospital: any }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    const result = await updateHospitalProfile(hospital.id, data);

    setIsLoading(false);

    if (result.success) {
      toast.success('Hospital profile updated successfully');
      router.refresh();
    } else {
      toast.error(result.error || 'Failed to update profile');
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8 animate-in fade-in duration-500 pb-10">
      
      {/* Basic Info */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-blue-50 to-white dark:from-slate-900 dark:to-slate-900 border-b border-slate-100 dark:border-slate-800 px-6 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Basic Information</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Core details about your institution.</p>
          </div>
        </div>
        <CardContent className="p-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="name">Institution Name</Label>
              <Input id="name" name="name" defaultValue={hospital.name} required className="bg-slate-50 dark:bg-slate-900/50" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="type">Institution Type</Label>
              <select 
                id="type" 
                name="type" 
                defaultValue={hospital.type || 'hospital'}
                className="flex h-10 w-full rounded-md border border-input bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="hospital">Hospital</option>
                <option value="clinic">Clinic</option>
                <option value="diagnostic-center">Diagnostic Center</option>
                <option value="pharmacy">Pharmacy</option>
              </select>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2 mt-6">
            <div className="grid gap-2">
              <Label htmlFor="email">Public Email</Label>
              <Input id="email" name="email" type="email" defaultValue={hospital.email || ''} className="bg-slate-50 dark:bg-slate-900/50" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone">Public Phone</Label>
              <Input id="phone" name="phone" defaultValue={hospital.phone || ''} className="bg-slate-50 dark:bg-slate-900/50" />
            </div>
          </div>
          
          <div className="grid gap-2 mt-6">
            <Label htmlFor="website">Website URL</Label>
            <Input id="website" name="website" type="url" defaultValue={hospital.website || ''} placeholder="https://" className="bg-slate-50 dark:bg-slate-900/50" />
          </div>
        </CardContent>
      </Card>

      {/* Address */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-50 to-white dark:from-slate-900 dark:to-slate-900 border-b border-slate-100 dark:border-slate-800 px-6 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Location</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Physical address of the institution.</p>
          </div>
        </div>
        <CardContent className="p-6 space-y-6">
          <div className="grid gap-2">
            <Label htmlFor="address_line1">Address Line 1</Label>
            <Input id="address_line1" name="address_line1" defaultValue={hospital.address_line1 || ''} className="bg-slate-50 dark:bg-slate-900/50" />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="address_line2">Address Line 2 (Optional)</Label>
            <Input id="address_line2" name="address_line2" defaultValue={hospital.address_line2 || ''} className="bg-slate-50 dark:bg-slate-900/50" />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="city">City</Label>
              <Input id="city" name="city" defaultValue={hospital.city || ''} className="bg-slate-50 dark:bg-slate-900/50" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="state">State</Label>
              <Input id="state" name="state" defaultValue={hospital.state || ''} className="bg-slate-50 dark:bg-slate-900/50" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="postal_code">Postal Code</Label>
              <Input id="postal_code" name="postal_code" defaultValue={hospital.postal_code || ''} className="bg-slate-50 dark:bg-slate-900/50" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Facilities */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-purple-50 to-white dark:from-slate-900 dark:to-slate-900 border-b border-slate-100 dark:border-slate-800 px-6 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center text-purple-600 dark:text-purple-400">
            <ActivityIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Facilities & Services</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">List the facilities available, separated by commas.</p>
          </div>
        </div>
        <CardContent className="p-6">
          <div className="grid gap-2">
            <Textarea 
              id="facilities" 
              name="facilities" 
              defaultValue={(hospital.facilities || []).join(', ')} 
              placeholder="e.g. ICU, Pharmacy, X-Ray, 24/7 Emergency, Blood Bank"
              rows={4}
              className="bg-slate-50 dark:bg-slate-900/50 resize-none"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end pt-4">
        <Button type="submit" disabled={isLoading} size="lg" className="w-full md:w-auto shadow-md hover:shadow-lg transition-all">
          {isLoading ? (
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          ) : (
            <Save className="mr-2 h-5 w-5" />
          )}
          Save Changes
        </Button>
      </div>
    </form>
  );
}
