import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCanPerformAction, useTrackAIChatUsage } from '@/hooks/useSubscription';
import { UpgradePrompt } from '@/components/UpgradePrompt';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    Send, Bot, User, Scale, BookOpen, AlertTriangle, History,
    Trash2, Loader2, Plus, MessageCircle, FileText, Search,
    Gavel, ChevronLeft, Sparkles, Lightbulb, Zap, Sun, Moon,
} from 'lucide-react';
import { useCases } from '@/hooks/useCases';
import {
    useConversations, useConversation, useCreateConversation,
    useSaveMessage, useDeleteConversation,
} from '@/hooks/useChatHistory';
import { ChatMessage as ChatMessageType } from '@/types';
import { cn } from '@/lib/utils';
import { AIMessageContent } from '@/components/AIMessageContent';
import { format, formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

/* ─── Data ─────────────────────────────────────────────────────────────── */

const sampleQuestions = [
    'Explain Section 420 of IPC and its punishment',
    'What are the grounds for divorce under Hindu Marriage Act?',
    'Supreme Court of India helpline number',
    'What is anticipatory bail under CrPC Section 438?',
    'Explain the concept of Res Judicata',
    'What are grounds for quashing FIR?',
];

const quickActions = [
    { icon: FileText, label: 'Draft Legal Notice', sub: 'Generate formal notice', prompt: 'Help me draft a legal notice template for' },
    { icon: Gavel, label: 'Explain Section', sub: 'Break down any IPC/CrPC', prompt: 'Explain the following section in detail:' },
    { icon: Search, label: 'Find Precedents', sub: 'Case laws & judgments', prompt: 'Find relevant case laws and precedents for' },
    { icon: BookOpen, label: 'Procedural Steps', sub: 'Step-by-step guidance', prompt: 'What are the step-by-step procedures for' },
];

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/legal-assistant-chat`;
type Msg = { role: 'user' | 'assistant'; content: string };

/* ─── Streaming helper ──────────────────────────────────────────────────── */

async function streamChat({
    messages, caseContext, onDelta, onDone, onError,
}: {
    messages: Msg[];
    caseContext?: object;
    onDelta: (t: string) => void;
    onDone: () => void;
    onError: (e: string) => void;
}) {
    try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error || !session) { onError('Please sign in to use the AI assistant'); return; }

        const resp = await fetch(CHAT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({ messages, caseContext }),
        });

        if (!resp.ok) {
            const d = await resp.json().catch(() => ({ error: 'Unknown error' }));
            onError(d.error || `Error ${resp.status}`); return;
        }
        if (!resp.body) { onError('No response body'); return; }

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buf = '', done = false;

        while (!done) {
            const { done: rd, value } = await reader.read();
            if (rd) break;
            buf += decoder.decode(value, { stream: true });
            let idx: number;
            while ((idx = buf.indexOf('\n')) !== -1) {
                let line = buf.slice(0, idx);
                buf = buf.slice(idx + 1);
                if (line.endsWith('\r')) line = line.slice(0, -1);
                if (!line.startsWith('data: ') || line.trim() === '') continue;
                const json = line.slice(6).trim();
                if (json === '[DONE]') { done = true; break; }
                try {
                    const p = JSON.parse(json);
                    const c = p.choices?.[0]?.delta?.content as string | undefined;
                    if (c) onDelta(c);
                } catch { buf = line + '\n' + buf; break; }
            }
        }
        onDone();
    } catch (e) { onError(e instanceof Error ? e.message : 'Connection failed'); }
}

/* ─── Welcome message ───────────────────────────────────────────────────── */

const welcome = (): ChatMessageType => ({
    id: '1', role: 'assistant', timestamp: new Date(),
    content: `Namaste! I am Legal Nexus AI, your intelligent legal assistant.\n\n• **Indian Law** - IPC, CrPC, CPC, Evidence Act, and more\n• **Legal Procedures** - Court filings, bail, appeals, timelines\n• **Helplines** - Supreme Court, Police, Women's helpline, Legal aid\n• **General Questions** - Health tips, everyday queries, information\n\nFeel free to ask me anything - from legal loopholes to headache remedies! 😊\n\nHow can I assist you today?`,
});

