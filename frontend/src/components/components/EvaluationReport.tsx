
import React from 'react';
import { Tender, Bid, UserRole } from '../types';
import { CURRENCIES } from '../constants';

interface EvaluationReportProps {
  tender: Tender;
  bids: Bid[];
  onSelectWinner: (bidId: string) => void;
  isAwarded: boolean;
  t: (key: string) => string;
  viewerRole?: UserRole;
}

export const EvaluationReport: React.FC<EvaluationReportProps> = ({ 
  tender, bids, onSelectWinner, isAwarded, t, viewerRole = 'VENDOR' 
}) => {
  const sortedBids = [...(bids || [])].sort((a, b) => (b.evaluation?.totalScore || 0) - (a.evaluation?.totalScore || 0));
  const symbol = CURRENCIES[tender.currency]?.symbol || '$';

  return (
    <div className="space-y-8 animate-fade-up">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="bg-indigo-600 px-8 py-10 text-white relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-3xl font-extrabold tracking-tight">
              {viewerRole === 'NEEDER' ? t('aiReport') : t('publicLeaderboard')}
            </h2>
            <p className="text-indigo-100 mt-2 font-medium opacity-90">
              {viewerRole === 'NEEDER' 
                ? `Deep analysis of ${sortedBids.length} competing proposals.`
                : `Transparency report for all submitted quotations.`
              }
            </p>
          </div>
          <div className="absolute top-0 right-0 p-8 opacity-10">
             <svg className="w-40 h-40" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L4.5 20.29L5.21 21L12 18L18.79 21L19.5 20.29L12 2Z" /></svg>
          </div>
        </div>

        <div className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-[0.2em]">
                <th className="py-5 px-8">Rank</th>
                <th className="py-5 px-4">Vendor</th>
                <th className="py-5 px-4">Financial Quote</th>
                <th className="py-5 px-4 text-center">Score</th>
                <th className="py-5 px-8 text-right">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedBids.map((bid, idx) => (
                <React.Fragment key={bid.id}>
                  <tr className={`group transition-all ${bid.id === tender.winnerBidId ? 'bg-emerald-50/50' : 'hover:bg-slate-50'}`}>
                    <td className="py-8 px-8 align-top">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg shadow-sm ${
                        idx === 0 ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-400'
                      }`}>
                        {idx + 1}
                      </div>
                    </td>
                    <td className="py-8 px-4 align-top">
                      <div className="font-bold text-slate-900 text-lg">{bid.vendorName}</div>
                      <div className="text-sm text-slate-500 mt-1 max-w-md line-clamp-2 leading-relaxed">
                        {bid.evaluation?.explanation || "Awaiting evaluation summary..."}
                      </div>
                    </td>
                    <td className="py-8 px-4 align-top">
                      <div className="text-xl font-black text-slate-900">{symbol}{bid.quotation.toLocaleString()}</div>
                      <div className="text-xs text-slate-400 font-bold uppercase mt-1 tracking-widest">Submitted Price</div>
                    </td>
                    <td className="py-8 px-4 align-top text-center">
                      <div className="relative inline-flex items-center justify-center">
                        <svg className="w-16 h-16 transform -rotate-90">
                          <circle className="text-slate-200" strokeWidth="5" stroke="currentColor" fill="transparent" r="28" cx="32" cy="32" />
                          <circle className={`${bid.evaluation?.totalScore && bid.evaluation.totalScore > 80 ? 'text-emerald-500' : 'text-indigo-500'}`} strokeWidth="5" strokeDasharray={`${Math.PI * 2 * 28}`} strokeDashoffset={`${Math.PI * 2 * 28 * (1 - (bid.evaluation?.totalScore || 0)/100)}`} strokeLinecap="round" stroke="currentColor" fill="transparent" r="28" cx="32" cy="32" />
                        </svg>
                        <span className="absolute text-sm font-black text-slate-900">{bid.evaluation?.totalScore || 0}</span>
                      </div>
                    </td>
                    <td className="py-8 px-8 align-top text-right">
                      {bid.id === tender.winnerBidId ? (
                        <div className="flex flex-col items-end">
                          <span className="px-4 py-2 bg-emerald-100 text-emerald-700 rounded-xl text-xs font-black uppercase tracking-widest shadow-sm">Awarded</span>
                        </div>
                      ) : (
                        viewerRole === 'NEEDER' ? (
                          <button
                            onClick={() => onSelectWinner(bid.id)}
                            disabled={isAwarded}
                            className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                              isAwarded 
                              ? 'bg-slate-100 text-slate-300 cursor-not-allowed border border-slate-200' 
                              : 'bg-slate-900 text-white hover:bg-indigo-600 shadow-xl shadow-slate-200 active:scale-95'
                            }`}
                          >
                            Accept Bid
                          </button>
                        ) : (
                          <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Rejected</span>
                        )
                      )}
                    </td>
                  </tr>
                  {bid.evaluation?.featureScores && (
                    <tr className={bid.id === tender.winnerBidId ? 'bg-emerald-50/50' : ''}>
                      <td colSpan={5} className="px-8 pb-10">
                        <div className="bg-white/50 backdrop-blur-sm p-6 rounded-2xl border border-slate-100 shadow-inner">
                          <div className="flex items-center justify-between mb-4">
                             <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{t('featureScores')}</h4>
                             <div className="h-px flex-1 bg-slate-100 mx-4"></div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {bid.evaluation.featureScores.map(fs => (
                              <div key={fs.featureId} className="flex flex-col group/score">
                                <div className="flex justify-between items-end mb-2">
                                  <span className="text-[11px] font-bold text-slate-500 truncate pr-2 group-hover/score:text-slate-900 transition-colors">{fs.name}</span>
                                  <span className="text-xs font-black text-slate-900">{fs.score}/10</span>
                                </div>
                                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full transition-all duration-1000 ${fs.score > 7 ? 'bg-emerald-400' : fs.score > 4 ? 'bg-amber-400' : 'bg-rose-400'}`} 
                                    style={{ width: `${fs.score * 10}%` }}
                                  ></div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
              {sortedBids.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-20 text-center text-slate-400 text-sm font-medium italic">No bids found for this tender.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
