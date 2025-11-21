import React, { useState } from 'react';
import { Upload, FileText, Loader2 } from 'lucide-react';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  isProcessing: boolean;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, isProcessing }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndProcess(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndProcess(e.target.files[0]);
    }
  };

  const validateAndProcess = (file: File) => {
    if (file.type === 'application/pdf') {
      onFileSelect(file);
    } else {
      alert("Please upload a valid PDF file.");
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto mt-20 p-6">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-slate-100 mb-2">TutorPDF</h1>
        <p className="text-slate-400">Your AI companion for understanding complex documents.</p>
      </div>

      <div
        className={`
          relative border-2 border-dashed rounded-2xl p-12 flex flex-col items-center justify-center transition-all duration-300
          ${isDragging ? 'border-indigo-500 bg-indigo-500/10 scale-105' : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'}
          ${isProcessing ? 'opacity-50 pointer-events-none' : ''}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept=".pdf"
          onChange={handleFileInput}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          disabled={isProcessing}
        />

        <div className="w-16 h-16 bg-indigo-500/20 rounded-full flex items-center justify-center mb-4 text-indigo-400">
          {isProcessing ? <Loader2 className="w-8 h-8 animate-spin" /> : <Upload className="w-8 h-8" />}
        </div>

        {isProcessing ? (
          <p className="text-lg font-medium text-slate-200">Reading your PDF...</p>
        ) : (
          <>
            <p className="text-lg font-medium text-slate-200 mb-2">
              Drop your PDF here
            </p>
            <p className="text-sm text-slate-500">
              or click to browse
            </p>
          </>
        )}
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <FeatureCard 
          icon={<FileText className="w-6 h-6 text-indigo-400" />}
          title="Smart Extraction"
          desc="Breaks documents into logical learning chunks."
        />
        <FeatureCard 
          icon={<svg className="w-6 h-6 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>}
          title="AI Tutor"
          desc="Explains difficult concepts with simple analogies."
        />
        <FeatureCard 
          icon={<svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>}
          title="Audio Mode"
          desc="Listen to both the text and the tutor seamlessly."
        />
      </div>
    </div>
  );
};

const FeatureCard = ({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) => (
  <div className="bg-slate-800/30 border border-slate-800 p-4 rounded-xl">
    <div className="mb-3">{icon}</div>
    <h3 className="font-semibold text-slate-200 mb-1">{title}</h3>
    <p className="text-sm text-slate-500">{desc}</p>
  </div>
);