/* ─── Component ─────────────────────────────────────────────────────────── */

export function AIChatPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const prefillQuery = (location.state as { prefillQuery?: string })?.prefillQuery;

    const [messages, setMessages] = useState<ChatMessageType[]>([welcome()]);
    const [inputValue, setInputValue] = useState(prefillQuery || '');
    const [isTyping, setIsTyping] = useState(false);
    const [currentConvId, setCurrentConvId] = useState<string | null>(null);
    const [showHistory, setShowHistory] = useState(false);
    const [showUpgrade, setShowUpgrade] = useState(false);
    const [hasChat, setHasChat] = useState(false);
    const [isDark, setIsDark] = useState(true);
    const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' && window.innerWidth < 640);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 640);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const { canSendAIChat, getCurrentTier } = useCanPerformAction();
    const currentTier = getCurrentTier();

    const { data: cases = [] } = useCases();
    const { data: conversations = [] } = useConversations();
    const { data: convMessages } = useConversation(currentConvId);
    const createConversation = useCreateConversation();
    const saveMessage = useSaveMessage();
    const deleteConversation = useDeleteConversation();
    const trackUsage = useTrackAIChatUsage();

    useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }, [messages]);

    useEffect(() => {
        if (convMessages && convMessages.length > 0) {
            setMessages([welcome(), ...convMessages.map(m => ({
                id: m.id, role: m.role, content: m.content, timestamp: new Date(m.created_at),
            }))]);
            setHasChat(true);
        }
    }, [convMessages]);

    /* ── Send ── */
    const handleSend = async (text?: string) => {
        const msg = (text || inputValue).trim();
        if (!msg || isTyping) return;
        if (!canSendAIChat()) { setShowUpgrade(true); return; }

        setHasChat(true);
        const userMsg: ChatMessageType = { id: Date.now().toString(), role: 'user', content: msg, timestamp: new Date() };
        setMessages(p => [...p, userMsg]);
        setInputValue('');
        setIsTyping(true);

        let convId = currentConvId;
        if (!convId) {
            try {
                const c = await createConversation.mutateAsync({ title: msg.slice(0, 50) });
                convId = c.id; setCurrentConvId(convId);
            } catch { }
        }
        if (convId) saveMessage.mutate({ conversationId: convId, role: 'user', content: msg });

        const history: Msg[] = messages.slice(-10).filter(m => m.role !== 'assistant' || m.id !== '1')
            .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content || '' }));
        history.push({ role: 'user', content: msg });

        let aiText = '';
        await streamChat({
            messages: history,
            onDelta: chunk => {
                aiText += chunk;
                setMessages(p => {
                    const last = p[p.length - 1];
                    if (last?.role === 'assistant' && last.id.startsWith('stream-'))
                        return p.map((m, i) => i === p.length - 1 ? { ...m, content: aiText } : m);
                    return [...p, { id: `stream-${Date.now()}`, role: 'assistant' as const, content: aiText, timestamp: new Date() }];
                });
            },
            onDone: () => {
                setIsTyping(false);
                setMessages(p => {
                    const last = p[p.length - 1];
                    return last?.id.startsWith('stream-') ? p.map((m, i) => i === p.length - 1 ? { ...m, id: Date.now().toString() } : m) : p;
                });
                if (convId) saveMessage.mutate({ conversationId: convId, role: 'assistant', content: aiText });
                trackUsage.mutate({ query: msg, response: aiText });
            },
            onError: err => {
                setIsTyping(false);
                toast.error(err || 'Failed to get AI response');
                setMessages(p => [...p, { id: Date.now().toString(), role: 'assistant', content: `I encountered an error: ${err}\n\nPlease try again.`, timestamp: new Date() }]);
            },
        });
    };

    const handleNewChat = () => {
        setCurrentConvId(null); setMessages([welcome()]); setHasChat(false);
        setShowHistory(false); setInputValue('');
        setTimeout(() => inputRef.current?.focus(), 100);
    };

    const handleDeleteConv = (id: string, e: React.MouseEvent) => {
        e.stopPropagation(); deleteConversation.mutate(id);
        if (id === currentConvId) handleNewChat();
    };

    /* ────────────────────────── RENDER ──────────────────────────────────── */
    return (
        <>
            {/* Global premium styles */}
            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

        .ai-chat-root {
          font-family: 'Inter', sans-serif;
          background: #080808;
          color: #f0f0f0;
          height: 100vh;
          display: flex;
          overflow: hidden;
        }

        /* Subtle dark gradient background */
        .ai-chat-root::before {
          content: '';
          position: fixed;
          inset: 0;
          background:
            radial-gradient(ellipse 70% 50% at 30% 10%, rgba(255,255,255,0.03) 0%, transparent 60%),
            radial-gradient(ellipse 50% 40% at 80% 85%, rgba(255,255,255,0.02) 0%, transparent 50%);
          pointer-events: none;
          z-index: 0;
        }

        .ai-chat-root > * { position: relative; z-index: 1; }

        /* Glassmorphism card */
        .glass {
          background: rgba(255,255,255,0.035);
          border: 1px solid rgba(255,255,255,0.08);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
        }

        .glass-hover:hover {
          background: rgba(255,255,255,0.06);
          border-color: rgba(255,255,255,0.2);
          transform: translateY(-1px);
          transition: all 0.2s ease;
        }

        /* White accent text */
        .gold-text {
          color: #ffffff;
        }

        /* White action button */
        .gold-btn {
          background: #ffffff;
          border: none;
          color: #080808;
          font-weight: 700;
          transition: all 0.25s ease;
          box-shadow: 0 0 14px rgba(255,255,255,0.12), inset 0 1px 0 rgba(255,255,255,0.3);
        }
        .gold-btn:hover:not(:disabled) {
          background: #e8e8e8;
          box-shadow: 0 0 28px rgba(255,255,255,0.2), inset 0 1px 0 rgba(255,255,255,0.4);
          transform: scale(1.05);
        }
        .gold-btn:disabled { opacity: 0.35; cursor: not-allowed; }

        /* Input */
        .premium-input-wrap {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 16px;
          transition: all 0.3s ease;
        }
        .premium-input-wrap:focus-within {
          border-color: rgba(255,255,255,0.35);
          background: rgba(255,255,255,0.06);
          box-shadow: 0 0 0 3px rgba(255,255,255,0.05), 0 8px 32px rgba(0,0,0,0.5);
        }
        .premium-input { background: transparent; outline: none; color: #f0f0f0; width: 100%; font-size: 14px; }
        .premium-input::placeholder { color: rgba(240,240,240,0.3); }

        /* Quick action cards */
        .qa-card {
          background: #111111;
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 14px;
          padding: 18px 20px;
          cursor: pointer;
          transition: all 0.25s ease;
          display: flex;
          align-items: flex-start;
          gap: 14px;
          text-align: left;
          position: relative;
          overflow: hidden;
        }
        .qa-card::before {
          content: '';
          position: absolute;
          inset: 0;
          background: rgba(255,255,255,0.03);
          opacity: 0;
          transition: opacity 0.25s ease;
        }
        .qa-card:hover { border-color: rgba(255,255,255,0.22); transform: translateY(-2px); box-shadow: 0 8px 32px rgba(0,0,0,0.5); }
        .qa-card:hover::before { opacity: 1; }

        .qa-icon-wrap {
          width: 38px; height: 38px; border-radius: 10px;
          background: rgba(255,255,255,0.07);
          border: 1px solid rgba(255,255,255,0.12);
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }

        /* Sample question rows */
        .sq-row {
          background: #111111;
          border: 1px solid rgba(255,255,255,0.07);
          border-radius: 12px;
          padding: 14px 18px;
          cursor: pointer;
          display: flex; align-items: center; gap: 12px;
          transition: all 0.2s ease;
        }
        .sq-row:hover {
          background: #1a1a1a;
          border-color: rgba(255,255,255,0.2);
          padding-left: 22px;
        }

        /* Disclaimer */
        .disclaimer-box {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 12px;
          padding: 16px 18px;
          display: flex; gap: 12px; align-items: flex-start;
        }

        /* Top bar */
        .top-bar {
          border-bottom: 1px solid rgba(255,255,255,0.06);
          background: rgba(8,8,8,0.85);
          backdrop-filter: blur(20px);
          padding: 14px 24px;
          display: flex; align-items: center; justify-content: space-between;
          flex-shrink: 0;
        }

        .back-btn {
          display: flex; align-items: center; gap: 6px;
          padding: 7px 14px; border-radius: 8px;
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);
          color: rgba(240,240,240,0.65); font-size: 13px; font-weight: 500;
          cursor: pointer; transition: all 0.2s ease; text-decoration: none;
        }
        .back-btn:hover { background: rgba(255,255,255,0.09); color: #f0f0f0; }

        .icon-btn {
          width: 36px; height: 36px; border-radius: 9px;
          background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.09);
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; transition: all 0.2s ease; color: rgba(240,240,240,0.55);
        }
        .icon-btn:hover { background: rgba(255,255,255,0.09); color: #f0f0f0; }
        .icon-btn.active { background: rgba(255,255,255,0.1); border-color: rgba(255,255,255,0.25); color: #ffffff; }

        /* Divider */
        .vdivider { width: 1px; height: 22px; background: rgba(255,255,255,0.08); }

        /* AI logo pulse */
        .ai-logo-ring {
          width: 72px; height: 72px; border-radius: 20px;
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.15);
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 0 40px rgba(255,255,255,0.04);
          animation: subtlePulse 3s ease-in-out infinite;
        }
        @keyframes subtlePulse {
          0%,100% { box-shadow: 0 0 30px rgba(255,255,255,0.04); }
          50% { box-shadow: 0 0 55px rgba(255,255,255,0.09); }
        }

        /* Message bubbles */
        .msg-ai {
          background: #2a2a2a;
          border: 1px solid #3a3a3a;
          border-radius: 18px 18px 18px 4px;
          padding: 14px 18px;
          max-width: 78%;
          color: #f0f0f0;
        }
        .msg-ai * { color: #f0f0f0 !important; }
        .msg-ai strong, .msg-ai b { color: #ffffff !important; font-weight: 600; }
        .msg-ai code { background: rgba(255,255,255,0.1); padding: 2px 6px; border-radius: 4px; font-size: 13px; }
        .msg-ai a { color: #a0c4ff !important; text-decoration: underline; }
        .msg-user {
          background: #ffffff;
          color: #080808;
          border-radius: 18px 18px 4px 18px;
          padding: 12px 18px;
          max-width: 78%;
          font-weight: 500;
        }

        /* Avatar */
        .avatar-ai {
          width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
          background: rgba(255,255,255,0.07);
          border: 1px solid rgba(255,255,255,0.14);
          display: flex; align-items: center; justify-content: center;
        }
        .avatar-user {
          width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0;
          background: #ffffff;
          display: flex; align-items: center; justify-content: center;
        }

        /* Typing dots */
        .dot { width: 7px; height: 7px; border-radius: 50%; background: rgba(255,255,255,0.5); animation: bounce 1.2s infinite; }
        .dot:nth-child(2) { animation-delay: 0.2s; }
        .dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes bounce { 0%,80%,100% { transform: translateY(0); } 40% { transform: translateY(-7px); } }

        /* Section label */
        .section-label {
          font-size: 10px; font-weight: 700; letter-spacing: 0.12em;
          text-transform: uppercase; color: #ffffff;
          display: flex; align-items: center; gap: 8px; margin-bottom: 12px;
        }
        .section-label::after { content: ''; flex: 1; height: 1px; background: rgba(255,255,255,0.12); }

        /* History sidebar */
        .hist-sidebar {
          background: rgba(8,8,8,0.97); border-right: 1px solid rgba(255,255,255,0.06);
          transition: width 0.3s ease; overflow: hidden; flex-shrink: 0;
        }

        .hist-row {
          border-radius: 9px; padding: 10px 12px; cursor: pointer;
          transition: all 0.18s ease; border: 1px solid transparent;
        }
        .hist-row:hover { background: rgba(255,255,255,0.04); border-color: rgba(255,255,255,0.07); }
        .hist-row.active { background: rgba(255,255,255,0.06); border-color: rgba(255,255,255,0.14); }

        /* Scrollbar */
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 99px; }
        /* ─── Light mode overrides ─── */
        .ai-chat-root.light {
          background: #e0e0e0;
          color: #111111;
        }
        .ai-chat-root.light::before { background: none; }
        .ai-chat-root.light .top-bar {
          background: rgba(224,224,224,0.95);
          border-bottom-color: rgba(0,0,0,0.08);
        }
        .ai-chat-root.light .hist-sidebar { background: rgba(224,224,224,0.98); border-right-color: rgba(0,0,0,0.08); }
        .ai-chat-root.light .hist-row:hover { background: rgba(0,0,0,0.04); border-color: rgba(0,0,0,0.07); }
        .ai-chat-root.light .hist-row.active { background: rgba(0,0,0,0.07); border-color: rgba(0,0,0,0.14); }
        .ai-chat-root.light .back-btn {
          background: rgba(0,0,0,0.05); border-color: rgba(0,0,0,0.1); color: rgba(0,0,0,0.6);
        }
        .ai-chat-root.light .back-btn:hover { background: rgba(0,0,0,0.09); color: #111111; }
        .ai-chat-root.light .icon-btn {
          background: rgba(0,0,0,0.05); border-color: rgba(0,0,0,0.1); color: rgba(0,0,0,0.5);
        }
        .ai-chat-root.light .icon-btn:hover { background: rgba(0,0,0,0.09); color: #111111; }
        .ai-chat-root.light .icon-btn.active { background: rgba(0,0,0,0.1); border-color: rgba(0,0,0,0.25); color: #000000; }
        .ai-chat-root.light .vdivider { background: rgba(0,0,0,0.1); }
        .ai-chat-root.light .ai-logo-ring { background: rgba(0,0,0,0.07); border-color: rgba(0,0,0,0.15); box-shadow: none; }
        .ai-chat-root.light .qa-card { background: #ffffff; border-color: rgba(0,0,0,0.08); box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
        .ai-chat-root.light .qa-card:hover { border-color: rgba(0,0,0,0.22); box-shadow: 0 6px 20px rgba(0,0,0,0.12); }
        .ai-chat-root.light .qa-icon-wrap { background: rgba(0,0,0,0.07); border-color: rgba(0,0,0,0.12); }
        .ai-chat-root.light .sq-row { background: #ffffff; border-color: rgba(0,0,0,0.08); box-shadow: 0 1px 4px rgba(0,0,0,0.07); }
        .ai-chat-root.light .sq-row:hover { background: #f7f7f7; border-color: rgba(0,0,0,0.2); box-shadow: 0 3px 10px rgba(0,0,0,0.1); }
        .ai-chat-root.light .disclaimer-box { background: rgba(0,0,0,0.03); border-color: rgba(0,0,0,0.1); }
        .ai-chat-root.light .section-label { color: #000000; }
        .ai-chat-root.light .section-label::after { background: rgba(0,0,0,0.2); }
        .ai-chat-root.light .msg-ai { background: #e4e4e4; border-color: #cccccc; color: #111111; }
        .ai-chat-root.light .msg-ai * { color: #111111 !important; }
        .ai-chat-root.light .msg-ai strong, .ai-chat-root.light .msg-ai b { color: #000000 !important; }
        .ai-chat-root.light .msg-ai code { background: rgba(0,0,0,0.1); }
        .ai-chat-root.light .msg-user { background: #111111; color: #f5f5f5; }
        .ai-chat-root.light .avatar-ai { background: #d4d4d4; border-color: #b0b0b0; }
        .ai-chat-root.light .avatar-user { background: #111111; }
        .ai-chat-root.light .dot { background: rgba(0,0,0,0.4); }
        .ai-chat-root.light .gold-btn { background: #111111; color: #f5f5f5; box-shadow: none; }
        .ai-chat-root.light .gold-btn:hover:not(:disabled) { background: #333333; box-shadow: none; }
        .ai-chat-root.light .premium-input-wrap { background: rgba(0,0,0,0.04); border-color: rgba(0,0,0,0.12); }
        .ai-chat-root.light .premium-input-wrap:focus-within { border-color: rgba(0,0,0,0.28); background: rgba(0,0,0,0.06); box-shadow: 0 0 0 3px rgba(0,0,0,0.05); }
        .ai-chat-root.light .premium-input { color: #111111; }
        .ai-chat-root.light .premium-input::placeholder { color: rgba(0,0,0,0.35); }
        /* ─── Mobile responsive ─── */
        @media (max-width: 640px) {
          .top-bar { padding: 10px 14px; }
          .back-btn { padding: 5px 10px; font-size: 12px; }
          .ai-logo-ring { width: 54px; height: 54px; border-radius: 14px; }
          .msg-ai, .msg-user { max-width: 92% !important; }
          .qa-card { padding: 14px 14px; gap: 10px; }
          .qa-icon-wrap { width: 32px; height: 32px; }
          .sq-row { padding: 11px 14px; }
          .disclaimer-box { padding: 12px 14px; }
          .section-label { font-size: 9px; }
          .hist-sidebar {
            position: absolute !important;
            height: 100% !important;
            z-index: 50 !important;
            top: 0 !important;
            left: 0 !important;
            box-shadow: 4px 0 20px rgba(0,0,0,0.4);
          }
          ::-webkit-scrollbar { width: 2px; }
        }
      `}</style>

            <UpgradePrompt open={showUpgrade} onOpenChange={setShowUpgrade} feature="ai_chat" currentTier={currentTier} />

            <div className={`ai-chat-root ${isDark ? 'dark' : 'light'}`}>

                {/* ── History Sidebar ── */}
                <div className="hist-sidebar" style={{ width: showHistory ? 260 : 0, position: isMobile ? 'absolute' : 'relative', zIndex: isMobile ? 50 : 'auto', height: isMobile ? '100%' : undefined }}>
                    <div style={{ width: 260, height: '100%', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ padding: '20px 16px 12px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                            <p style={{ fontSize: 13, fontWeight: 600, color: isDark ? '#f0f0f0' : '#111111', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                                <History size={14} style={{ color: isDark ? '#ffffff' : '#333333' }} /> Conversations
                            </p>
                            <button className="gold-btn" style={{ width: '100%', padding: '9px 0', borderRadius: 9, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }} onClick={handleNewChat}>
                                <Plus size={14} /> New Chat
                            </button>
                        </div>
                        <div style={{ flex: 1, overflowY: 'auto', padding: '10px 10px' }}>
                            {conversations.map(conv => (
                                <div key={conv.id} className={`hist-row ${currentConvId === conv.id ? 'active' : ''}`}
                                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}
                                    onClick={() => { setCurrentConvId(conv.id); setHasChat(true); }}>
                                    <div style={{ minWidth: 0 }}>
                                        <p style={{ fontSize: 12, fontWeight: 500, color: isDark ? '#f0f0f0' : '#111111', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{conv.title || 'Untitled'}</p>
                                        <p style={{ fontSize: 10, color: isDark ? 'rgba(240,240,240,0.4)' : 'rgba(0,0,0,0.4)', marginTop: 2 }}>{formatDistanceToNow(new Date(conv.updated_at), { addSuffix: true })}</p>
                                    </div>
                                    <button onClick={e => handleDeleteConv(conv.id, e)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(232,232,240,0.3)', padding: 4, flexShrink: 0, borderRadius: 5 }}
                                        onMouseEnter={e => (e.currentTarget.style.color = '#ef4444')} onMouseLeave={e => (e.currentTarget.style.color = 'rgba(232,232,240,0.3)')}>
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                            ))}
                            {conversations.length === 0 && (
                                <p style={{ fontSize: 12, color: isDark ? 'rgba(240,240,240,0.3)' : 'rgba(0,0,0,0.35)', textAlign: 'center', marginTop: 24 }}>No conversations yet</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* ── Main ── */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>

                    {/* Top Bar */}
                    <div className="top-bar">
                        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 14 }}>
                            <button className="back-btn" onClick={() => navigate('/dashboard')}>
                                <ChevronLeft size={isMobile ? 13 : 15} /> Back
                            </button>
                            {!isMobile && <div className="vdivider" />}
                            {!isMobile && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <div style={{ width: 36, height: 36, borderRadius: 10, background: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)', border: isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(0,0,0,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <Scale size={17} style={{ color: isDark ? '#ffffff' : '#222222' }} />
                                    </div>
                                    <div>
                                        <p style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#f0f0f0' : '#111111', lineHeight: 1.2 }}>Legal Nexus <span style={{ color: isDark ? '#ffffff' : '#000000' }}>AI</span></p>
                                        <p style={{ fontSize: 11, color: isDark ? 'rgba(240,240,240,0.38)' : 'rgba(0,0,0,0.45)', lineHeight: 1.2 }}>Powered by Indian Legal Knowledge Base</p>
                                    </div>
                                </div>
                            )}
                            {isMobile && (
                                <p style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#f0f0f0' : '#111111' }}>Legal Nexus AI</p>
                            )}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {hasChat && (
                                <button className="icon-btn" title="New Chat" onClick={handleNewChat}><Plus size={16} /></button>
                            )}
                            {/* Theme Toggle */}
                            <button
                                className="icon-btn"
                                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                                onClick={() => setIsDark(!isDark)}
                            >
                                {isDark ? <Sun size={15} /> : <Moon size={15} />}
                            </button>
                            <button className={`icon-btn ${showHistory ? 'active' : ''}`} title="History" onClick={() => setShowHistory(!showHistory)}>
                                <History size={16} />
                            </button>
                        </div>
                    </div>

                    {/* Content */}
                    {!hasChat ? (
                        /* ── Welcome Screen ── */
                        <div style={{ flex: 1, overflowY: 'auto', padding: '40px 24px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <div style={{ width: '100%', maxWidth: 720 }}>

                                {/* Hero */}
                                <div style={{ textAlign: 'center', marginBottom: isMobile ? 28 : 44 }}>
                                    <div className="ai-logo-ring" style={{ margin: '0 auto 20px' }}>
                                        <Scale size={isMobile ? 24 : 30} style={{ color: isDark ? '#ffffff' : '#222222' }} />
                                    </div>
                                    <h1 style={{ fontSize: isMobile ? 22 : 28, fontWeight: 800, color: isDark ? '#f0f0f0' : '#111111', marginBottom: 8, letterSpacing: '-0.02em' }}>
                                        What can I help you <span style={{ color: isDark ? '#ffffff' : '#000000' }}>with?</span>
                                    </h1>
                                    <p style={{ fontSize: isMobile ? 13 : 14, color: isDark ? 'rgba(240,240,240,0.42)' : 'rgba(0,0,0,0.5)', lineHeight: 1.6, padding: isMobile ? '0 8px' : 0 }}>
                                        Your intelligent Indian legal assistant — ask anything about law, cases, procedures, or rights.
                                    </p>
                                </div>

                                {/* Quick Actions */}
                                <div style={{ marginBottom: 32 }}>
                                    <div className="section-label"><Zap size={11} style={{ color: isDark ? '#ffffff' : '#333333' }} /> Quick Actions</div>
                                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 10 }}>
                                        {quickActions.map((a, i) => (
                                            <button key={i} className="qa-card" onClick={() => { setInputValue(a.prompt + ' '); inputRef.current?.focus(); }}>
                                                <div className="qa-icon-wrap"><a.icon size={17} style={{ color: isDark ? '#ffffff' : '#333333' }} /></div>
                                                <div>
                                                    <p style={{ fontSize: 13, fontWeight: 600, color: isDark ? '#ffffff' : '#000000', marginBottom: 3 }}>{a.label}</p>
                                                    <p style={{ fontSize: 11, color: isDark ? '#ffffff' : '#000000', opacity: isDark ? 0.7 : 0.6 }}>{a.sub}</p>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Sample Questions */}
                                <div style={{ marginBottom: 28 }}>
                                    <div className="section-label"><Lightbulb size={11} style={{ color: isDark ? '#ffffff' : '#333333' }} /> Sample Questions</div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                        {sampleQuestions.map((q, i) => (
                                            <button key={i} className="sq-row" onClick={() => handleSend(q)}>
                                                <MessageCircle size={14} style={{ color: isDark ? '#ffffff' : '#333333', flexShrink: 0 }} />
                                                <span style={{ fontSize: 13, color: isDark ? '#ffffff' : '#000000' }}>{q}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Disclaimer */}
                                <div className="disclaimer-box">
                                    <AlertTriangle size={16} style={{ color: isDark ? '#f0f0f0' : '#333333', flexShrink: 0, marginTop: 1 }} />
                                    <div>
                                        <p style={{ fontSize: 13, fontWeight: 600, color: isDark ? '#f0f0f0' : '#111111', marginBottom: 4 }}>Legal Disclaimer</p>
                                        <p style={{ fontSize: 12, color: isDark ? 'rgba(240,240,240,0.48)' : 'rgba(0,0,0,0.5)', lineHeight: 1.6 }}>
                                            This AI provides general legal information, not legal advice. Always consult with a qualified legal professional for specific matters.
                                        </p>
                                    </div>
                                </div>

                            </div>
                        </div>
                    ) : (
                        /* ── Chat Messages ── */
                        <ScrollArea style={{ flex: 1, padding: '24px 24px 0' }} ref={scrollRef}>
                            <div style={{ maxWidth: 760, margin: '0 auto', paddingBottom: 12, display: 'flex', flexDirection: 'column', gap: 20 }}>
                                {messages.map(m => (
                                    <div key={m.id} style={{ display: 'flex', gap: 12, justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', alignItems: 'flex-end' }}>
                                        {m.role === 'assistant' && (
                                            <div className="avatar-ai"><Bot size={16} style={{ color: isDark ? '#ffffff' : '#333333' }} /></div>
                                        )}
                                        <div className={m.role === 'user' ? 'msg-user' : 'msg-ai'}>
                                            {m.role === 'assistant'
                                                ? <div style={{ fontSize: 14, lineHeight: 1.7, color: '#f0f0f0' }}><AIMessageContent content={m.content || ''} /></div>
                                                : <div style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{m.content}</div>
                                            }
                                            <p style={{ fontSize: 10, marginTop: 6, opacity: 0.5, textAlign: 'right' }}>
                                                {format(m.timestamp || new Date(), 'HH:mm')}
                                            </p>
                                        </div>
                                        {m.role === 'user' && (
                                            <div className="avatar-user"><User size={15} style={{ color: '#080808' }} /></div>
                                        )}
                                    </div>
                                ))}

                                {/* Typing indicator */}
                                {isTyping && messages[messages.length - 1]?.role !== 'assistant' && (
                                    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end' }}>
                                        <div className="avatar-ai"><Bot size={16} style={{ color: isDark ? '#ffffff' : '#333333' }} /></div>
                                        <div className="msg-ai" style={{ padding: '14px 18px' }}>
                                            <div style={{ display: 'flex', gap: 5 }}>
                                                <div className="dot" /><div className="dot" /><div className="dot" />
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </ScrollArea>
                    )}

                    {/* ── Input Bar ── */}
                    <div style={{ padding: isMobile ? '12px 12px 16px' : '16px 24px 20px', flexShrink: 0, background: isDark ? 'rgba(10,10,15,0.6)' : 'rgba(245,245,245,0.95)', backdropFilter: 'blur(20px)', borderTop: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(0,0,0,0.07)' }}>
                        <div style={{ maxWidth: 760, margin: '0 auto' }}>
                            <div className="premium-input-wrap" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px' }}>
                                <input
                                    ref={inputRef}
                                    className="premium-input"
                                    placeholder="Ask about Indian law sections, case procedures, or legal provisions..."
                                    value={inputValue}
                                    onChange={e => setInputValue(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
                                    disabled={isTyping}
                                />
                                <button
                                    className="gold-btn"
                                    onClick={() => handleSend()}
                                    disabled={!inputValue.trim() || isTyping}
                                    style={{ width: 38, height: 38, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                                >
                                    {isTyping ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite', color: '#080808' }} /> : <Send size={14} />}
                                </button>
                            </div>
                            <p style={{ textAlign: 'center', fontSize: 11, color: isDark ? 'rgba(240,240,240,0.2)' : 'rgba(0,0,0,0.3)', marginTop: 8, display: isMobile ? 'none' : 'block' }}>
                                Legal Nexus AI · Powered by Indian Legal Knowledge Base · Not a substitute for professional legal advice
                            </p>
                        </div>
                    </div>

                </div>{/* /main */}
            </div>
        </>
    );
}
