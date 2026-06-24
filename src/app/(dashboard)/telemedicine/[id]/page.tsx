'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mic, MicOff, Video as VideoIcon, VideoOff, PhoneOff, 
  MessageSquare, MoreVertical, Maximize, Minimize, Settings, Shield, Plus, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function VideoConsultationRoom({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [connecting, setConnecting] = useState(true);

  // In a real app, we would fetch the appointment data using `params.id`
  // For the UI demonstration, we'll mock the doctor info after connecting.

  useEffect(() => {
    setMounted(true);
    
    // Simulate connection delay
    const timer = setTimeout(() => {
      setConnecting(false);
      toast.success('Connected securely');
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (connecting) return;
    const interval = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [connecting]);

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleEndCall = () => {
    toast('Consultation ended');
    router.push('/telemedicine');
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black text-white flex flex-col md:flex-row overflow-hidden animate-in fade-in duration-500">
      
      {/* Main Video Area */}
      <div className="flex-1 relative bg-neutral-900 flex flex-col items-center justify-center overflow-hidden">
        
        {connecting ? (
          <div className="flex flex-col items-center justify-center space-y-6">
            <div className="relative">
              <div className="w-24 h-24 rounded-full border-2 border-primary/30 flex items-center justify-center">
                <div className="w-20 h-20 rounded-full border-t-2 border-primary animate-spin" />
              </div>
              <Shield className="w-8 h-8 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-medium">Establishing Secure Connection...</h2>
              <p className="text-sm text-neutral-400 mt-2">End-to-End Encrypted</p>
            </div>
          </div>
        ) : (
          <>
            {/* Mock Doctor Video Feed (Using a gradient/placeholder for premium feel) */}
            <div className="absolute inset-0 bg-gradient-to-br from-neutral-800 to-neutral-950 flex flex-col items-center justify-center">
              <Avatar className="w-32 h-32 ring-4 ring-neutral-800 shadow-2xl mb-6">
                <AvatarFallback className="bg-primary text-4xl text-primary-foreground font-bold">DR</AvatarFallback>
              </Avatar>
              <h2 className="text-2xl font-medium drop-shadow-md">Dr. James Chen</h2>
              <p className="text-neutral-400 mt-1">Cardiology</p>
            </div>

            {/* Self View PIP */}
            <motion.div 
              drag
              dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
              dragElastic={0.1}
              initial={{ opacity: 0, scale: 0.8, x: 20, y: 20 }}
              animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
              className="absolute bottom-24 right-4 md:bottom-8 md:right-8 w-32 h-48 md:w-48 md:h-72 bg-neutral-800 rounded-2xl overflow-hidden shadow-2xl ring-2 ring-white/10 cursor-move z-10"
            >
              {isVideoOff ? (
                <div className="w-full h-full flex items-center justify-center bg-neutral-900">
                  <Avatar className="w-16 h-16">
                    <AvatarFallback className="bg-neutral-800 text-neutral-400">ME</AvatarFallback>
                  </Avatar>
                </div>
              ) : (
                <div className="w-full h-full bg-gradient-to-tr from-sky-900/20 to-indigo-900/20 flex flex-col items-center justify-center relative">
                  <div className="absolute top-2 right-2 flex gap-1">
                    {isMuted && <MicOff className="w-4 h-4 text-red-500 drop-shadow-md" />}
                  </div>
                  <span className="text-neutral-500 font-medium">Camera Active</span>
                </div>
              )}
            </motion.div>

            {/* Top Bar overlays */}
            <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start bg-gradient-to-b from-black/60 to-transparent z-10 pointer-events-none">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="bg-red-500/20 text-red-400 border-red-500/50 backdrop-blur-md px-3 py-1 gap-1.5 pointer-events-auto">
                  <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  REC
                </Badge>
                <Badge variant="secondary" className="bg-black/40 text-white backdrop-blur-md border-white/10 px-3 py-1 pointer-events-auto font-mono">
                  {formatDuration(callDuration)}
                </Badge>
              </div>
              <div className="flex gap-2 pointer-events-auto">
                <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 rounded-full bg-black/40 backdrop-blur-md" onClick={toggleFullscreen}>
                  {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                </Button>
              </div>
            </div>
          </>
        )}

        {/* Bottom Control Bar */}
        <div className="absolute bottom-0 left-0 right-0 p-6 flex justify-center items-center gap-4 bg-gradient-to-t from-black/80 to-transparent z-20">
          <Button 
            variant="outline" 
            size="icon" 
            className={`w-14 h-14 rounded-full border-0 shadow-lg backdrop-blur-md transition-all ${isMuted ? 'bg-white/90 text-black hover:bg-white' : 'bg-neutral-800/80 text-white hover:bg-neutral-700/80'}`}
            onClick={() => setIsMuted(!isMuted)}
          >
            {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </Button>

          <Button 
            variant="outline" 
            size="icon" 
            className={`w-14 h-14 rounded-full border-0 shadow-lg backdrop-blur-md transition-all ${isVideoOff ? 'bg-white/90 text-black hover:bg-white' : 'bg-neutral-800/80 text-white hover:bg-neutral-700/80'}`}
            onClick={() => setIsVideoOff(!isVideoOff)}
          >
            {isVideoOff ? <VideoOff className="w-6 h-6" /> : <VideoIcon className="w-6 h-6" />}
          </Button>

          <Button 
            variant="destructive" 
            size="icon" 
            className="w-16 h-16 rounded-full shadow-lg shadow-red-500/20 hover:scale-105 transition-transform mx-2"
            onClick={handleEndCall}
          >
            <PhoneOff className="w-7 h-7" />
          </Button>

          <Button 
            variant="outline" 
            size="icon" 
            className={`w-14 h-14 rounded-full border-0 shadow-lg backdrop-blur-md transition-all hidden sm:flex ${showChat ? 'bg-primary text-white hover:bg-primary/90' : 'bg-neutral-800/80 text-white hover:bg-neutral-700/80'}`}
            onClick={() => setShowChat(!showChat)}
          >
            <MessageSquare className="w-6 h-6" />
          </Button>

          <Button 
            variant="outline" 
            size="icon" 
            className="w-14 h-14 rounded-full border-0 shadow-lg backdrop-blur-md bg-neutral-800/80 text-white hover:bg-neutral-700/80 hidden sm:flex"
          >
            <Settings className="w-6 h-6" />
          </Button>
        </div>
      </div>

      {/* Side Chat Panel */}
      <AnimatePresence>
        {showChat && (
          <motion.div 
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 350, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="bg-neutral-900 border-l border-white/10 flex flex-col h-full hidden md:flex"
          >
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="font-medium">In-call Messages</h3>
              <Button variant="ghost" size="icon" onClick={() => setShowChat(false)} className="text-neutral-400 hover:text-white rounded-full">
                <X className="w-5 h-5" />
              </Button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="text-center text-xs text-neutral-500 font-medium my-4">
                Messages are end-to-end encrypted
              </div>
              {/* Mock Chat Messages */}
              <div className="flex flex-col gap-1 items-start">
                <div className="bg-neutral-800 rounded-2xl rounded-tl-sm px-4 py-2 text-sm max-w-[85%]">
                  Hello! How have you been feeling since starting the new medication?
                </div>
                <span className="text-[10px] text-neutral-500 px-1">Dr. Chen • 12:04 PM</span>
              </div>
            </div>

            <div className="p-4 border-t border-white/10">
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Send a message..." 
                  className="w-full bg-neutral-800 border-none rounded-full py-3 px-4 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-white placeholder:text-neutral-500"
                />
                <Button size="icon" className="absolute right-1 top-1 bottom-1 w-8 h-8 rounded-full">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
