export interface PdfChunk {
  id: string;
  originalText: string;
  explanation: string | null;
  status: 'idle' | 'reading_original' | 'generating_explanation' | 'reading_explanation' | 'completed';
}

export enum AppState {
  UPLOAD = 'UPLOAD',
  TUTOR = 'TUTOR',
}

export interface PlaybackSettings {
  originalRate: number;
  tutorRate: number;
}