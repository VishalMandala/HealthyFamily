'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { Activity, Send, Loader2, AlertTriangle, User, Stethoscope, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import ReactMarkdown from 'react-markdown';
import { useProfileStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import Link from 'next/link';

export function SymptomChecker() {
  const { profiles } = useProfileStore();
  const [triageCategory, setTriageCategory] = useState<string | null>(null);
  
  const profileContext = React.useMemo(() => {
    if (!profiles || profiles.length === 0) return 'No family profiles found.';
    return profiles.map(p => `Name: ${p.firstName}, DOB: ${p.dateOfBirth}, Gender: ${p.gender}, Allergies: ${p.allergies?.map(a => a.name).join(', ')}, Chronic Conditions: ${p.conditions?.map(c => c.name).join(', ')}`).join('\n');
  }, [profiles]);

  const { messages, input, handleInputChange, handleSubmit, isLoading, error } = (useChat as any)({
    api: '/api/intelligence/symptoms',
    body: {
      data: {
        profileContext
      }
    },
    initialMessages: [
      {
        id: 'initial-greeting',
        role: 'assistant',
        content: 'Hello. I am the AI Symptom Checker. Please describe your symptoms in detail (e.g., when they started, severity, any associated pain). **If this is a life-threatening emergency, call 911 or go to the nearest hospital immediately.**'
      }
    ]
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Parse for triage tags in the latest assistant message
  useEffect(() => {
    const latestAsstMsg = [...messages].reverse().find(m => m.role === 'assistant');
    if (latestAsstMsg && !isLoading) {
      if (latestAsstMsg.content.includes('[TRIAGE: EMERGENCY]')) setTriageCategory('EMERGENCY');
      else if (latestAsstMsg.content.includes('[TRIAGE: SPECIALIST]')) setTriageCategory('SPECIALIST');
      else if (latestAsstMsg.content.includes('[TRIAGE: GENERAL PHYSICIAN]')) setTriageCategory('GENERAL PHYSICIAN');
      else if (latestAsstMsg.content.includes('[TRIAGE: HOME CARE]')) setTriageCategory('HOME CARE');
    }
  }, [messages, isLoading]);

  return (
    <Card className="flex flex-col h-[700px] max-h-[85vh] border-primary/20 bg-background/95 backdrop-blur-md shadow-xl overflow-hidden rounded-2xl relative">
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500"></div>
      <CardHeader className="border-b pb-4 bg-muted/30">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-100 dark:bg-red-900/20 rounded-xl">
            <Activity className="w-5 h-5 text-red-600 dark:text-red-400" />
          </div>
          <div>
            <CardTitle className="text-lg">AI Symptom Triage</CardTitle>
            <CardDescription>Get a preliminary recommendation on your next steps.</CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 p-0 overflow-hidden relative">
        <ScrollArea className="h-full p-4" ref={scrollRef}>
          <div className="space-y-6 pb-4">
            {messages.map((message: any) => {
              // Hide the triage tag from the user
              const displayContent = message.content?.replace(/\[TRIAGE:.*?\]/g, '').trim() || '';

              return (
                <div
                  key={message.id}
                  className={cn(
                    "flex gap-3 max-w-[85%]",
                    message.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
                  )}
                >
                  <Avatar className="w-8 h-8 shrink-0 shadow-sm border border-primary/10">
                    {message.role === 'user' ? (
                      <AvatarFallback className="bg-primary text-primary-foreground text-xs">ME</AvatarFallback>
                    ) : (
                      <AvatarFallback className="bg-red-100 text-red-600">
                        <Stethoscope className="w-4 h-4" />
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <div
                    className={cn(
                      "rounded-2xl p-4 shadow-sm",
                      message.role === 'user'
                        ? "bg-primary text-primary-foreground rounded-tr-sm"
                        : "bg-muted/50 border rounded-tl-sm text-foreground prose-sm prose-p:leading-relaxed"
                    )}
                  >
                    {message.role === 'user' ? (
                      message.content
                    ) : (
                      <div className="break-words">
                        <ReactMarkdown>
                          {displayContent}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            
            {isLoading && messages[messages.length - 1]?.role === 'user' && (
              <div className="flex gap-3 mr-auto max-w-[85%]">
                <Avatar className="w-8 h-8 shrink-0 shadow-sm">
                  <AvatarFallback className="bg-red-100 text-red-600">
                    <Stethoscope className="w-4 h-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="rounded-2xl p-4 bg-muted/50 border rounded-tl-sm flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-400 animate-pulse"></div>
                  <div className="w-2 h-2 rounded-full bg-red-400 animate-pulse delay-150"></div>
                  <div className="w-2 h-2 rounded-full bg-red-400 animate-pulse delay-300"></div>
                </div>
              </div>
            )}
            
            {error && (
              <div className="flex gap-2 items-center text-destructive text-sm bg-destructive/10 p-3 rounded-lg mr-auto">
                <AlertTriangle className="w-4 h-4" />
                <p>Failed to connect to AI server. Please try again.</p>
              </div>
            )}
            
            {/* Action Buttons based on Triage */}
            {triageCategory && !isLoading && (
              <div className="flex flex-col items-center mt-6 p-4 rounded-xl border bg-muted/30 max-w-sm mx-auto animate-in fade-in slide-in-from-bottom-4">
                <h4 className="font-semibold mb-2">Recommendation: {triageCategory}</h4>
                {triageCategory === 'EMERGENCY' && (
                  <a href="tel:911" className={`${buttonVariants({ variant: 'destructive' })} w-full gap-2`}>
                    Call Emergency Services <AlertTriangle className="w-4 h-4" />
                  </a>
                )}
                {(triageCategory === 'GENERAL PHYSICIAN' || triageCategory === 'SPECIALIST') && (
                  <Link href="/dashboard/find-doctors" className={`${buttonVariants()} w-full gap-2`}>
                    Book Appointment <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                {triageCategory === 'HOME CARE' && (
                  <Link href="/dashboard/pharmacy" className={`${buttonVariants({ variant: 'outline' })} w-full gap-2`}>
                    Order Over-the-Counter Meds <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>
      
      <CardFooter className="p-4 pt-3 bg-muted/20 border-t">
        <form onSubmit={handleSubmit} className="flex w-full items-end gap-2">
          <Input
            value={input}
            onChange={handleInputChange}
            placeholder="Describe your symptoms (e.g., headache, fever)..."
            className="flex-1 bg-background"
            disabled={isLoading}
          />
          <Button 
            type="submit" 
            size="icon" 
            disabled={isLoading || !input?.trim()}
            className="shrink-0"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </form>
      </CardFooter>
    </Card>
  );
}
