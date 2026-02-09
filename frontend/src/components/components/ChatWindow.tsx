
import React, { useState, useRef, useEffect } from 'react';
import { User, ChatMessage, ChatAttachment } from '../types';

interface ChatWindowProps {
  tenderId: string;
  currentUser: User;
  messages: ChatMessage[];
  onSendMessage: (text: string, attachment?: ChatAttachment) => void;
  otherPartyName: string;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ 
  tenderId, currentUser, messages, onSendMessage, otherPartyName 
}) => {
  const [inputText, setInputText] = useState('');
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tenderMessages = messages.filter(m => m.tenderId === tenderId);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [tenderMessages]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setAttachment({
        name: file.name,
        type: file.type,
        data: (reader.result as string).split(',')[1]
      });
    };
    reader.readAsDataURL(file);
  };

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (inputText.trim() || attachment) {
      onSendMessage(inputText.trim(), attachment || undefined);
      setInputText('');
      setAttachment(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-[700px] bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-fade-up">
      <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center font-bold text-sm uppercase">
            {otherPartyName.charAt(0)}
          </div>
          <div>
            <h3 className="font-black text-sm uppercase tracking-widest">{otherPartyName}</h3>
            <p className="text-[10px] text-indigo-300 font-bold uppercase tracking-widest">Secure Document Exchange</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Encrypted Channel</span>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
        {tenderMessages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full space-y-4 opacity-40">
            <svg className="w-12 h-12 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p className="text-center text-slate-400 font-bold uppercase tracking-widest text-[10px]">Ready for collaboration.</p>
          </div>
        )}
        {tenderMessages.map(msg => (
          <div key={msg.id} className={`flex ${msg.senderId === currentUser.id ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-4 rounded-2xl shadow-sm ${
              msg.senderId === currentUser.id 
                ? 'bg-indigo-600 text-white rounded-tr-none' 
                : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none'
            }`}>
              {msg.attachment && (
                <div className={`mb-3 p-3 rounded-xl flex items-center space-x-3 border ${
                  msg.senderId === currentUser.id ? 'bg-indigo-500 border-indigo-400' : 'bg-slate-50 border-slate-100'
                }`}>
                  <div className="p-2 bg-white rounded-lg shadow-sm">
                    <svg className={`w-5 h-5 ${msg.senderId === currentUser.id ? 'text-indigo-600' : 'text-slate-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs font-bold truncate ${msg.senderId === currentUser.id ? 'text-white' : 'text-slate-700'}`}>{msg.attachment.name}</p>
                    <p className={`text-[9px] uppercase tracking-widest font-black opacity-60 ${msg.senderId === currentUser.id ? 'text-indigo-100' : 'text-slate-400'}`}>
                      {(msg.attachment.type || 'Document').split('/')[1] || 'Doc'}
                    </p>
                  </div>
                  <a 
                    href={`data:${msg.attachment.type};base64,${msg.attachment.data}`} 
                    download={msg.attachment.name}
                    className={`p-1.5 rounded-lg transition-colors ${
                      msg.senderId === currentUser.id ? 'hover:bg-indigo-400 text-white' : 'hover:bg-slate-200 text-slate-500'
                    }`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  </a>
                </div>
              )}
              {msg.text && <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>}
              <div className={`text-[9px] font-black uppercase tracking-widest mt-2 flex items-center ${msg.senderId === currentUser.id ? 'text-indigo-200/70 justify-end' : 'text-slate-400 justify-start'}`}>
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-6 bg-white border-t border-slate-100">
        {attachment && (
          <div className="mb-4 p-3 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-between animate-fade-up">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-indigo-600 shadow-sm border border-indigo-100">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
              </div>
              <span className="text-xs font-bold text-indigo-900 truncate max-w-[200px]">{attachment.name}</span>
            </div>
            <button onClick={() => setAttachment(null)} className="p-1 hover:bg-indigo-100 rounded-lg text-indigo-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        )}
        <form onSubmit={handleSend} className="relative flex items-end space-x-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-4 bg-slate-50 border border-slate-200 text-slate-400 rounded-2xl hover:bg-slate-100 hover:text-indigo-600 transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
          </button>
          <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileSelect} />
          <textarea
            rows={2}
            placeholder="Type your message..."
            className="flex-1 px-5 py-4 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300 bg-slate-50/50 resize-none text-sm leading-relaxed"
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            type="submit"
            disabled={!inputText.trim() && !attachment}
            className="p-4 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 disabled:opacity-50 transition-all shadow-lg shadow-indigo-100"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>
          </button>
        </form>
      </div>
    </div>
  );
};
