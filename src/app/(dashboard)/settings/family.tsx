'use client';

import React, { useState, useEffect } from 'react';
import {
  Users, Crown, Shield, UserPlus, Copy,
  Settings, Heart, ChevronRight, Check,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { useFamilyStore, useAuthStore } from '@/lib/store';
import { FAMILY_ROLES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import { format } from 'date-fns';

const roleIcons: Record<string, React.ElementType> = {
  owner: Crown,
  admin: Shield,
  caregiver: Heart,
  patient: Users,
};
const roleColors: Record<string, string> = {
  owner: '#F59E0B',
  admin: '#2563EB',
  caregiver: '#14B8A6',
  patient: '#8B5CF6',
};

export default function FamilySettings() {
  const { family, members, createFamily } = useFamilyStore();
  const { user } = useAuthStore();
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [newFamilyName, setNewFamilyName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isInviting, setIsInviting] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const handleCopyCode = () => {
    if (family?.inviteCode) {
      navigator.clipboard.writeText(`${window.location.origin}/invite/${family.inviteCode}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCreateFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFamilyName.trim()) return;
    setIsCreating(true);
    await createFamily(newFamilyName, `${newFamilyName} Family Group`);
    setIsCreating(false);
  };

  const handleGenerateInvite = async () => {
    if (!family || !user) return;
    setIsInviting(true);
    const supabase = createClient();
    const token = Math.random().toString(36).substring(2, 12);
    
    // We can insert an invite into family_invites if we want strict control
    await supabase.from('family_invites').insert({
      family_id: family.id,
      inviter_id: user.id,
      token,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days
    });
    
    navigator.clipboard.writeText(`${window.location.origin}/invite/${token}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    setIsInviting(false);
  };

  if (!mounted) return <div className="animate-pulse"><div className="h-64 bg-muted rounded-xl" /></div>;

  if (!family) {
    return (
      <div className="max-w-md mx-auto mt-12 space-y-6 animate-fade-in">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold">Create your Family</h2>
          <p className="text-muted-foreground">Start by creating a family group to invite members and manage health profiles.</p>
        </div>
        
        <Card className="card-healthcare">
          <CardContent className="p-6">
            <form onSubmit={handleCreateFamily} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Family Name</label>
                <Input 
                  value={newFamilyName}
                  onChange={(e) => setNewFamilyName(e.target.value)}
                  placeholder="e.g. The Sharma Family"
                  disabled={isCreating}
                />
              </div>
              <Button type="submit" className="w-full" disabled={isCreating || !newFamilyName.trim()}>
                {isCreating ? 'Creating...' : 'Create Family'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      {/* Family header */}
      <Card className="card-healthcare overflow-hidden">
        <div className="h-24" style={{ background: 'var(--gradient-primary)' }} />
        <CardContent className="p-5 -mt-10">
          <div className="flex items-end gap-4">
            <div className="w-20 h-20 rounded-2xl bg-card border-4 border-card flex items-center justify-center shadow-lg">
              <Heart className="w-8 h-8 text-primary" />
            </div>
            <div className="pb-1">
              <h2 className="text-xl font-bold text-foreground">{family?.name}</h2>
              <p className="text-sm text-muted-foreground">{family?.description}</p>
            </div>
          </div>

          {/* Invite code */}
          <div className="mt-5 p-4 rounded-xl bg-muted/50 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Invite Code</p>
              <p className="text-lg font-mono font-bold text-foreground tracking-widest mt-0.5">{family?.inviteCode}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={handleCopyCode}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#22C55E]" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Members */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-foreground">
            Members ({members.filter(m => m.status !== 'pending' && m.status !== 'rejected').length})
          </h3>
          <Button size="sm" className="gap-1.5" onClick={handleGenerateInvite} disabled={isInviting}>
            <UserPlus className="w-4 h-4" /> 
            {isInviting ? 'Generating...' : 'Invite'}
          </Button>
        </div>

        {/* Pending Requests */}
        {members.filter(m => m.status === 'pending').length > 0 && (
          <div className="mb-6">
            <h4 className="text-sm font-semibold text-amber-600 mb-3 flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Pending Join Requests
            </h4>
            <div className="space-y-3">
              {members.filter(m => m.status === 'pending').map(member => {
                const fullName = (member.user as any).first_name ? `${(member.user as any).first_name} ${(member.user as any).last_name}` : 'Unknown User';
                const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase();
                return (
                  <Card key={member.id} className="border border-amber-200 bg-amber-50/30">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <Avatar className="w-10 h-10">
                          <AvatarFallback className="bg-amber-100 text-amber-700">{initials}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-semibold text-foreground">{fullName}</h4>
                          <p className="text-xs text-muted-foreground">{member.user.email}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={async () => {
                              const supabase = createClient();
                              await supabase.from('family_members').update({ status: 'rejected' }).eq('id', member.id);
                              useFamilyStore.getState().initialize(); // Refresh
                            }}
                          >
                            Deny
                          </Button>
                          <Button 
                            size="sm"
                            className="bg-amber-600 hover:bg-amber-700"
                            onClick={async () => {
                              const supabase = createClient();
                              await supabase.from('family_members').update({ status: 'active' }).eq('id', member.id);
                              useFamilyStore.getState().initialize(); // Refresh
                            }}
                          >
                            Approve
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-3">
          {members.filter(m => m.status !== 'pending' && m.status !== 'rejected').map((member) => {
            const RoleIcon = roleIcons[member.role] || Users;
            const color = roleColors[member.role] || '#64748B';
            const roleInfo = FAMILY_ROLES.find(r => r.value === member.role);
            const fullName = (member.user as any).first_name ? `${(member.user as any).first_name} ${(member.user as any).last_name}` : 'Unknown User';
            const initials = fullName.split(' ').map(n => n[0]).join('').toUpperCase();
            
            // Check if current user is admin/owner to allow promoting others
            const currentUserRole = members.find(m => m.user.id === user?.id)?.role;
            const canManageRoles = currentUserRole === 'admin' || currentUserRole === 'owner';
            const canPromote = canManageRoles && member.role === 'patient' && member.user.id !== user?.id;

            return (
              <Card key={member.id} className="card-healthcare">
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <Avatar className="w-12 h-12">
                      <AvatarFallback className="text-sm font-semibold text-white" style={{ backgroundColor: color }}>
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-foreground">{fullName} {member.user.id === user?.id && "(You)"}</h4>
                      <p className="text-xs text-muted-foreground">{member.user.email}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge
                        className="text-[10px] gap-1 border-0"
                        style={{ backgroundColor: `${color}15`, color }}
                      >
                        <RoleIcon className="w-3 h-3" />
                        {roleInfo?.label}
                      </Badge>
                      {canPromote && (
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="h-6 text-xs px-2 text-primary"
                          onClick={() => {
                            // In a real app, this would open a password re-entry modal
                            const confirmed = window.confirm(`Are you sure you want to promote ${fullName} to Caregiver? They will have wide access to health records.`);
                            if (confirmed) {
                              const supabase = createClient();
                              supabase.from('family_members').update({ role: 'caregiver' }).eq('id', member.id).then(() => {
                                useFamilyStore.getState().initialize();
                              });
                            }
                          }}
                        >
                          Promote to Caregiver
                        </Button>
                      )}
                    </div>
                  </div>
                  {roleInfo?.description && (
                    <p className="text-xs text-muted-foreground mt-2 ml-16">{roleInfo.description}</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Roles legend */}
      <Card className="card-healthcare">
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Role Permissions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {FAMILY_ROLES.map((role) => {
              const Icon = roleIcons[role.value] || Users;
              const color = roleColors[role.value] || '#64748B';
              return (
                <div key={role.value} className="flex items-center gap-3">
                  <div className="p-1.5 rounded-lg" style={{ backgroundColor: `${color}15` }}>
                    <Icon className="w-4 h-4" style={{ color }} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{role.label}</p>
                    <p className="text-xs text-muted-foreground">{role.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      {members.find(m => m.user.id === user?.id)?.role !== 'owner' && (
        <Card className="border-red-200 bg-red-50/10">
          <CardHeader>
            <CardTitle className="text-sm font-semibold text-red-600">Danger Zone</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">Leave Family</p>
                <p className="text-xs text-muted-foreground">You will lose access to all shared health records in this family workspace.</p>
              </div>
              <Button 
                variant="destructive" 
                onClick={async () => {
                  const confirmed = window.confirm('Are you absolutely sure you want to leave this family? Type "LEAVE" to confirm:');
                  if (confirmed) {
                    const memberId = members.find(m => m.user.id === user?.id)?.id;
                    if (memberId) {
                      const supabase = createClient();
                      await supabase.from('family_members').delete().eq('id', memberId);
                      window.location.href = '/onboarding'; // Force reload
                    }
                  }
                }}
              >
                Leave Family
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
