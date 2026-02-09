
import React from 'react';
import { User, Language, ChatMessage, Bid, Tender } from '../types';

interface LayoutProps {
  user: User | null;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onLogout: () => void;
  onToggleRole: () => void;
  t: (key: string) => string;
  messages: ChatMessage[];
  bids: Bid[];
  tenders: Tender[];
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ 
  user, language, onLanguageChange, onLogout, onToggleRole, t, messages, bids, tenders, children 
}) => {
  const safeMessages = messages || [];
  const safeBids = bids || [];
  const safeTenders = tenders || [];

  const unreadMessagesCount = user 
    ? safeMessages.filter(m => m.senderId !== user.id && !m.isRead).length 
    : 0;

  const unreadBidsCount = (user && user.role === 'NEEDER')
    ? safeBids.filter(b => {
        const tender = safeTenders.find(t => t.id === b.tenderId);
        return tender && tender.creatorId === user.id && !b.isSeenByNeeder;
      }).length
    : 0;

  const totalNotifications = unreadMessagesCount + unreadBidsCount;

  return (
    <div className="min-h-screen flex flex-col bg-[#fcfdfe] animate-fade-up">
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center space-x-3 group cursor-pointer" onClick={() => window.location.reload()}>
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-xl flex items-center justify-center text-white font-black shadow-lg shadow-indigo-200 group-hover:scale-105 transition-all">S</div>
            <span className="text-xl font-extrabold text-slate-900 tracking-tight hidden sm:block">STEP <span className="text-indigo-600">.</span></span>
          </div>
          
          <div className="flex items-center space-x-6">
            <div className="hidden md:flex bg-slate-100/80 rounded-xl p-1 shadow-inner">
              {(['EN', 'HI', 'ES', 'FR'] as Language[]).map(lang => (
                <button
                  key={lang}
                  onClick={() => onLanguageChange(lang)}
                  className={`px-3 py-1.5 text-[11px] font-black rounded-lg transition-all ${
                    language === lang ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            {user && (
              <div className="flex items-center space-x-4">
                <div className="relative group">
                  <button className="p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all relative">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                    </svg>
                    {totalNotifications > 0 && (
                      <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white ring-2 ring-white animate-pulse">
                        {totalNotifications}
                      </span>
                    )}
                  </button>
                  <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-2xl py-5 px-5 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 pointer-events-none group-hover:pointer-events-auto transition-all origin-top-right z-50">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Activity Center</h4>
                    
                    <div className="space-y-4">
                      {unreadMessagesCount > 0 && (
                        <div className="flex items-start space-x-3">
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z"/></svg>
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">New Messages</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">You have {unreadMessagesCount} unread message{unreadMessagesCount > 1 ? 's' : ''}.</p>
                          </div>
                        </div>
                      )}

                      {unreadBidsCount > 0 && (
                        <div className="flex items-start space-x-3">
                          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd"/></svg>
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">New Submissions</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">{unreadBidsCount} new bid{unreadBidsCount > 1 ? 's' : ''} received.</p>
                          </div>
                        </div>
                      )}

                      {totalNotifications === 0 && (
                        <div className="py-4 text-center">
                          <p className="text-[11px] text-slate-400 font-medium italic">Everything caught up!</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center pl-4 border-l border-slate-200">
                  <div className="text-right mr-3 hidden lg:block">
                    <p className="text-sm font-bold text-slate-900">{user.name}</p>
                    <p className="text-[10px] text-indigo-600 font-black uppercase tracking-widest">{t(user.role === 'NEEDER' ? 'Buyer' : 'Vendor')}</p>
                  </div>
                  <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 font-bold border border-slate-200 uppercase">
                    {user.name.charAt(0)}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                   <button onClick={onToggleRole} className="p-2.5 bg-slate-50 hover:bg-indigo-50 border border-slate-200 text-slate-600 hover:text-indigo-600 rounded-xl transition-all" title={t('switchRole')}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
                  </button>
                  <button onClick={onLogout} className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all" title={t('logout')}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10">
        {children}
      </main>

      <footer className="bg-white border-t border-slate-100 py-10 mt-20">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-slate-200 rounded-md"></div>
            <span className="text-slate-400 font-bold text-xs uppercase tracking-widest leading-none">Smart Tender Platform</span>
          </div>
          <p className="text-slate-300 text-[10px] font-black uppercase tracking-[0.3em]">Precision Evaluation &bull; Secure Exchange &bull; {new Date().getFullYear()}</p>
        </div>
      </footer>
    </div>
  );
};
