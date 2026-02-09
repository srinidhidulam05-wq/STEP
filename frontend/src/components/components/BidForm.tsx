
import React, { useState, useRef } from 'react';
import { Tender, PaymentMode } from '../types';
import { CURRENCIES } from '../constants';
import { extractBidData, FilePart } from '../services/gemini';

interface BidFormProps {
  tender: Tender;
  onSubmit: (data: any) => void;
  onCancel: () => void;
  t: (key: string) => string;
}

export const BidForm: React.FC<BidFormProps> = ({ tender, onSubmit, onCancel, t }) => {
  const [formData, setFormData] = useState({
    solution: '',
    fitExplanation: '',
    quotation: tender.minBudget,
    timeline: '',
    paymentMode: tender.paymentMode
  });

  const [isExtracting, setIsExtracting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [autofilledFields, setAutofilledFields] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const readFileAsPart = (file: File): Promise<FilePart> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve({
          data: (reader.result as string).split(',')[1],
          mimeType: file.type
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const processFilesBatch = async (files: File[]) => {
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf', 'text/plain'];
    const filteredFiles = files.filter(f => validTypes.includes(f.type));
    
    if (filteredFiles.length === 0) return;

    setIsExtracting(true);
    try {
      const parts = await Promise.all(filteredFiles.map(readFileAsPart));
      const extracted = await extractBidData(parts, tender.description);
      
      const newAutofilled = new Set<string>();
      if (extracted.solution) newAutofilled.add('solution');
      if (extracted.fitExplanation) newAutofilled.add('fit');
      if (extracted.quotation) newAutofilled.add('quotation');
      if (extracted.timeline) newAutofilled.add('timeline');

      setAutofilledFields(newAutofilled);

      setFormData(prev => ({
        ...prev,
        solution: extracted.solution || prev.solution,
        fitExplanation: extracted.fitExplanation || prev.fitExplanation,
        quotation: extracted.quotation || prev.quotation,
        timeline: extracted.timeline || prev.timeline
      }));
    } catch (err) {
      alert("Extraction failed. Document context may be too complex.");
    } finally {
      setIsExtracting(false);
    }
  };

  const traverseFileTree = async (item: any): Promise<File[]> => {
    if (item.isFile) {
      return new Promise((resolve) => {
        item.file((file: File) => resolve([file]));
      });
    } else if (item.isDirectory) {
      const dirReader = item.createReader();
      const entries: any[] = await new Promise((resolve) => dirReader.readEntries(resolve));
      const filesArr = await Promise.all(entries.map(entry => traverseFileTree(entry)));
      return filesArr.flat();
    }
    return [];
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const items = e.dataTransfer.items;
    let allFiles: File[] = [];

    if (items) {
      const entries = Array.from(items)
        .map(item => item.webkitGetAsEntry())
        .filter(entry => entry !== null);
      
      const fileBatches = await Promise.all(entries.map(traverseFileTree));
      allFiles = fileBatches.flat();
    } else {
      allFiles = Array.from(e.dataTransfer.files);
    }

    if (allFiles.length > 0) {
      processFilesBatch(allFiles);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFilesBatch(Array.from(files));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ ...formData, currency: tender.currency });
  };

  const renderAutofillBadge = (fieldKey: string) => {
    if (!autofilledFields.has(fieldKey)) return null;
    return (
      <span className="ml-2 px-2 py-0.5 bg-emerald-100 text-emerald-600 rounded text-[9px] font-black uppercase tracking-widest animate-pulse">
        Extracted
      </span>
    );
  };

  const symbol = CURRENCIES[tender.currency]?.symbol || '$';

  return (
    <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-10 animate-fade-up max-w-3xl mx-auto relative">
      {isExtracting && (
        <div className="absolute inset-0 z-50 bg-white/95 backdrop-blur-sm flex flex-col items-center justify-center text-indigo-600 p-10 text-center rounded-3xl">
          <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-6"></div>
          <h3 className="text-2xl font-black mb-2 uppercase tracking-tighter">Analyzing Proposal Context</h3>
          <p className="text-slate-500 max-w-sm font-medium">Gemini is synthesizing a complete proposal from your files and folders...</p>
        </div>
      )}

      <div className="flex justify-between items-start mb-10">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">{t('submitBid')}</h2>
          <p className="text-slate-400 mt-2 font-medium">Proposal for: <span className="text-indigo-600 font-bold">{tender.title}</span></p>
        </div>
      </div>

      <div 
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`mb-8 border-2 border-dashed rounded-3xl p-8 flex flex-col items-center justify-center transition-all cursor-pointer ${
          isDragging ? 'border-indigo-600 bg-indigo-50 scale-[1.02]' : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50'
        }`}
      >
        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
        </div>
        <p className="text-sm font-black text-slate-700 uppercase tracking-widest text-center">Drop Batch Proposal Files/Folders</p>
        <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Cross-document synthesis enabled</p>
        <input ref={fileInputRef} type="file" multiple className="hidden" accept="image/*,.pdf,.txt" onChange={handleFileUpload} />
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <div>
          <label className="flex items-center text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">
            {t('solution')} {renderAutofillBadge('solution')}
          </label>
          <textarea
            required
            rows={4}
            className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300 bg-slate-50/50 leading-relaxed"
            placeholder="Detail your proposed solution and equipment..."
            value={formData.solution}
            onChange={e => setFormData(p => ({...p, solution: e.target.value}))}
          />
        </div>

        <div>
          <label className="flex items-center text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">
            {t('fit')} {renderAutofillBadge('fit')}
          </label>
          <textarea
            required
            rows={3}
            className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300 bg-slate-50/50 leading-relaxed"
            placeholder="Explain why your bid is the best match for the specific use-case..."
            value={formData.fitExplanation}
            onChange={e => setFormData(p => ({...p, fitExplanation: e.target.value}))}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <label className="flex items-center text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">
              {t('price')} ({symbol}) {renderAutofillBadge('quotation')}
            </label>
            <input
              required
              type="number"
              className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 outline-none bg-slate-50/50 font-bold"
              value={formData.quotation}
              onChange={e => setFormData(p => ({...p, quotation: Number(e.target.value)}))}
            />
          </div>
          <div>
            <label className="flex items-center text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">
              {t('timeline')} {renderAutofillBadge('timeline')}
            </label>
            <input
              required
              className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 outline-none bg-slate-50/50 font-bold"
              placeholder="e.g., 14 Days"
              value={formData.timeline}
              onChange={e => setFormData(p => ({...p, timeline: e.target.value}))}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">{t('paymentMode')}</label>
            <select
              className="w-full px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 outline-none bg-slate-50/50 cursor-pointer font-bold"
              value={formData.paymentMode}
              onChange={e => setFormData(p => ({...p, paymentMode: e.target.value as PaymentMode}))}
            >
              <option value="PRE_DELIVERY">{t('preDelivery')}</option>
              <option value="AFTER_DELIVERY">{t('afterDelivery')}</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end items-center space-x-6 pt-10 border-t border-slate-100">
          <button
            type="button"
            onClick={onCancel}
            className="px-8 py-4 text-slate-400 hover:text-slate-800 font-bold transition-all text-sm uppercase tracking-widest"
          >
            {t('cancel')}
          </button>
          <button
            type="submit"
            className="px-10 py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95 text-sm uppercase tracking-widest"
          >
            {t('submitFinalBid')}
          </button>
        </div>
      </form>
    </div>
  );
};
