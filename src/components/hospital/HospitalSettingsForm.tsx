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
    <form onSubmit={onSubmit} className="space-y-8">
      {/* Basic Info */}
      <div className="grid gap-6 p-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-medium">Basic Information</h3>
        
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="name">Institution Name</Label>
            <Input id="name" name="name" defaultValue={hospital.name} required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="type">Institution Type</Label>
            <select 
              id="type" 
              name="type" 
              defaultValue={hospital.type || 'hospital'}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="hospital">Hospital</option>
              <option value="clinic">Clinic</option>
              <option value="diagnostic-center">Diagnostic Center</option>
              <option value="pharmacy">Pharmacy</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="email">Public Email</Label>
            <Input id="email" name="email" type="email" defaultValue={hospital.email || ''} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="phone">Public Phone</Label>
            <Input id="phone" name="phone" defaultValue={hospital.phone || ''} />
          </div>
        </div>
        
        <div className="grid gap-2">
          <Label htmlFor="website">Website URL</Label>
          <Input id="website" name="website" type="url" defaultValue={hospital.website || ''} placeholder="https://" />
        </div>
      </div>

      {/* Address */}
      <div className="grid gap-6 p-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-medium">Location</h3>
        
        <div className="grid gap-2">
          <Label htmlFor="address_line1">Address Line 1</Label>
          <Input id="address_line1" name="address_line1" defaultValue={hospital.address_line1 || ''} />
        </div>
        
        <div className="grid gap-2">
          <Label htmlFor="address_line2">Address Line 2 (Optional)</Label>
          <Input id="address_line2" name="address_line2" defaultValue={hospital.address_line2 || ''} />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="grid gap-2">
            <Label htmlFor="city">City</Label>
            <Input id="city" name="city" defaultValue={hospital.city || ''} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="state">State</Label>
            <Input id="state" name="state" defaultValue={hospital.state || ''} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="postal_code">Postal Code</Label>
            <Input id="postal_code" name="postal_code" defaultValue={hospital.postal_code || ''} />
          </div>
        </div>
      </div>

      {/* Facilities */}
      <div className="grid gap-6 p-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-medium">Facilities & Services</h3>
        <p className="text-sm text-muted-foreground mb-2">
          List the facilities available at your institution, separated by commas.
        </p>
        <div className="grid gap-2">
          <Label htmlFor="facilities">Facilities</Label>
          <Textarea 
            id="facilities" 
            name="facilities" 
            defaultValue={(hospital.facilities || []).join(', ')} 
            placeholder="e.g. ICU, Pharmacy, X-Ray, 24/7 Emergency, Blood Bank"
            rows={3}
          />
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={isLoading} className="w-full md:w-auto">
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save Changes
        </Button>
      </div>
    </form>
  );
}
