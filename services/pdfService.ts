import { PdfChunk } from '../types';

// We use the window.pdfjsLib injected in index.html to avoid complex bundler config 
// for workers in this specific runtime environment.
declare global {
  interface Window {
    pdfjsLib: any;
  }
}

export const extractTextFromPdf = async (file: File): Promise<PdfChunk[]> => {
  if (!window.pdfjsLib) {
    throw new Error("PDF.js library not loaded");
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = window.pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  let fullText = '';

  // Extract text from all pages
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map((item: any) => item.str).join(' ');
    fullText += pageText + '\n\n';
  }

  // Heuristic splitting into logical chunks (paragraphs)
  // We look for double newlines or periods followed by significant whitespace
  // This is a basic splitter; for production, use a smarter NLP splitter.
  const rawChunks = fullText
    .split(/(?:\r?\n\s*\r?\n)+/) // Split by double newlines
    .map(chunk => chunk.trim())
    .filter(chunk => chunk.length > 50); // Filter out headers/footers/empty noise

  // If chunks are too massive, split them further by sentences (rough approximation)
  const refinedChunks: PdfChunk[] = [];
  
  rawChunks.forEach((raw) => {
    if (raw.length > 1000) {
       // Split super long paragraphs
       const sentences = raw.match(/[^.!?]+[.!?]+["']?|.+$/g) || [raw];
       let currentAcc = '';
       sentences.forEach(sent => {
         if ((currentAcc + sent).length > 800) {
            refinedChunks.push(createChunk(currentAcc));
            currentAcc = sent;
         } else {
            currentAcc += ' ' + sent;
         }
       });
       if (currentAcc.trim()) refinedChunks.push(createChunk(currentAcc));
    } else {
      refinedChunks.push(createChunk(raw));
    }
  });

  return refinedChunks;
};

const createChunk = (text: string): PdfChunk => ({
  id: crypto.randomUUID(),
  originalText: text.trim(),
  explanation: null,
  status: 'idle'
});
