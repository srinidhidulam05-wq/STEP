
import React, { useState, useEffect, useRef } from 'react';
import { CATEGORIES, CURRENCIES, LANGUAGE_CURRENCY_MAP } from '../constants';
import { CurrencyCode, TenderFeature, Priority, PaymentMode, Language } from '../types';
import { extractTenderData, FilePart } from '../services/gemini';

interface TenderFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
  t: (key: string) => string;
  language: Language;
}

export const TenderForm: React.FC<TenderFormProps> = ({ onSubmit, onCancel, t, language }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    situation: '',
    category: CATEGORIES[0],
    currency: (LANGUAGE_CURRENCY_MAP[language] || 'USD') as CurrencyCode,
    minBudget: 0,
    maxBudget: 0,
    requiredDays: 30,
    requiredBy: '',
    paymentMode: 'AFTER_DELIVERY' as PaymentMode,
    closingDate: '',
    closingTime: ''
  });

  const [features, setFeatures] = useState<TenderFeature[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [autofilledFields, setAutofilledFields] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const defaultCurrency = (LANGUAGE_CURRENCY_MAP[language] || 'USD') as CurrencyCode;
    setFormData(prev => ({ ...prev, currency: defaultCurrency }));
  }, [language]);

  const [newFeatureName, setNewFeatureName] = useState('');
  const [newFeaturePriority, setNewFeaturePriority] = useState<Priority>(5);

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
      const extracted = await extractTenderData(parts);
      
      const newAutofilled = new Set<string>();
      if (extracted.title) newAutofilled.add('title');
      if (extracted.description) newAutofilled.add('description');
      if (extracted.situation) newAutofilled.add('situation');
      if (extracted.minBudget) newAutofilled.add('budget');
      if (extracted.features) newAutofilled.add('features');

      setAutofilledFields(newAutofilled);

      setFormData(prev => ({
        ...prev,
        title: extracted.title || prev.title,
        description: extracted.description || prev.description,
        situation: extracted.situation || prev.situation,
        category: CATEGORIES.includes(extracted.category) ? extracted.category : prev.category,
        minBudget: extracted.minBudget || prev.minBudget,
        maxBudget: extracted.maxBudget || prev.maxBudget,
        requiredDays: extracted.requiredDays || prev.requiredDays
      }));

      if (extracted.features) {
        const newFeatures = extracted.features.map((f: any) => ({
          id: Math.random().toString(36).substr(2, 9),
          name: f.name,
          priority: f.priority
        }));
        setFeatures(newFeatures);
      }
    } catch (err) {
      alert("Extraction failed. Please check document quality.");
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

  const addFeature = () => {
    if (newFeatureName.trim()) {
      setFeatures([
        ...features,
        { id: Math.random().toString(36).substr(2, 9), name: newFeatureName, priority: newFeaturePriority }
      ]);
      setNewFeatureName('');
      setNewFeaturePriority(5);
    }
  };

  const removeFeature = (id: string) => {
    setFeatures(features.filter(f => f.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (features.length === 0) {
      alert("Please add at least one feature.");
      return;
    }
    const closingTimeISO = new Date(`${formData.closingDate}T${formData.closingTime}`).toISOString();
    onSubmit({
      ...formData,
      closingTime: closingTimeISO,
      features,
      minBudget: Number(formData.minBudget),
      maxBudget: Number(formData.maxBudget)
    });
  };

  const renderAutofillBadge = (fieldKey: string) => {
    if (!autofilledFields.has(fieldKey)) return null;
    return (
      <span className="ml-2 px-2 py-0.5 bg-emerald-100 text-emerald-600 rounded text-[9px] font-black uppercase tracking-widest animate-pulse">
        AI Extracted
      </span>
    );
  };

  return (
    <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-fade-up max-w-4xl mx-auto relative">
      {isExtracting && (
        <div className="absolute inset-0 z-50 bg-slate-900/90 backdrop-blur-xl flex flex-col items-center justify-center text-white p-10 text-center">
          <div className="w-20 h-20 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mb-8"></div>
          <h3 className="text-3xl font-black mb-4 uppercase tracking-tighter">Analyzing Specification Context</h3>
          <p className="text-slate-400 max-w-md font-medium">Gemini is processing your files and folders to synthesize a complete tender structure...</p>
        </div>
      )}

      <div className="bg-slate-900 px-10 py-10">
        <h2 className="text-3xl font-extrabold text-white tracking-tight">{t('newTender')}</h2>
        <p className="text-indigo-200/70 text-sm mt-2 font-medium tracking-wide">Publish a strategic requirement to the marketplace.</p>
      </div>

      <div className="p-10 border-b border-slate-100 bg-slate-50/50">
        <div 
          onClick={() => fileInputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-3xl p-10 flex flex-col items-center justify-center transition-all cursor-pointer group ${
            isDragging ? 'border-indigo-600 bg-indigo-50 shadow-inner scale-[1.01]' : 'border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50'
          }`}
        >
          <div className={`w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-indigo-600 shadow-xl shadow-indigo-100 mb-6 transition-transform ${
            isDragging ? 'scale-110' : 'group-hover:scale-110'
          }`}>
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
          </div>
          <h4 className="text-lg font-black text-slate-900 mb-2">Multi-Document Context Import</h4>
          <p className="text-slate-400 text-sm font-medium">Drag & drop files/folders here. AI will scan all documents for a unified extraction.</p>
          <input ref={fileInputRef} type="file" multiple className="hidden" accept="image/*,.pdf,.txt" onChange={handleFileUpload} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-10 space-y-12">
        <section className="space-y-8">
          <div className="flex items-center space-x-2 mb-4">
            <span className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold">01</span>
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">Primary Details</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="md:col-span-2">
              <label className="flex items-center text-xs font-black text-slate-500 uppercase tracking-widest mb-3">
                {t('tenderTitle')} {renderAutofillBadge('title')}
              </label>
              <input required className="w-full px-6 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 outline-none bg-slate-50/50 font-bold transition-all" placeholder="Global Infrastructure Project..." value={formData.title} onChange={e => setFormData(p => ({...p, title: e.target.value}))} />
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center text-xs font-black text-slate-500 uppercase tracking-widest mb-3">
                {t('requirements')} {renderAutofillBadge('description')}
              </label>
              <textarea required rows={4} className="w-full px-6 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 outline-none bg-slate-50/50 leading-relaxed transition-all" placeholder="Detailed technical scope..." value={formData.description} onChange={e => setFormData(p => ({...p, description: e.target.value}))} />
            </div>

            <div className="md:col-span-2">
              <label className="flex items-center text-xs font-black text-slate-500 uppercase tracking-widest mb-3">
                {t('situation')} {renderAutofillBadge('situation')}
              </label>
              <textarea required rows={2} className="w-full px-6 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 outline-none bg-slate-50/50 leading-relaxed transition-all" placeholder="Explain the urgency/case..." value={formData.situation} onChange={e => setFormData(p => ({...p, situation: e.target.value}))} />
            </div>

            <div>
              <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-3">{t('category')}</label>
              <select className="w-full px-6 py-4 rounded-2xl border border-slate-200 bg-slate-50/50 cursor-pointer font-bold transition-all" value={formData.category} onChange={e => setFormData(p => ({...p, category: e.target.value}))}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label className="flex items-center text-xs font-black text-slate-500 uppercase tracking-widest mb-3">
                Currency & Budget Range {renderAutofillBadge('budget')}
              </label>
              <div className="flex gap-3">
                <select className="w-1/3 px-4 py-4 rounded-2xl border border-slate-200 bg-slate-50/50 font-bold transition-all" value={formData.currency} onChange={e => setFormData(p => ({...p, currency: e.target.value as CurrencyCode}))}>
                  {Object.entries(CURRENCIES).map(([code]) => <option key={code} value={code}>{code}</option>)}
                </select>
                <div className="flex-1 flex gap-2">
                   <input required type="number" placeholder="Min" className="w-1/2 px-4 py-4 rounded-2xl border border-slate-200 bg-slate-50/50 font-bold transition-all" value={formData.minBudget} onChange={e => setFormData(p => ({...p, minBudget: Number(e.target.value)}))} />
                   <input required type="number" placeholder="Max" className="w-1/2 px-4 py-4 rounded-2xl border border-slate-200 bg-slate-50/50 font-bold transition-all" value={formData.maxBudget} onChange={e => setFormData(p => ({...p, maxBudget: Number(e.target.value)}))} />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="pt-10 border-t border-slate-100">
           <div className="flex items-center justify-between mb-8">
             <div className="flex items-center space-x-2">
                <span className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold">02</span>
                <h3 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">Required Features {renderAutofillBadge('features')}</h3>
             </div>
             <button type="button" onClick={addFeature} className="bg-indigo-600 text-white px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all">Add Requirement</button>
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="md:col-span-2 flex gap-4 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                <input className="flex-1 px-5 py-3 rounded-xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 outline-none bg-white transition-all" placeholder="Requirement Name..." value={newFeatureName} onChange={e => setNewFeatureName(e.target.value)} />
                <input type="number" min="1" max="10" className="w-20 px-4 py-3 rounded-xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 outline-none bg-white transition-all" value={newFeaturePriority} onChange={e => setNewFeaturePriority(Number(e.target.value) as Priority)} />
             </div>
             {features.map(f => (
               <div key={f.id} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-all group">
                 <div className="flex items-center space-x-3">
                   <span className="w-8 h-8 bg-slate-900 text-white flex items-center justify-center rounded-lg text-xs font-black">{f.priority}</span>
                   <span className="font-bold text-slate-700">{f.name}</span>
                 </div>
                 <button type="button" onClick={() => removeFeature(f.id)} className="text-slate-300 hover:text-rose-600 transition-colors">
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                 </button>
               </div>
             ))}
           </div>
        </section>

        <section className="pt-10 border-t border-slate-100">
          <div className="flex items-center space-x-2 mb-8">
            <span className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold">03</span>
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">Closing Schedule</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-3">Date</label>
                <input required type="date" className="w-full px-6 py-4 rounded-2xl border border-slate-200 bg-slate-50/50 font-bold transition-all" value={formData.closingDate} onChange={e => setFormData(p => ({...p, closingDate: e.target.value}))} />
             </div>
             <div>
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-3">Time</label>
                <input required type="time" className="w-full px-6 py-4 rounded-2xl border border-slate-200 bg-slate-50/50 font-bold transition-all" value={formData.closingTime} onChange={e => setFormData(p => ({...p, closingTime: e.target.value}))} />
             </div>
          </div>
        </section>

        <div className="flex items-center justify-end space-x-6 pt-10 border-t border-slate-100">
          <button type="button" onClick={onCancel} className="px-8 py-4 text-slate-400 hover:text-slate-800 font-bold transition-all text-xs uppercase tracking-widest">{t('cancel')}</button>
          <button type="submit" className="px-12 py-4 bg-slate-900 text-white font-black rounded-2xl shadow-2xl shadow-slate-200 hover:bg-indigo-600 transition-all text-xs uppercase tracking-widest">{t('publishTender')}</button>
        </div>
      </form>
    </div>
  );
};
