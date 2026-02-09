
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Layout } from './components/Layout';
import { TenderForm } from './components/TenderForm';
import { BidForm } from './components/BidForm';
import { EvaluationReport } from './components/EvaluationReport';
import { ChatWindow } from './components/ChatWindow';
import { AuthForm } from './components/AuthForm';
import { useMockData } from './hooks/useMockData';
import { CATEGORIES, CURRENCIES, LANGUAGE_CURRENCY_MAP } from './constants';
import { evaluateBid } from './services/gemini';
import { Tender, Bid, CurrencyCode, Language } from './types';

export default function App() {
  const { 
    tenders, bids, messages, currentUser, registeredUsers, language,
    setLanguage, t, setCurrentUser, registerUser, loginUser, toggleUserRole,
    addTender, addBid, updateTenderStatus, updateBidEvaluation, addMessage, markMessagesAsRead, markBidsAsSeen 
  } = useMockData();
  
  const [view, setView] = useState<'DASHBOARD' | 'CREATE_TENDER' | 'BID_SUBMISSION' | 'EVALUATION' | 'CHAT'>('DASHBOARD');
  const [selectedTender, setSelectedTender] = useState<Tender | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [activeTab, setActiveTab] = useState<'LIVE' | 'FINISHED'>('LIVE');

  // Strict Tender Auto-Closer
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const expiredTenders = (tenders || []).filter(t => 
        t.status === 'OPEN' && t.closingTime && new Date(t.closingTime) <= now
      );
      
      expiredTenders.forEach(t => {
        updateTenderStatus(t.id, 'CLOSED');
      });
    }, 5000);
    return () => clearInterval(interval);
  }, [tenders, updateTenderStatus]);

  useEffect(() => {
    if (view === 'CHAT' && selectedTender && currentUser) {
      markMessagesAsRead(selectedTender.id, currentUser.id);
    }
    if (view === 'EVALUATION' && selectedTender && currentUser?.role === 'NEEDER') {
      markBidsAsSeen(selectedTender.id);
    }
  }, [view, selectedTender, (messages || []).length, (bids || []).length, currentUser, markMessagesAsRead, markBidsAsSeen]);

  const handleLogout = useCallback(() => {
    setCurrentUser(null);
    setView('DASHBOARD');
  }, [setCurrentUser]);

  const startEvaluation = async (tender: Tender) => {
    setIsEvaluating(true);
    const tenderBids = (bids || []).filter(b => b.tenderId === tender.id);
    
    try {
      await Promise.all(tenderBids.map(async (bid) => {
        if (!bid.evaluation) {
          const result = await evaluateBid(tender, bid);
          updateBidEvaluation(bid.id, result);
        }
      }));
      updateTenderStatus(tender.id, 'EVALUATED');
    } catch (error) {
      console.error("Evaluation batch failed", error);
    } finally {
      setIsEvaluating(false);
    }
  };

  const formatCurrency = useCallback((amount: number, code: CurrencyCode) => {
    const symbol = CURRENCIES[code]?.symbol || '$';
    return `${symbol}${amount.toLocaleString()}`;
  }, []);

  const filteredTenders = useMemo(() => {
    return (tenders || []).filter(t => currentUser?.role === 'VENDOR' || t.creatorId === currentUser?.id);
  }, [tenders, currentUser]);

  const liveTenders = useMemo(() => filteredTenders.filter(t => t.status === 'OPEN'), [filteredTenders]);
  const finishedTenders = useMemo(() => filteredTenders.filter(t => t.status !== 'OPEN'), [filteredTenders]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md animate-fade-up">
          <AuthForm 
            onSignIn={(email, pass) => loginUser(email, pass)}
            onSignUp={(name, email, pass, role) => registerUser({ name, email, password: pass, role })}
          />
        </div>
      </div>
    );
  }

  const renderTenderCard = (tender: Tender) => {
    const tenderBids = (bids || []).filter(b => b.tenderId === tender.id);
    const userBid = tenderBids.find(b => b.vendorId === currentUser.id);
    const isExpired = tender.closingTime ? new Date(tender.closingTime) <= new Date() : false;
    const bidCount = tenderBids.length;
    const tenderUnreadMessages = (messages || []).filter(m => m.tenderId === tender.id && m.senderId !== currentUser.id && !m.isRead).length;

    return (
      <div key={tender.id} className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden flex flex-col hover:shadow-2xl transition-all hover:-translate-y-1 group relative animate-fade-up">
        <div className="p-8 flex-1">
          <div className="flex justify-between items-start mb-6">
            <span className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-xl text-[10px] font-black uppercase tracking-[0.2em]">{tender.category}</span>
            <div className="flex flex-col items-end">
                <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] ${
                  tender.status === 'OPEN' ? 'bg-emerald-50 text-emerald-600' : 
                  tender.status === 'AWARDED' ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-500'
                }`}>
                  {tender.status}
                </span>
                <div className="mt-2 flex items-center space-x-1">
                    <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">{bidCount} {t('bidsApplied')}</span>
                </div>
            </div>
          </div>
          <h3 className="text-2xl font-black text-slate-900 mb-3 group-hover:text-indigo-600 transition-colors line-clamp-1">{tender.title}</h3>
          
          <div className="bg-slate-50/50 rounded-2xl p-6 space-y-3 mt-4">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('budget')}</span>
              <span className="text-sm font-black text-slate-700">
                {formatCurrency(tender.minBudget, tender.currency)} - {formatCurrency(tender.maxBudget, tender.currency)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('closingTime')}</span>
              <span className={`text-sm font-black ${isExpired ? 'text-rose-500' : 'text-slate-700'}`}>
                {tender.closingTime ? new Date(tender.closingTime).toLocaleString() : 'N/A'}
              </span>
            </div>
          </div>
        </div>

        <div className="px-8 py-6 bg-slate-50/80 border-t border-slate-100">
          {currentUser.role === 'NEEDER' ? (
            <div className="flex flex-col space-y-2">
              {!isExpired && tender.status === 'OPEN' ? (
                <div className="w-full py-3 text-center bg-slate-200/50 text-slate-500 rounded-xl font-bold text-[10px] uppercase tracking-widest">
                  Awaiting Deadline ({bidCount} Bids)
                </div>
              ) : (
                <div className="flex space-x-2">
                  <button 
                    onClick={() => {
                      setSelectedTender(tender);
                      if (tender.status === 'CLOSED') startEvaluation(tender);
                      setView('EVALUATION');
                    }}
                    className="flex-1 bg-slate-900 text-white py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg"
                  >
                    {isEvaluating ? 'Evaluating...' : 'View Analysis'}
                  </button>
                  {tender.status === 'AWARDED' && (
                    <button 
                      onClick={() => {
                        setSelectedTender(tender);
                        setView('CHAT');
                      }}
                      className="bg-indigo-600 text-white px-4 rounded-xl font-black text-xs uppercase tracking-widest"
                    >
                      Chat
                      {tenderUnreadMessages > 0 && <span className="ml-2 bg-rose-500 text-white px-1.5 py-0.5 rounded-full text-[8px]">{tenderUnreadMessages}</span>}
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="w-full">
              {tender.status !== 'OPEN' ? (
                <div className="flex flex-col space-y-2">
                  <button 
                    onClick={() => {
                      setSelectedTender(tender);
                      setView('EVALUATION');
                    }}
                    className="w-full py-3 bg-slate-900 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg"
                  >
                    {t('viewResults')}
                  </button>
                  {tender.status === 'AWARDED' && userBid?.id === tender.winnerBidId && (
                     <button 
                      onClick={() => {
                        setSelectedTender(tender);
                        setView('CHAT');
                      }}
                      className="w-full bg-indigo-600 text-white px-5 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 shadow-lg"
                     >
                      {t('chat')}
                     </button>
                  )}
                </div>
              ) : (
                userBid ? (
                  <div className="flex items-center justify-between py-3">
                     <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest flex items-center">
                       <svg className="w-4 h-4 mr-1.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                       Submitted
                     </span>
                  </div>
                ) : (
                  <button 
                    disabled={isExpired}
                    onClick={() => {
                      setSelectedTender(tender);
                      setView('BID_SUBMISSION');
                    }}
                    className={`w-full py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all ${
                      isExpired 
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xl'
                    }`}
                  >
                    {isExpired ? 'Deadline Passed' : 'Submit Proposal'}
                  </button>
                )
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <Layout 
      user={currentUser} 
      language={language}
      onLanguageChange={setLanguage}
      onLogout={handleLogout} 
      onToggleRole={toggleUserRole}
      t={t}
      messages={messages || []}
      bids={bids || []}
      tenders={tenders || []}
    >
      {view === 'DASHBOARD' && (
        <div className="space-y-12">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 border-b border-slate-100 pb-10">
            <div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tight leading-none">
                {currentUser.role === 'NEEDER' ? 'Strategic Procurement' : 'Vendor Marketplace'}
              </h1>
              <p className="text-slate-400 mt-3 font-medium text-lg">
                Precision tender evaluation powered by AI analysis.
              </p>
            </div>
            {currentUser.role === 'NEEDER' && (
              <button 
                onClick={() => setView('CREATE_TENDER')}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-black shadow-xl shadow-indigo-100 uppercase tracking-widest text-xs"
              >
                + Publish New Tender
              </button>
            )}
          </div>

          <div className="flex items-center space-x-8 border-b border-slate-100">
            <button 
              onClick={() => setActiveTab('LIVE')}
              className={`pb-4 text-sm font-black uppercase tracking-widest transition-all relative ${
                activeTab === 'LIVE' ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Active Openings ({liveTenders.length})
              {activeTab === 'LIVE' && <div className="absolute bottom-0 left-0 w-full h-1 bg-indigo-600 rounded-t-full"></div>}
            </button>
            <button 
              onClick={() => setActiveTab('FINISHED')}
              className={`pb-4 text-sm font-black uppercase tracking-widest transition-all relative ${
                activeTab === 'FINISHED' ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Closed & Results ({finishedTenders.length})
              {activeTab === 'FINISHED' && <div className="absolute bottom-0 left-0 w-full h-1 bg-indigo-600 rounded-t-full"></div>}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {activeTab === 'LIVE' ? (
              liveTenders.length > 0 ? (
                liveTenders.map(renderTenderCard)
              ) : (
                <div className="col-span-full py-32 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
                   <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No active tenders found.</p>
                </div>
              )
            ) : (
              finishedTenders.length > 0 ? (
                finishedTenders.map(renderTenderCard)
              ) : (
                <div className="col-span-full py-32 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
                   <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No completed evaluations yet.</p>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {view === 'CREATE_TENDER' && (
        <TenderForm 
          t={t}
          language={language}
          onCancel={() => setView('DASHBOARD')}
          onSubmit={(data) => {
            addTender({ ...data, creatorId: currentUser.id });
            setView('DASHBOARD');
          }}
        />
      )}

      {view === 'BID_SUBMISSION' && selectedTender && (
        <BidForm
          tender={selectedTender}
          t={t}
          onCancel={() => setView('DASHBOARD')}
          onSubmit={(data) => {
            addBid({
              ...data,
              tenderId: selectedTender.id,
              vendorId: currentUser.id,
              vendorName: currentUser.name
            });
            setView('DASHBOARD');
          }}
        />
      )}

      {view === 'EVALUATION' && selectedTender && (
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex justify-between items-center">
             <button onClick={() => setView('DASHBOARD')} className="text-indigo-600 font-black text-xs uppercase tracking-widest flex items-center">
              &larr; Return to Dashboard
            </button>
            <div className="text-right">
              <h2 className="text-3xl font-black text-slate-900">{selectedTender.title}</h2>
              <span className={`px-3 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest mt-2 inline-block ${
                currentUser.role === 'NEEDER' ? 'bg-slate-900 text-white' : 'bg-indigo-600 text-white'
              }`}>
                {currentUser.role === 'NEEDER' ? 'Owner Analysis View' : 'Public Transparency View'}
              </span>
            </div>
          </div>
          
          <EvaluationReport
            tender={selectedTender}
            bids={(bids || []).filter(b => b.tenderId === selectedTender.id)}
            isAwarded={selectedTender.status === 'AWARDED'}
            onSelectWinner={(bidId) => {
              if (currentUser.role === 'NEEDER') {
                updateTenderStatus(selectedTender.id, 'AWARDED', bidId);
                setSelectedTender(prev => prev ? { ...prev, status: 'AWARDED', winnerBidId: bidId } : null);
              }
            }}
            t={t}
            viewerRole={currentUser.role}
          />
        </div>
      )}

      {view === 'CHAT' && selectedTender && (
        <div className="max-w-2xl mx-auto space-y-6">
          <button onClick={() => setView('DASHBOARD')} className="text-indigo-600 font-black text-xs uppercase tracking-widest flex items-center">
             &larr; Dashboard
          </button>
          <ChatWindow
            tenderId={selectedTender.id}
            currentUser={currentUser}
            messages={messages || []}
            otherPartyName={currentUser.role === 'NEEDER' 
              ? (bids || []).find(b => b.id === selectedTender.winnerBidId)?.vendorName || 'Vendor'
              : (registeredUsers || []).find(u => u.id === selectedTender.creatorId)?.name || 'Buyer'
            }
            onSendMessage={(text, attachment) => addMessage(selectedTender.id, currentUser.id, text, attachment)}
          />
        </div>
      )}
    </Layout>
  );
}
