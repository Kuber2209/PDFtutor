import React, { useState, useEffect, useCallback, useRef } from 'react';
import { PdfChunk, AppState, PlaybackSettings } from './types';
import { extractTextFromPdf } from './services/pdfService';
import { generateExplanation } from './services/geminiService';
import { FileUpload } from './components/FileUpload';
import { TutorInterface } from './components/TutorInterface';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.UPLOAD);
  const [chunks, setChunks] = useState<PdfChunk[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isProcessingPdf, setIsProcessingPdf] = useState(false);
  
  // Playback Settings
  const [playbackSettings, setPlaybackSettings] = useState<PlaybackSettings>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('tutorPdfSettings');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.error("Failed to parse settings", e);
        }
      }
    }
    return { originalRate: 1.0, tutorRate: 1.0 };
  });

  // Save settings on change
  useEffect(() => {
    localStorage.setItem('tutorPdfSettings', JSON.stringify(playbackSettings));
  }, [playbackSettings]);

  // Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Refs for TTS management
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  
  // Ref for chunks to access fresh data inside effects without triggering re-renders/loops
  const chunksRef = useRef(chunks);
  chunksRef.current = chunks;

  // We need to track the current activity within a chunk
  // 0 = reading original, 1 = generating AI, 2 = reading explanation
  const [subStep, setSubStep] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      synthRef.current = window.speechSynthesis;
      
      // Load voices
      const loadVoices = () => {
        voicesRef.current = synthRef.current?.getVoices() || [];
      };
      
      loadVoices();
      if (synthRef.current && synthRef.current.onvoiceschanged !== undefined) {
        synthRef.current.onvoiceschanged = loadVoices;
      }
    }
    
    // Cleanup on unmount
    return () => {
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  const handleFileSelect = async (file: File) => {
    setIsProcessingPdf(true);
    try {
      const extractedChunks = await extractTextFromPdf(file);
      setChunks(extractedChunks);
      setAppState(AppState.TUTOR);
      setCurrentIndex(0);
      setSubStep(0);
    } catch (error) {
      console.error("Failed to parse PDF", error);
      alert("Failed to read PDF. Please try another file.");
    } finally {
      setIsProcessingPdf(false);
    }
  };

  const speak = useCallback((text: string, type: 'original' | 'tutor', onEnd: () => void) => {
    if (!synthRef.current) return;

    // Cancel previous speech
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    currentUtteranceRef.current = utterance;
    
    // Voice Selection Heuristic
    const voices = voicesRef.current;
    let selectedVoice = null;

    if (type === 'original') {
      // Prefer a standard clear voice (e.g., Google US English)
      selectedVoice = voices.find(v => v.name.includes('Google US English')) || voices.find(v => v.lang.startsWith('en-US')) || voices.find(v => v.lang.startsWith('en')) || null;
      utterance.rate = playbackSettings.originalRate;
      utterance.pitch = 1.0;
    } else {
      // Prefer a slightly different voice for the Tutor (e.g., UK English or softer)
      selectedVoice = voices.find(v => v.name.includes('Google UK English Female')) || voices.find(v => v.name.includes('Google UK')) || voices.find(v => !v.name.includes('US') && v.lang.startsWith('en')) || null;
      utterance.rate = playbackSettings.tutorRate;
      utterance.pitch = 1.1; // Slightly higher/friendlier
    }

    if (selectedVoice) utterance.voice = selectedVoice;

    utterance.onend = () => {
      currentUtteranceRef.current = null;
      onEnd();
    };

    utterance.onerror = (e) => {
        // Ignore errors caused by manual cancellation (Interrupted/Canceled)
        if (e.error === 'interrupted' || e.error === 'canceled') {
            return;
        }
        console.error("SpeechSynthesis Error:", e.error);
        currentUtteranceRef.current = null;
        onEnd(); 
    };

    synthRef.current.speak(utterance);
  }, [playbackSettings]);

  const stopSpeech = useCallback(() => {
    if (synthRef.current) {
      synthRef.current.cancel();
      currentUtteranceRef.current = null;
    }
  }, []);

  // The Main Loop Logic
  useEffect(() => {
    if (!isPlaying) {
        stopSpeech();
        return;
    }
    
    // Use ref to avoid stale closure without adding chunks to dep array
    const currentChunks = chunksRef.current;
    if (currentChunks.length === 0) return;
    
    const currentChunk = currentChunks[currentIndex];

    const updateChunkStatus = (status: PdfChunk['status']) => {
      setChunks(prev => prev.map((c, i) => i === currentIndex ? { ...c, status } : c));
    };

    // STEP 1: Read Original
    if (subStep === 0) {
        updateChunkStatus('reading_original');
        speak(currentChunk.originalText, 'original', () => {
            setSubStep(1); // Move to generation
        });
    }
    
    // STEP 2: Generate Explanation
    if (subStep === 1) {
        updateChunkStatus('generating_explanation');
        
        // Check if we already have an explanation
        if (currentChunk.explanation) {
             setSubStep(2); 
             return;
        }

        // Generate
        generateExplanation(currentChunk.originalText).then(explanation => {
            setChunks(prev => prev.map((c, i) => 
                i === currentIndex ? { ...c, explanation, status: 'reading_explanation' } : c
            ));
            setSubStep(2);
        });
    }

    // STEP 3: Read Explanation
    if (subStep === 2) {
        const chunkWithExpl = chunksRef.current[currentIndex];
        
        // Update status visually if needed (might be redundant but safe)
        if (chunkWithExpl.status !== 'reading_explanation') {
             updateChunkStatus('reading_explanation');
        }

        if (chunkWithExpl.explanation) {
            speak(chunkWithExpl.explanation, 'tutor', () => {
                updateChunkStatus('completed');
                setIsPlaying(false);
            });
        } else {
            updateChunkStatus('completed');
            setIsPlaying(false);
        }
    }
    
    // We include speak in deps so changing rate restarts the current speech segment
  }, [isPlaying, currentIndex, subStep, speak]);

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    stopSpeech();
    if (currentIndex < chunks.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setSubStep(0);
        setIsPlaying(true);
    }
  };

  const handlePrev = () => {
    stopSpeech();
    if (currentIndex > 0) {
        setCurrentIndex(prev => prev - 1);
        setSubStep(0);
        setIsPlaying(true);
    }
  };

  const handleReset = () => {
      stopSpeech();
      setIsPlaying(false);
      setAppState(AppState.UPLOAD);
      setChunks([]);
      setCurrentIndex(0);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      {appState === AppState.UPLOAD ? (
        <FileUpload onFileSelect={handleFileSelect} isProcessing={isProcessingPdf} />
      ) : (
        <TutorInterface 
          chunks={chunks}
          currentChunkIndex={currentIndex}
          isPlaying={isPlaying}
          playbackSettings={playbackSettings}
          onPlayPause={handlePlayPause}
          onNext={handleNext}
          onPrev={handlePrev}
          onReset={handleReset}
          onUpdateSettings={setPlaybackSettings}
        />
      )}
    </div>
  );
};

export default App;