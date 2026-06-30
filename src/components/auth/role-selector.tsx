'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface RoleSelectorProps {
  currentRole: 'Patient' | 'Doctor' | 'Pharmacy' | 'Hospital' | 'Diagnostic';
}

export function RoleSelector({ currentRole }: RoleSelectorProps) {
  const router = useRouter();

  const handleRoleChange = (role: string | null) => {
    if (!role || role === currentRole) return;

    switch (role) {
      case 'Patient':
        router.push('/login');
        break;
      case 'Doctor':
        router.push('/doctor/login');
        break;
      case 'Pharmacy':
        router.push('/pharmacy/login');
        break;
      case 'Hospital':
        router.push('/hospital/login');
        break;
      case 'Diagnostic':
        router.push('/diagnostic/login');
        break;
      default:
        router.push('/login');
    }
  };

  return (
    <div className="mb-6 flex items-center gap-3">
      <label className="text-sm font-medium whitespace-nowrap text-muted-foreground">Login As</label>
      <Select value={currentRole} onValueChange={handleRoleChange}>
        <SelectTrigger className="w-full h-10">
          <SelectValue placeholder="Select your role" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="Patient">Patient</SelectItem>
          <SelectItem value="Doctor">Doctor</SelectItem>
          <SelectItem value="Pharmacy">Pharmacy</SelectItem>
          <SelectItem value="Hospital">Hospital</SelectItem>
          <SelectItem value="Diagnostic">Diagnostic Center</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
