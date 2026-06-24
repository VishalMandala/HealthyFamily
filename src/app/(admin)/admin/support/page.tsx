'use client';

import React, { useEffect, useState } from 'react';
import { getAllTickets, updateTicketStatus, deleteTicket } from '@/app/actions/admin-support';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LifeBuoy, Loader2, Clock, Trash2, CheckCircle2, MessageSquare, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await getAllTickets();
      setTickets(data || []);
    } catch (error) {
      toast.error('Failed to load support tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (id: string, status: any) => {
    setProcessingId(id);
    try {
      await updateTicketStatus(id, status);
      toast.success(`Ticket marked as ${status}`);
      setTickets(prev => prev.map(t => t.id === id ? { ...t, status } : t));
    } catch (error) {
      toast.error('Failed to update ticket');
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this ticket permanently?')) return;
    
    setProcessingId(id);
    try {
      await deleteTicket(id);
      toast.success('Ticket deleted');
      setTickets(prev => prev.filter(t => t.id !== id));
    } catch (error) {
      toast.error('Failed to delete ticket');
    } finally {
      setProcessingId(null);
    }
  };

  const filteredTickets = tickets.filter(t => {
    if (filter === 'open') return t.status === 'open' || t.status === 'in-progress';
    if (filter === 'resolved') return t.status === 'resolved' || t.status === 'closed';
    return true;
  });

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'urgent': return <Badge variant="destructive" className="flex items-center gap-1"><AlertCircle className="w-3 h-3"/> Urgent</Badge>;
      case 'high': return <Badge className="bg-orange-500 hover:bg-orange-600 text-white">High</Badge>;
      case 'medium': return <Badge className="bg-blue-500 hover:bg-blue-600 text-white">Medium</Badge>;
      case 'low': return <Badge variant="secondary">Low</Badge>;
      default: return <Badge variant="outline">{priority}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open': return <Badge variant="outline" className="border-amber-200 text-amber-700 bg-amber-50">Open</Badge>;
      case 'in-progress': return <Badge variant="outline" className="border-blue-200 text-blue-700 bg-blue-50">In Progress</Badge>;
      case 'resolved': return <Badge variant="outline" className="border-green-200 text-green-700 bg-green-50">Resolved</Badge>;
      case 'closed': return <Badge variant="secondary">Closed</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Support Helpdesk</h1>
        <p className="text-muted-foreground mt-1">Manage user issues, feature requests, and helpdesk tickets.</p>
      </div>

      <div className="flex border-b border-border/50">
        <button 
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${filter === 'all' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setFilter('all')}
        >
          All Tickets
        </button>
        <button 
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${filter === 'open' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setFilter('open')}
        >
          Needs Action
        </button>
        <button 
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${filter === 'resolved' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setFilter('resolved')}
        >
          Resolved
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : filteredTickets.length > 0 ? (
        <div className="grid gap-4">
          {filteredTickets.map((ticket) => (
            <Card key={ticket.id} className={`overflow-hidden transition-all ${ticket.status === 'open' ? 'border-l-4 border-l-amber-500' : ''}`}>
              <CardContent className="p-0">
                <div className="flex flex-col md:flex-row">
                  <div className="p-5 flex-1 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold text-lg">{ticket.subject}</h3>
                          {getPriorityBadge(ticket.priority)}
                          {getStatusBadge(ticket.status)}
                        </div>
                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                          <span className="font-medium text-foreground">{ticket.families?.name || 'Unknown Family'}</span>
                          <span>•</span>
                          <Clock className="w-3 h-3" />
                          <span>{new Date(ticket.created_at).toLocaleString()}</span>
                        </p>
                      </div>
                    </div>
                    
                    <div className="bg-muted/30 p-4 rounded-md text-sm whitespace-pre-wrap">
                      {ticket.description}
                    </div>
                  </div>
                  
                  <div className="bg-muted/10 p-5 md:w-56 flex flex-row md:flex-col justify-end md:justify-center gap-2 border-t md:border-t-0 md:border-l border-border/50">
                    <DropdownMenu>
                      <DropdownMenuTrigger
                          className="w-full justify-start bg-background inline-flex items-center rounded-md border border-input bg-transparent px-4 py-2 text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground disabled:opacity-50 disabled:pointer-events-none"
                          disabled={processingId === ticket.id}
                        >
                          {processingId === ticket.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                          Update Status
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuLabel>Set Status</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => handleStatusUpdate(ticket.id, 'open')}>
                          Open
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleStatusUpdate(ticket.id, 'in-progress')}>
                          In Progress
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleStatusUpdate(ticket.id, 'resolved')}>
                          Resolved
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <Button 
                      variant="ghost" 
                      className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                      onClick={() => handleDelete(ticket.id)}
                      disabled={processingId === ticket.id}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete Ticket
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <LifeBuoy className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-foreground">No Tickets Found</h3>
            <p className="text-muted-foreground mt-2">
              There are no support tickets matching this filter.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
