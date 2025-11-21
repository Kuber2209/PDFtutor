import React, { useRef, useEffect, useState } from 'react';
import { PdfChunk, PlaybackSettings } from '../types';
import { Play, Pause, SkipForward, SkipBack, Volume2, ArrowLeft, BrainCircuit, Settings, X } from 'lucide-react';
import { Spinner } from './Spinner';

interface TutorInterfaceProps {
  chunks: PdfChunk[];
  currentChunkIndex: number;
  isPlaying: boolean;
  playbackSettings: PlaybackSettings;
  onPlayPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onReset: () => void;
  onUpdateSettings: (settings: PlaybackSettings) => void;
}

export const TutorInterface: React.FC<TutorInterfaceProps> = ({
  chunks,
  currentChunkIndex,
  isPlaying,
  playbackSettings,
  onPlayPause,
  onNext,
  onPrev,
  onReset,
  onUpdateSettings,
}) => {
  const activeChunkRef = useRef<HTMLDivElement>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const currentChunk = chunks[currentChunkIndex];

  // Auto-scroll active chunk into view
  useEffect(() => {
    if (activeChunkRef.current) {
      activeChunkRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [currentChunkIndex]);

  const getStatusColor = (status: PdfChunk['status']) => {
    switch (status) {
      case 'reading_original': return 'border-l-4 border-indigo-500 bg-indigo-500/10';
      case 'reading_explanation': return 'border-l-4 border-purple-500 bg-purple-500/10';
      case 'generating_explanation': return 'border-l-4 border-yellow-500 bg-yellow-500/5';
      case 'completed': return 'opacity-60';
      default: return 'border-l-4 border-transparent opacity-60';
    }
  };

  return (
    <div className="h-screen flex flex-col bg-slate-900">
      {/* Header */}
      <header className="h-16 border-b border-slate-800 flex items-center px-6 justify-between bg-slate-900/80 backdrop-blur-sm fixed w-full top-0 z-20">
        <div className="flex items-center space-x-4">
          <button 
            onClick={onReset}
            className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors"
            title="Back to Upload"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="font-bold text-slate-200 hidden sm:inline">TutorPDF</span>
          <span className="text-xs px-2 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700 whitespace-nowrap">
            {currentChunkIndex + 1} / {chunks.length}
          </span>
        </div>
        
        <div className="flex items-center space-x-4">
            <div className="hidden md:flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                <span className="text-xs text-slate-400 uppercase font-semibold tracking-wider">
                    {isPlaying ? 'Active' : 'Paused'}
                </span>
            </div>

            <div className="relative">
                <button 
                    onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                    className={`p-2 rounded-full transition-colors ${isSettingsOpen ? 'bg-indigo-500 text-white' : 'hover:bg-slate-800 text-slate-400'}`}
                    title="Playback Settings"
                >
                    <Settings className="w-5 h-5" />
                </button>

                {isSettingsOpen && (
                    <div className="absolute right-0 top-12 w-72 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl p-4 z-50">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold text-slate-200">Playback Speed</h3>
                            <button onClick={() => setIsSettingsOpen(false)} className="text-slate-500 hover:text-white">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        
                        <div className="space-y-6">
                            <div>
                                <div className="flex justify-between text-xs text-slate-400 mb-2">
                                    <span>Document Reading</span>
                                    <span>{playbackSettings.originalRate}x</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="0.5" 
                                    max="2.5" 
                                    step="0.1"
                                    value={playbackSettings.originalRate}
                                    onChange={(e) => onUpdateSettings({...playbackSettings, originalRate: parseFloat(e.target.value)})}
                                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                />
                            </div>
                            <div>
                                <div className="flex justify-between text-xs text-slate-400 mb-2">
                                    <span>AI Tutor</span>
                                    <span>{playbackSettings.tutorRate}x</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="0.5" 
                                    max="2.5" 
                                    step="0.1"
                                    value={playbackSettings.tutorRate}
                                    onChange={(e) => onUpdateSettings({...playbackSettings, tutorRate: parseFloat(e.target.value)})}
                                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                                />
                            </div>
                            <div className="pt-2 border-t border-slate-700 text-center">
                                <button 
                                    onClick={() => onUpdateSettings({ originalRate: 1.0, tutorRate: 1.0 })}
                                    className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                                >
                                    Reset to Defaults
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 pt-16 flex overflow-hidden">
        
        {/* Left Panel: Document Stream */}
        <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 scroll-smooth">
          {chunks.map((chunk, index) => {
            const isActive = index === currentChunkIndex;
            return (
              <div
                key={chunk.id}
                ref={isActive ? activeChunkRef : null}
                className={`
                  transition-all duration-500 ease-in-out p-6 rounded-lg
                  ${getStatusColor(chunk.status)}
                  ${isActive ? 'scale-100 opacity-100 shadow-2xl bg-slate-800/50' : 'scale-95 hover:opacity-80'}
                `}
              >
                <p className={`text-lg leading-relaxed ${isActive ? 'text-slate-100' : 'text-slate-400'}`}>
                  {chunk.originalText}
                </p>
                
                {/* Status Indicator inside the card */}
                {isActive && (
                  <div className="mt-4 flex items-center space-x-2 text-xs font-medium uppercase tracking-wider">
                     {chunk.status === 'reading_original' && <span className="text-indigo-400 flex items-center"><Volume2 className="w-3 h-3 mr-1"/> Reading Original</span>}
                     {chunk.status === 'generating_explanation' && <span className="text-yellow-400 flex items-center"><Spinner/> &nbsp; Tutor Thinking...</span>}
                     {chunk.status === 'reading_explanation' && <span className="text-purple-400 flex items-center"><BrainCircuit className="w-3 h-3 mr-1"/> Tutor Explaining</span>}
                  </div>
                )}
              </div>
            );
          })}
          <div className="h-24"></div> {/* Spacer for bottom controls */}
        </div>

        {/* Right Panel: The Tutor (Only visible on Desktop for now, or stacked on mobile if we added responsiveness) */}
        <div className="hidden lg:flex w-1/3 border-l border-slate-800 bg-slate-950/50 p-8 flex-col shadow-xl z-0 relative">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 pointer-events-none"></div>
            <div className="relative z-10 flex flex-col h-full">
                <div className="flex items-center space-x-3 mb-6">
                    <div className="p-2 bg-indigo-500 rounded-lg">
                        <BrainCircuit className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="text-xl font-bold text-white">AI Tutor</h2>
                </div>
                
                <div className="flex-1 overflow-y-auto pr-2">
                     {currentChunk.explanation ? (
                         <div className="prose prose-invert prose-p:text-slate-300 prose-headings:text-indigo-300 animate-fadeIn">
                             <h3 className="text-sm font-bold uppercase text-indigo-500 tracking-widest mb-2">Explanation</h3>
                             <div className="whitespace-pre-wrap text-lg leading-loose text-slate-200">
                                 {currentChunk.explanation}
                             </div>
                         </div>
                     ) : currentChunk.status === 'generating_explanation' ? (
                         <div className="flex flex-col items-center justify-center h-64 space-y-4 opacity-50">
                            <Spinner />
                            <p className="text-slate-400 animate-pulse">Analyzing concept...</p>
                         </div>
                     ) : (
                         <div className="flex flex-col items-center justify-center h-64 text-center p-6 border-2 border-dashed border-slate-800 rounded-xl">
                             <p className="text-slate-500">The tutor explanation will appear here once reading finishes.</p>
                         </div>
                     )}
                </div>
            </div>
        </div>
      </main>

      {/* Sticky Bottom Controls */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-800/90 backdrop-blur-md text-white px-6 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center space-x-6 z-50">
        <button 
            onClick={onPrev} 
            disabled={currentChunkIndex === 0}
            className="p-2 hover:bg-white/10 rounded-full disabled:opacity-30 transition-all"
        >
            <SkipBack className="w-6 h-6" />
        </button>

        <button 
            onClick={onPlayPause}
            className="p-4 bg-indigo-500 hover:bg-indigo-600 rounded-full shadow-lg shadow-indigo-500/30 transform hover:scale-105 transition-all active:scale-95"
        >
            {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
        </button>

        <button 
            onClick={onNext}
            disabled={currentChunkIndex === chunks.length - 1}
            className="p-2 hover:bg-white/10 rounded-full disabled:opacity-30 transition-all"
        >
            <SkipForward className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};