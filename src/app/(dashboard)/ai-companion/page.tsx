'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import {
  Send, Sparkles, AlertCircle, User, FileText, Pill,
  Lightbulb, HelpCircle, RefreshCw,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAIStore } from '@/lib/store';
import { AI_DISCLAIMER } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const suggestedQuestions = [
  { icon: '🔬', text: 'What does HbA1c mean?' },
  { icon: '💊', text: 'What is Metformin used for?' },
  { icon: '🩸', text: 'Explain blood pressure readings' },
  { icon: '🤰', text: 'What tests are needed in the 2nd trimester?' },
  { icon: '📊', text: 'What is a normal cholesterol level?' },
  { icon: '💉', text: 'What vaccines does my child need?' },
];

const mockAIResponses: Record<string, string> = {
  'default': `I can help you understand medical terms, reports, and prescriptions. Here are some things you can ask me:

• **Explain medical reports** — Upload or describe your test results
• **Understand medicines** — Learn about purpose, dosage, and side effects
• **Medical terminology** — Plain-language explanations of medical terms
• **Prepare for doctor visits** — Get a list of relevant questions to ask

⚠️ *${AI_DISCLAIMER}*`,
  'hba1c': `**HbA1c (Glycated Hemoglobin) Explained:**

HbA1c measures your average blood sugar over the past **2-3 months**. It shows how well diabetes is being managed.

📊 **Ranges:**
| Level | Meaning |
|-------|---------|
| Below 5.7% | Normal |
| 5.7 - 6.4% | Pre-diabetes |
| 6.5%+ | Diabetes |
| **Target** | **Below 7%** (for most diabetics) |

**Why it matters:** Unlike daily glucose tests that show a snapshot, HbA1c shows the bigger picture. A high HbA1c means blood sugar has been elevated over months, increasing risk of complications.

**What to discuss with your doctor:**
1. Whether medication needs adjustment
2. Diet and exercise modifications
3. Frequency of monitoring
4. Any additional tests needed

⚠️ *${AI_DISCLAIMER}*`,
  'metformin': `**Metformin — Key Information:**

**What it is:** Metformin is the most commonly prescribed medication for Type 2 Diabetes.

**How it works:** It reduces the amount of sugar your liver releases and makes your body more sensitive to insulin.

**Typical dosage:** 500mg to 2000mg daily, usually taken with meals.

**Common side effects:**
- Nausea or stomach upset (usually improves after a few weeks)
- Diarrhea
- Metallic taste in mouth
- Vitamin B12 deficiency (with long-term use)

**Important notes:**
- Take with food to reduce stomach upset
- Do not crush extended-release tablets
- Stop before certain medical procedures (contrast dye)
- Inform your doctor if you have kidney problems

⚠️ *${AI_DISCLAIMER}*`,
};

function getAIResponse(question: string): string {
  const q = question.toLowerCase();
  if (q.includes('hba1c') || q.includes('glycated') || q.includes('hemoglobin a1c')) return mockAIResponses.hba1c;
  if (q.includes('metformin')) return mockAIResponses.metformin;
  return mockAIResponses.default;
}

