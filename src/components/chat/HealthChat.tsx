'use client';

import React, { useEffect, useRef } from 'react';
import { useChat } from 'ai/react';
import { Bot, Send, User, Loader2, Sparkles, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ReactMarkdown from 'react-markdown';
import { useProfileStore, useAuthStore } from '@/lib/store';
import { cn } from '@/lib/utils';

export function HealthChat() {
  const { profiles } = useProfileStore();
  const { user } = useAuthStore();
  
  // Create a context string summarizing the family profiles and medical details
  const profileContext = React.useMemo(() => {
    if (!profiles || profiles.length === 0) return 'No family profiles found.';
    
    return profiles.map(p => {
      const basic = `Name: ${p.first_name} ${p.last_name}, Age: ${p.age}, Gender: ${p.gender}`;
      const health = `Blood Type: ${p.blood_type || 'Unknown'}, Allergies: ${p.allergies?.join(', ') || 'None reported'}, Chronic Conditions: ${p.chronic_conditions?.join(', ') || 'None reported'}`;
      return `[Profile]\n${basic}\n${health}\n`;
    }).join('\n');
  }, [profiles]);

  // Mock vault context (in a real app, we'd use pgvector to fetch relevant docs)
  const vaultContext = `
[Document: Recent Blood Test - ${new Date().getFullYear()}]
Patient: ${profiles[0]?.first_name || user?.name || 'User'}
Results: 
- Total Cholesterol: 185 mg/dL (Normal)
- LDL: 110 mg/dL (Borderline High)
- HDL: 55 mg/dL (Normal)
- Fasting Glucose: 92 mg/dL (Normal)
- Vitamin D: 28 ng/mL (Slightly Low)

[Medication History]
Patient: ${profiles[0]?.first_name || user?.name || 'User'}
- Atorvastatin 20mg: Taken daily at night.
- Vitamin D3 2000 IU: Taken daily in the morning.
`;

  const { messages, input, handleInputChange, handleSubmit, isLoading, error } = useChat({
    api: '/api/intelligence/chat',
    body: {
      data: {
        profileContext,
        vaultContext
      }
    },
    initialMessages: [
      {
        id: 'initial-greeting',
        role: 'assistant',
        content: 'Hello! I am your AI Health Assistant. I have access to your Health Vault and family profiles. You can ask me questions like: "What was my last cholesterol reading?" or "What allergies does my son have?"'
      }
    ]
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <Card className="flex flex-col h-[600px] max-h-[80vh] border-primary/20 bg-background/95 backdrop-blur-md shadow-xl overflow-hidden rounded-2xl relative">
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-primary/40 via-primary to-primary/40"></div>
      <CardHeader className="border-b pb-4 bg-muted/30">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-primary/10 rounded-xl">
            <Sparkles className="w-5 h-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-lg">Health Intelligence</CardTitle>
            <CardDescription>Powered by Gemini AI. Always verify with a doctor.</CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 p-0 overflow-hidden relative">
        <ScrollArea className="h-full p-4" ref={scrollRef}>
          <div className="space-y-6 pb-4">
            {messages.map((message) => (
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
                    <AvatarFallback className="bg-emerald-500/10 text-emerald-600">
                      <Bot className="w-4 h-4" />
                    </AvatarFallback>
                  )}
                </Avatar>
                <div
                  className={cn(
                    "rounded-2xl p-4 shadow-sm",
                    message.role === 'user'
                      ? "bg-primary text-primary-foreground rounded-tr-sm"
                      : "bg-muted/50 border rounded-tl-sm text-foreground prose-sm prose-p:leading-relaxed prose-pre:bg-muted prose-pre:p-2 prose-pre:rounded-lg"
                  )}
                >
                  {message.role === 'user' ? (
                    message.content
                  ) : (
                    <ReactMarkdown 
                      className="break-words"
                      components={{
                        p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                        ul: ({node, ...props}) => <ul className="list-disc pl-4 mb-2 last:mb-0" {...props} />,
                        li: ({node, ...props}) => <li className="mb-1" {...props} />,
                        strong: ({node, ...props}) => <strong className="font-semibold text-primary/90" {...props} />,
                      }}
                    >
                      {message.content}
                    </ReactMarkdown>
                  )}
                </div>
              </div>
            ))}
            
            {isLoading && messages[messages.length - 1]?.role === 'user' && (
              <div className="flex gap-3 mr-auto max-w-[85%]">
                <Avatar className="w-8 h-8 shrink-0 shadow-sm">
                  <AvatarFallback className="bg-emerald-500/10 text-emerald-600">
                    <Bot className="w-4 h-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="rounded-2xl p-4 bg-muted/50 border rounded-tl-sm flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary/40 animate-pulse"></div>
                  <div className="w-2 h-2 rounded-full bg-primary/40 animate-pulse delay-150"></div>
                  <div className="w-2 h-2 rounded-full bg-primary/40 animate-pulse delay-300"></div>
                </div>
              </div>
            )}
            
            {error && (
              <div className="flex gap-2 items-center text-destructive text-sm bg-destructive/10 p-3 rounded-lg mr-auto">
                <AlertTriangle className="w-4 h-4" />
                <p>Failed to connect to AI server. Please check your internet connection.</p>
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
            placeholder="Ask about your health records..."
            className="flex-1 bg-background"
            disabled={isLoading}
          />
          <Button 
            type="submit" 
            size="icon" 
            disabled={isLoading || !input.trim()}
            className="shrink-0 transition-transform active:scale-95"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </Button>
        </form>
      </CardFooter>
    </Card>
  );
}
