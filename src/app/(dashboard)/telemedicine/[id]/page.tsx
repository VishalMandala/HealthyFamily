'use client';

import React, { useState, useEffect, useRef, use } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mic, MicOff, Video as VideoIcon, VideoOff, PhoneOff, 
  MessageSquare, Maximize, Minimize, Shield, Plus, X, Share
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useWebRTC } from '@/hooks/useWebRTC';
import { useAuthStore } from '@/lib/store';
import { Card, CardContent } from '@/components/ui/card';

// Component to attach MediaStream to a video element
const VideoPlayer = ({ stream, isLocal = false }: { stream: MediaStream | null, isLocal?: boolean }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  if (!stream) return null;

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={isLocal}
      className={`w-full h-full object-cover ${isLocal ? 'scale-x-[-1]' : ''}`}
    />
  );
};

export default function VideoConsultationRoom({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  const { id } = use(params);

  const { user } = useAuthStore();
  const userId = user?.id || 'anonymous-' + Math.random().toString(36).substring(7);
  
  // Use our custom WebRTC hook!
  const { 
    localStream, 
    remoteStream, 
    isMuted, 
    isVideoOff, 
    toggleMute, 
    toggleVideo, 
    endCall, 
    connectionState,
    sharedData,
    sendSharedData
  } = useWebRTC(id, userId);

  const isConnected = connectionState === 'connected';

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isConnected) return;
    const interval = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isConnected]);

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleEndCall = () => {
    endCall();
    toast('Consultation ended');
    router.push('/dashboard');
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
  
  const handleShareVault = () => {
    // In a real app, this would fetch from the AI RAG / health metrics
    const sampleHealthData = {
      bloodPressure: '120/80',
      heartRate: '72 bpm',
      allergies: ['Penicillin', 'Peanuts'],
      recentPrescriptions: ['Amoxicillin 500mg']
    };
    sendSharedData(sampleHealthData);
    toast.success('Health Vault securely shared with Doctor');
  };

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black text-white flex flex-col md:flex-row overflow-hidden animate-in fade-in duration-500">
      
      {/* Main Video Area */}
      <div className="flex-1 relative bg-neutral-900 flex flex-col items-center justify-center overflow-hidden">
        
        {!isConnected ? (
          <div className="flex flex-col items-center justify-center space-y-6">
            <div className="relative">
              <div className="w-24 h-24 rounded-full border-2 border-primary/30 flex items-center justify-center">
                <div className="w-20 h-20 rounded-full border-t-2 border-primary animate-spin" />
              </div>
              <Shield className="w-8 h-8 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
            </div>
            <div className="text-center">
              <h2 className="text-xl font-medium">
                {connectionState === 'new' ? 'Requesting Media Access...' : 'Waiting for Doctor to join...'}
              </h2>
              <p className="text-sm text-neutral-400 mt-2">End-to-End Encrypted Peer-to-Peer Connection</p>
            </div>
          </div>
        ) : (
          <>
            {/* Remote Video Feed (Doctor) */}
            <div className="absolute inset-0 bg-neutral-950 flex flex-col items-center justify-center">
              {remoteStream ? (
                <VideoPlayer stream={remoteStream} />
              ) : (
                <div className="flex flex-col items-center">
                  <Avatar className="w-32 h-32 ring-4 ring-neutral-800 shadow-2xl mb-6">
                    <AvatarFallback className="bg-primary text-4xl text-primary-foreground font-bold">DR</AvatarFallback>
                  </Avatar>
                  <h2 className="text-2xl font-medium drop-shadow-md">Doctor</h2>
                  <p className="text-neutral-400 mt-1">Video is disabled</p>
                </div>
              )}
            </div>

            {/* Self View PIP */}
            <motion.div 
              drag
              dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
              dragElastic={0.1}
              initial={{ opacity: 0, scale: 0.8, x: 20, y: 20 }}
              animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
              className="absolute bottom-28 right-4 md:bottom-8 md:right-8 w-32 h-48 md:w-48 md:h-72 bg-neutral-800 rounded-2xl overflow-hidden shadow-2xl ring-2 ring-white/10 cursor-move z-10"
            >
              {isVideoOff || !localStream ? (
                <div className="w-full h-full flex items-center justify-center bg-neutral-900">
                  <Avatar className="w-16 h-16">
                    <AvatarFallback className="bg-neutral-800 text-neutral-400">ME</AvatarFallback>
                  </Avatar>
                </div>
              ) : (
                <div className="w-full h-full relative">
                  <VideoPlayer stream={localStream} isLocal />
                  {isMuted && (
                    <div className="absolute top-2 right-2 bg-black/50 p-1 rounded-md backdrop-blur-md">
                      <MicOff className="w-4 h-4 text-red-500 drop-shadow-md" />
                    </div>
                  )}
                </div>
              )}
            </motion.div>

            {/* Top Bar overlays */}
            <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start bg-gradient-to-b from-black/60 to-transparent z-10 pointer-events-none">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="bg-green-500/20 text-green-400 border-green-500/50 backdrop-blur-md px-3 py-1 gap-1.5 pointer-events-auto">
                  <Shield className="w-3 h-3" />
                  E2EE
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
            onClick={toggleMute}
          >
            {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </Button>

          <Button 
            variant="outline" 
            size="icon" 
            className={`w-14 h-14 rounded-full border-0 shadow-lg backdrop-blur-md transition-all ${isVideoOff ? 'bg-white/90 text-black hover:bg-white' : 'bg-neutral-800/80 text-white hover:bg-neutral-700/80'}`}
            onClick={toggleVideo}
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
            className={`w-14 h-14 rounded-full border-0 shadow-lg backdrop-blur-md transition-all hidden sm:flex bg-neutral-800/80 text-white hover:bg-neutral-700/80`}
            onClick={handleShareVault}
            title="Share Health Vault with Doctor"
          >
            <Share className="w-5 h-5" />
          </Button>

          <Button 
            variant="outline" 
            size="icon" 
            className={`w-14 h-14 rounded-full border-0 shadow-lg backdrop-blur-md transition-all hidden sm:flex ${showChat ? 'bg-primary text-white hover:bg-primary/90' : 'bg-neutral-800/80 text-white hover:bg-neutral-700/80'}`}
            onClick={() => setShowChat(!showChat)}
          >
            <MessageSquare className="w-6 h-6" />
          </Button>
        </div>
      </div>

      {/* Side Chat / Shared Data Panel */}
      <AnimatePresence>
        {showChat && (
          <motion.div 
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 350, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="bg-neutral-900 border-l border-white/10 flex flex-col h-full hidden md:flex"
          >
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="font-medium">Information Panel</h3>
              <Button variant="ghost" size="icon" onClick={() => setShowChat(false)} className="text-neutral-400 hover:text-white rounded-full">
                <X className="w-5 h-5" />
              </Button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="text-center text-xs text-neutral-500 font-medium my-4">
                Connection is end-to-end encrypted
              </div>
              
              {/* Health Vault Shared Data Display */}
              {sharedData && (
                <Card className="bg-neutral-800 border-primary/30">
                  <CardContent className="p-4">
                    <h4 className="text-primary font-medium flex items-center gap-2 mb-3">
                      <Shield className="w-4 h-4" /> Shared Medical Profile
                    </h4>
                    <div className="space-y-2 text-sm text-neutral-300">
                      <p><span className="text-neutral-500">BP:</span> {sharedData.bloodPressure}</p>
                      <p><span className="text-neutral-500">Heart Rate:</span> {sharedData.heartRate}</p>
                      <div>
                        <span className="text-neutral-500 block mb-1">Allergies:</span>
                        <div className="flex flex-wrap gap-1">
                          {sharedData.allergies?.map((a: string) => (
                            <Badge key={a} variant="destructive" className="text-xs">{a}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Mock Chat Messages */}
              <div className="flex flex-col gap-1 items-start mt-6">
                <div className="bg-neutral-800 rounded-2xl rounded-tl-sm px-4 py-2 text-sm max-w-[85%]">
                  Hello! I'm ready when you are.
                </div>
                <span className="text-[10px] text-neutral-500 px-1">Dr. Chen • 12:04 PM</span>
              </div>
            </div>

            <div className="p-4 border-t border-white/10">
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Chat via WebRTC data channel..." 
                  disabled
                  className="w-full bg-neutral-800/50 border-none rounded-full py-3 px-4 pr-12 text-sm focus:outline-none cursor-not-allowed text-neutral-500 placeholder:text-neutral-600"
                />
                <Button size="icon" disabled className="absolute right-1 top-1 bottom-1 w-8 h-8 rounded-full bg-neutral-700 text-neutral-500 cursor-not-allowed">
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
