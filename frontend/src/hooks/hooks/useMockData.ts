
import { useState, useEffect, useCallback } from 'react';
import { Tender, Bid, ChatMessage, User, UserRole, Language, CurrencyCode, ChatAttachment } from '../types';
import { TRANSLATIONS } from '../constants';

export function useMockData() {
  const [tenders, setTenders] = useState<Tender[]>(() => {
    try {
      const saved = localStorage.getItem('step_tenders');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [bids, setBids] = useState<Bid[]>(() => {
    try {
      const saved = localStorage.getItem('step_bids');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('step_messages');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [registeredUsers, setRegisteredUsers] = useState<User[]>(() => {
    try {
      const saved = localStorage.getItem('step_registered_users');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('step_user');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });

  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('step_lang');
      return (saved as Language) || 'EN';
    } catch { return 'EN'; }
  });

  useEffect(() => localStorage.setItem('step_tenders', JSON.stringify(tenders || [])), [tenders]);
  useEffect(() => localStorage.setItem('step_bids', JSON.stringify(bids || [])), [bids]);
  useEffect(() => localStorage.setItem('step_messages', JSON.stringify(messages || [])), [messages]);
  useEffect(() => localStorage.setItem('step_registered_users', JSON.stringify(registeredUsers || [])), [registeredUsers]);
  useEffect(() => localStorage.setItem('step_user', JSON.stringify(currentUser)), [currentUser]);
  useEffect(() => localStorage.setItem('step_lang', language), [language]);

  const t = useCallback((key: string) => {
    return TRANSLATIONS[language]?.[key] || TRANSLATIONS['EN'][key] || key;
  }, [language]);

  const registerUser = useCallback((data: Omit<User, 'id'>) => {
    const existing = (registeredUsers || []).find(u => u.email === data.email);
    if (existing) throw new Error("Email already registered");
    
    const newUser: User = {
      ...data,
      id: Math.random().toString(36).substr(2, 9)
    };
    setRegisteredUsers(prev => [...(prev || []), newUser]);
    setCurrentUser(newUser);
  }, [registeredUsers]);

  const loginUser = useCallback((email: string, password?: string) => {
    const user = (registeredUsers || []).find(u => u.email === email && u.password === password);
    if (!user) throw new Error("Invalid email or password");
    setCurrentUser(user);
  }, [registeredUsers]);

  const toggleUserRole = useCallback(() => {
    if (!currentUser) return;
    const newRole: UserRole = currentUser.role === 'NEEDER' ? 'VENDOR' : 'NEEDER';
    const updatedUser = { ...currentUser, role: newRole };
    
    setCurrentUser(updatedUser);
    setRegisteredUsers(prev => (prev || []).map(u => u.id === currentUser.id ? updatedUser : u));
  }, [currentUser]);

  const addTender = useCallback((tender: Omit<Tender, 'id' | 'status' | 'publishedAt'>) => {
    const newTender: Tender = {
      ...tender,
      id: Math.random().toString(36).substr(2, 9),
      status: 'OPEN',
      publishedAt: new Date().toISOString()
    };
    setTenders(prev => [newTender, ...(prev || [])]);
  }, []);

  const addBid = useCallback((bid: Omit<Bid, 'id' | 'submittedAt' | 'evaluation' | 'isSeenByNeeder'>) => {
    const newBid: Bid = {
      ...bid,
      id: Math.random().toString(36).substr(2, 9),
      submittedAt: new Date().toISOString(),
      isSeenByNeeder: false
    };
    setBids(prev => [...(prev || []), newBid]);
  }, []);

  const updateTenderStatus = useCallback((id: string, status: Tender['status'], winnerBidId?: string) => {
    setTenders(prev => (prev || []).map(t => t.id === id ? { ...t, status, winnerBidId: winnerBidId || t.winnerBidId } : t));
  }, []);

  const updateBidEvaluation = useCallback((id: string, evalData: Bid['evaluation']) => {
    setBids(prev => (prev || []).map(b => b.id === id ? { ...b, evaluation: evalData } : b));
  }, []);

  const markBidsAsSeen = useCallback((tenderId: string) => {
    setBids(prev => (prev || []).map(b => b.tenderId === tenderId ? { ...b, isSeenByNeeder: true } : b));
  }, []);

  const addMessage = useCallback((tenderId: string, senderId: string, text: string, attachment?: ChatAttachment) => {
    const newMsg: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      tenderId,
      senderId,
      text,
      timestamp: new Date().toISOString(),
      isRead: false,
      attachment
    };
    setMessages(prev => [...(prev || []), newMsg]);
  }, []);

  const markMessagesAsRead = useCallback((tenderId: string, userId: string) => {
    setMessages(prev => (prev || []).map(m => 
      m.tenderId === tenderId && m.senderId !== userId ? { ...m, isRead: true } : m
    ));
  }, []);

  return {
    tenders: tenders || [], 
    bids: bids || [], 
    messages: messages || [], 
    currentUser, 
    registeredUsers: registeredUsers || [], 
    language,
    setLanguage, t, setCurrentUser, registerUser, loginUser, toggleUserRole, 
    addTender, addBid, updateTenderStatus, updateBidEvaluation, addMessage, markMessagesAsRead, markBidsAsSeen
  };
}
