'use client';

import React, { useState, useRef } from 'react';
import { Mic, Square, Loader2, Sparkles, CheckCircle2, Upload } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface AIScribeProps {
  onTranscriptionComplete: (data: { reason: string, diagnosis: string, notes: string, prescriptions: any[], tests: any[] }) => void;
}

export function AIScribe({ onTranscriptionComplete }: AIScribeProps) {
  const [status, setStatus] = useState<'idle' | 'recording' | 'processing' | 'success' | 'error'>('idle');
  const [timer, setTimer] = useState(0);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (status === 'recording') {
      interval = setInterval(() => setTimer(t => t + 1), 1000);
    } else {
      setTimer(0);
    }
    return () => clearInterval(interval);
  }, [status]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await processAudio(audioBlob);
        
        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setStatus('recording');
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('Could not access microphone. Please use the upload fallback.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && status === 'recording') {
      mediaRecorderRef.current.stop();
      setStatus('processing');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setStatus('processing');
      await processAudio(file);
    }
  };

  const processAudio = async (blobOrFile: Blob | File) => {
    try {
      const reader = new FileReader();
      reader.readAsDataURL(blobOrFile);
      reader.onloadend = async () => {
        const base64data = reader.result as string;
        // base64data is in format "data:audio/webm;base64,....."
        
        const res = await fetch('/api/doctor/transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            audioData: base64data,
            mimeType: blobOrFile.type || 'audio/webm' 
          })
        });
        
        const data = await res.json();
        if (data.success) {
          setStatus('success');
          onTranscriptionComplete(data.structuredNotes);
          setTimeout(() => setStatus('idle'), 3000);
        } else {
          console.error(data.error);
          setStatus('error');
          setTimeout(() => setStatus('idle'), 3000);
        }
      };
    } catch (e) {
      console.error(e);
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
    }
  };

  return (
    <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-2xl border border-indigo-100 shadow-sm relative overflow-hidden">
      <div className="absolute -right-4 -top-4 opacity-10">
        <Sparkles className="w-24 h-24 text-indigo-600" />
      </div>
      
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
        <div>
          <h3 className="text-lg font-bold text-indigo-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            AI Scribe
          </h3>
          <p className="text-sm text-indigo-700/70 mt-1 max-w-md">
            Record the patient visit. The AI will automatically generate structured clinical notes, diagnoses, and draft prescriptions.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <AnimatePresence mode="wait">
            {status === 'idle' && (
              <motion.div
                key="idle"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex items-center gap-3"
              >
                <button
                  onClick={startRecording}
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-full font-medium transition-all shadow-md"
                >
                  <Mic className="w-4 h-4" />
                  Start Recording
                </button>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 bg-white hover:bg-gray-50 text-indigo-700 border border-indigo-200 px-4 py-2.5 rounded-full font-medium transition-all shadow-sm"
                  title="Upload Audio File (Fallback)"
                >
                  <Upload className="w-4 h-4" />
                </button>
                <input 
                  type="file" 
                  accept="audio/*" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  className="hidden" 
                />
              </motion.div>
            )}

            {status === 'recording' && (
              <motion.div
                key="recording"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex items-center gap-3"
              >
                <div className="flex items-center gap-2 bg-red-100 text-red-700 px-4 py-2 rounded-full font-medium border border-red-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
                  {formatTime(timer)}
                </div>
                <button
                  onClick={stopRecording}
                  className="flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white px-5 py-2.5 rounded-full font-medium transition-all shadow-md"
                >
                  <Square className="w-4 h-4" />
                  Stop & Process
                </button>
              </motion.div>
            )}

            {status === 'processing' && (
              <motion.div
                key="processing"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex items-center gap-3 bg-indigo-100 text-indigo-700 px-5 py-2.5 rounded-full font-medium border border-indigo-200"
              >
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Notes...
              </motion.div>
            )}

            {status === 'success' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex items-center gap-2 text-green-600 font-medium px-4 py-2"
              >
                <CheckCircle2 className="w-5 h-5" />
                Notes Generated
              </motion.div>
            )}

            {status === 'error' && (
              <motion.div
                key="error"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="flex items-center gap-2 text-red-600 font-medium px-4 py-2"
              >
                <span className="font-semibold">Error processing audio</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