export default function AICompanionPage() {
  const { conversations, addConversation, addMessage, currentConversationId, setCurrentConversation } = useAIStore();
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [mounted, setMounted] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setMounted(true); }, []);

  const currentConv = conversations.find(c => c.id === currentConversationId) || conversations[0];

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  useEffect(() => { scrollToBottom(); }, [currentConv?.messages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMessage = input.trim();
    setInput('');

    let convId = currentConv?.id;
    if (!convId) {
      convId = `conv-${Date.now()}`;
      addConversation({
        id: convId,
        title: userMessage.slice(0, 50),
        messages: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setCurrentConversation(convId);
    }

    addMessage(convId, {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString(),
    });

    setIsTyping(true);

    try {
      const messagesToSend = [...(currentConv?.messages || []), { role: 'user', content: userMessage }];
      
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: messagesToSend }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Failed to connect to AI');
      }
      
      addMessage(convId, {
        id: `msg-${Date.now()}-ai`,
        role: 'assistant',
        content: data.text,
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      addMessage(convId, {
        id: `msg-${Date.now()}-ai`,
        role: 'assistant',
        content: `⚠️ **Connection Error:** ${error.message}\n\nPlease check your GEMINI_API_KEY in the \`.env.local\` file.`,
        timestamp: new Date().toISOString(),
      });
    } finally {
      setIsTyping(false);
    }
  };

  if (!mounted) return <div className="animate-pulse"><div className="h-96 bg-muted rounded-xl" /></div>;

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] lg:h-[calc(100vh-6rem)] animate-fade-in">
      {/* Disclaimer banner */}
      <div className="flex items-start gap-2 p-3 rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/20 mb-4 flex-shrink-0">
        <AlertCircle className="w-4 h-4 text-[#F59E0B] mt-0.5 flex-shrink-0" />
        <p className="text-xs text-muted-foreground">
          <strong className="text-foreground">Not medical advice.</strong> This AI helps you understand health information.
          Always consult your doctor for medical decisions.
        </p>
      </div>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2" ref={scrollRef}>
        {(!currentConv || currentConv.messages.length === 0) ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="relative w-20 h-20 mb-4 rounded-full overflow-hidden border-2 border-primary/20 shadow-lg">
              <Image src="/images/ai-avatar.png" alt="AI Assistant" fill className="object-cover" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">Health AI Companion</h3>
            <p className="text-sm text-muted-foreground mt-2 max-w-md">
              Ask me about medical reports, prescriptions, health terms, or get help preparing for doctor visits.
            </p>

            <div className="grid grid-cols-2 gap-2 mt-6 w-full max-w-md">
              {suggestedQuestions.map((q, i) => (
                <button
                  key={i}
                  onClick={() => { setInput(q.text); }}
                  className="flex items-center gap-2 p-3 rounded-xl bg-muted/50 hover:bg-muted text-left transition-colors touch-target"
                >
                  <span className="text-lg">{q.icon}</span>
                  <span className="text-xs text-foreground">{q.text}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {currentConv.messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  'flex gap-3',
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                )}
              >
                {msg.role === 'assistant' && (
                  <div className="relative w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-primary/20">
                    <Image src="/images/ai-avatar.png" alt="AI Assistant" fill className="object-cover" />
                  </div>
                )}
                <div
                  className={cn(
                    'max-w-[80%] rounded-2xl px-4 py-3',
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  )}
                >
                  <div className={cn(
                    'text-sm prose prose-sm max-w-none',
                    msg.role === 'user' ? 'prose-invert' : 'prose-slate dark:prose-invert'
                  )}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                  <p className={cn(
                    'text-[10px] mt-2',
                    msg.role === 'user' ? 'text-primary-foreground/60' : 'text-muted-foreground'
                  )}>
                    {format(new Date(msg.timestamp), 'h:mm a')}
                  </p>
                </div>
                {msg.role === 'user' && (
                  <div className="p-2 rounded-lg bg-primary/10 h-fit flex-shrink-0">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                )}
              </div>
            ))}
            {isTyping && (
              <div className="flex items-center gap-3">
                <div className="relative w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-primary/20">
                  <Image src="/images/ai-avatar.png" alt="AI Assistant" fill className="object-cover" />
                </div>
                <div className="bg-muted rounded-2xl px-4 py-3">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 pt-4 border-t border-border mt-4">
        <div className="flex gap-2">
          <Textarea
            placeholder="Ask about a report, medicine, or medical term..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            className="min-h-[44px] max-h-[120px] resize-none"
            rows={1}
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            size="icon"
            className="h-[44px] w-[44px] flex-shrink-0 rounded-xl"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
