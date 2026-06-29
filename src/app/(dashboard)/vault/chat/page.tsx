'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useChat } from '@ai-sdk/react';
import { useProfileStore } from '@/lib/store';
import { 
  Bot, 
  Send, 
  User, 
  ArrowLeft,
  Loader2,
  Shield,
  FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { useRouter } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';

export default function VaultChatPage() {
  const router = useRouter();
  const { profiles } = useProfileStore();
  const activeProfile = profiles[0]; // Simplified for now, should use activeProfileId from store

  const { messages, input, handleInputChange, handleSubmit, isLoading, error } = (useChat as any)({
    api: '/api/vault-chat',
    body: {
      profileId: activeProfile?.id
    }
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!activeProfile) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-100px)]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-100px)]">
      {/* Header */}
      <div className="flex items-center gap-4 pb-4 border-b">
        <Button variant="ghost" size="icon" onClick={() => router.push('/vault')}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bot className="w-6 h-6 text-primary" />
            Health Vault AI
          </h1>
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <Shield className="w-3 h-3" />
            Securely querying {activeProfile.firstName}'s encrypted records
          </p>
        </div>
      </div>

      {/* Chat Messages Area */}
      <div className="flex-1 overflow-y-auto py-6 space-y-6 scrollbar-hide">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4 text-muted-foreground">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <FileText className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-medium text-foreground">How can I help you today?</h2>
            <p className="max-w-sm text-sm">
              I can analyze your uploaded medical records, explain lab results, or help you find specific information in your health vault.
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              <BadgeSuggestion text="When was my last tetanus shot?" onClick={() => handleInputChange({ target: { value: "When was my last tetanus shot?" } } as any)} />
              <BadgeSuggestion text="Explain my latest blood test results" onClick={() => handleInputChange({ target: { value: "Explain my latest blood test results" } } as any)} />
              <BadgeSuggestion text="What medications am I currently taking?" onClick={() => handleInputChange({ target: { value: "What medications am I currently taking?" } } as any)} />
            </div>
          </div>
        ) : (
          messages.map((message: any) => (
            <div
              key={message.id}
              className={cn(
                "flex w-full",
                message.role === 'user' ? "justify-end" : "justify-start"
              )}
            >
              <div className={cn(
                "flex gap-3 max-w-[85%]",
                message.role === 'user' ? "flex-row-reverse" : "flex-row"
              )}>
                <div className={cn(
                  "w-8 h-8 shrink-0 rounded-full flex items-center justify-center",
                  message.role === 'user' ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                )}>
                  {message.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                </div>
                
                <Card className={cn(
                  "border-none shadow-sm",
                  message.role === 'user' ? "bg-primary text-primary-foreground" : "bg-card"
                )}>
                  <CardContent className="p-4 prose prose-sm dark:prose-invert max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {message.content}
                    </ReactMarkdown>
                  </CardContent>
                </Card>
              </div>
            </div>
          ))
        )}
        
        {isLoading && (
          <div className="flex w-full justify-start">
            <div className="flex gap-3 max-w-[85%]">
              <div className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center bg-muted text-muted-foreground">
                <Bot className="w-5 h-5" />
              </div>
              <Card className="border-none shadow-sm bg-card">
                <CardContent className="p-4">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-primary/40 rounded-full animate-bounce" />
                    <span className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                    <span className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
        {error && (
          <div className="p-4 rounded-lg bg-destructive/10 text-destructive text-sm text-center">
            Error: {error.message}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="pt-4 border-t mt-auto">
        <form onSubmit={handleSubmit} className="flex gap-2 relative">
          <Input
            value={input}
            onChange={handleInputChange}
            placeholder="Ask a question about your medical records..."
            className="flex-1 rounded-full pl-6 pr-12 py-6 bg-muted/50 border-transparent focus-visible:ring-1 focus-visible:bg-background"
            disabled={isLoading}
          />
          <Button 
            type="submit" 
            size="icon" 
            disabled={isLoading || !input.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full w-10 h-10"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}

function BadgeSuggestion({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="px-4 py-2 text-xs rounded-full bg-muted hover:bg-primary/10 hover:text-primary transition-colors border border-transparent hover:border-primary/20"
    >
      {text}
    </button>
  );
}
