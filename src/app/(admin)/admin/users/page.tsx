'use client';

import React, { useEffect, useState } from 'react';
import { getAllFamilies, getAllUsers, toggleUserAdminStatus } from '@/app/actions/admin';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Users, Search, Loader2, Calendar, ShieldCheck, User, MoreVertical, ShieldAlert, Shield } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

export default function AdminUsersPage() {
  const [families, setFamilies] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [familiesData, usersData] = await Promise.all([
        getAllFamilies(),
        getAllUsers()
      ]);
      setFamilies(familiesData || []);
      setUsers(usersData || []);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAdmin = async (userId: string, currentStatus: boolean) => {
    setProcessingId(userId);
    try {
      await toggleUserAdminStatus(userId, !currentStatus);
      toast.success(`Admin privileges ${!currentStatus ? 'granted' : 'revoked'} successfully`);
      // Optimistic update
      setUsers(users.map(u => u.id === userId ? { ...u, is_admin: !currentStatus } : u));
    } catch (error: any) {
      toast.error(error.message || 'Failed to update admin status');
    } finally {
      setProcessingId(null);
    }
  };

  const filteredFamilies = families.filter(f => 
    f.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredUsers = users.filter(u => 
    `${u.first_name} ${u.last_name} ${u.email}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">User Directory</h1>
        <p className="text-muted-foreground mt-1">Manage platform families and users.</p>
      </div>

      <Tabs defaultValue="users" className="w-full">
        <div className="flex items-center justify-between mb-4">
          <TabsList className="bg-muted/50 border border-border/50">
            <TabsTrigger value="users" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
              <User className="w-4 h-4 mr-2" />
              Users ({users.length})
            </TabsTrigger>
            <TabsTrigger value="families" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
              <Users className="w-4 h-4 mr-2" />
              Families ({families.length})
            </TabsTrigger>
          </TabsList>
        </div>

        <Card>
          <CardHeader className="pb-3 border-b border-border/50">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search by name or email..." 
                className="pl-9 bg-muted/50 border-transparent focus-visible:border-primary"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <>
                <TabsContent value="users" className="m-0 border-none outline-none">
                  {filteredUsers.length > 0 ? (
                    <div className="divide-y divide-border/50">
                      {filteredUsers.map((user) => (
                        <div key={user.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 hover:bg-muted/30 transition-colors gap-4">
                          <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center flex-shrink-0 mt-1">
                              <User className="w-5 h-5 text-blue-500" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-foreground flex items-center gap-2">
                                {user.first_name} {user.last_name}
                                {user.is_admin && (
                                  <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 text-[10px]">
                                    Admin
                                  </Badge>
                                )}
                              </h3>
                              <p className="text-sm text-muted-foreground">{user.email}</p>
                              <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" /> Joined {new Date(user.created_at).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          <DropdownMenu>
                            <DropdownMenuTrigger className="h-8 w-8 inline-flex items-center justify-center rounded-md text-sm font-medium hover:bg-accent hover:text-accent-foreground text-muted-foreground" disabled={processingId === user.id}>
                              {processingId === user.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <MoreVertical className="w-4 h-4" />}
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                onClick={() => handleToggleAdmin(user.id, !!user.is_admin)}
                                className="cursor-pointer gap-2"
                              >
                                {user.is_admin ? (
                                  <><Shield className="w-4 h-4 text-amber-500" /> Revoke Admin Access</>
                                ) : (
                                  <><ShieldAlert className="w-4 h-4 text-emerald-500" /> Grant Admin Access</>
                                )}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-12 text-center text-muted-foreground">
                      <User className="w-12 h-12 mx-auto mb-3 opacity-20" />
                      <p>No users found.</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="families" className="m-0 border-none outline-none">
                  {filteredFamilies.length > 0 ? (
                    <div className="divide-y divide-border/50">
                      {filteredFamilies.map((family) => (
                        <div key={family.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 hover:bg-muted/30 transition-colors gap-4">
                          <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center flex-shrink-0 mt-1">
                              <Users className="w-5 h-5 text-green-500" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-foreground flex items-center gap-2">
                                {family.name}
                                {family.member_count > 0 && (
                                  <Badge variant="secondary" className="text-[10px]">
                                    {family.member_count} Members
                                  </Badge>
                                )}
                              </h3>
                              <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <ShieldCheck className="w-3 h-3 text-green-500" /> Active Account
                                </span>
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" /> Joined {new Date(family.created_at).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-12 text-center text-muted-foreground">
                      <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
                      <p>No families found.</p>
                    </div>
                  )}
                </TabsContent>
              </>
            )}
          </CardContent>
        </Card>
      </Tabs>
    </div>
  );
}
