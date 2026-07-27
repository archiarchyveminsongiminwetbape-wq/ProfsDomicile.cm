import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MessageSquare, Send, ArrowLeft, Search, Circle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { createNotification } from '../lib/notifications';
import { Avatar } from '../components/ui/Avatar';
import { Card, EmptyState, Spinner } from '../components/ui/Misc';
import { Button } from '../components/ui/Button';
import { timeAgo, formatTime } from '../lib/constants';
import type { Conversation, Message, Profile } from '../lib/types';

type ConversationWithOther = Conversation & { other?: Profile; unread: number; lastMessage?: string; lastMessageAt?: string };

export function MessagesPage() {
  const { session: profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const teacherParam = params.get('teacher');

  const [conversations, setConversations] = useState<ConversationWithOther[]>([]);
  const [activeConv, setActiveConv] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const activeConvRef = useRef<string | null>(null);

  // Keep ref in sync
  useEffect(() => { activeConvRef.current = activeConv; }, [activeConv]);

  const loadConversations = useCallback(async () => {
    if (!profile) return;
    const col = profile.role === 'teacher' ? 'teacher_id' : 'parent_id';
    const { data } = await supabase
      .from('conversations')
      .select(`*,
        parent:profiles!conversations_parent_id_fkey(id, email, full_name, phone, city, avatar_url, role),
        teacher:profiles!conversations_teacher_id_fkey(id, email, full_name, phone, city, avatar_url, role),
        messages(id, content, created_at)`)
      .eq(col, profile.user_id)
      .order('updated_at', { ascending: false });

    const list = (data as any[]) ?? [];
    const withOther: ConversationWithOther[] = list.map((c) => {
      const msgs = (c.messages as Message[]) ?? [];
      const last = msgs[msgs.length - 1];
      return {
        ...c,
        other: profile.role === 'teacher' ? c.parent : c.teacher,
        unread: profile.role === 'teacher' ? (c.teacher_unread ?? 0) : (c.parent_unread ?? 0),
        lastMessage: last ? last.content : '',
        lastMessageAt: last ? last.created_at : c.updated_at,
      };
    });
    setConversations(withOther);
    setLoading(false);
    return withOther;
  }, [profile]);

  // Initial load
  useEffect(() => {
    if (authLoading) return;
    if (!profile) { navigate('/auth?mode=signin'); return; }
    (async () => {
      const list = await loadConversations();

      // If teacher param, create or open conversation
      if (teacherParam && profile.role === 'parent' && list) {
        const existing = list.find((c) => c.teacher_id === teacherParam);
        if (existing) {
          setActiveConv(existing.id);
        } else {
          const { data: newConv } = await supabase
            .from('conversations')
            .insert({ parent_id: profile.user_id, teacher_id: teacherParam })
            .select('*, parent:profiles!conversations_parent_id_fkey(*), teacher:profiles!conversations_teacher_id_fkey(*)')
            .maybeSingle();
          if (newConv) {
            const newEntry: ConversationWithOther = {
              ...newConv,
              other: newConv.teacher,
              unread: 0,
            };
            setConversations((prev) => [newEntry, ...prev]);
            setActiveConv(newConv.id);
          }
        }
      } else if (list && list.length > 0) {
        setActiveConv(list[0].id);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, authLoading]);

  // Subscribe to ALL new messages for this user's conversations (not just active)
  useEffect(() => {
    if (!profile) return;

    const channel = supabase
      .channel('all-messages')
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const msg = payload.new as Message;
          // Reload conversations to update unread counts + ordering
          loadConversations();
          // If this message belongs to the active conversation, append it
          if (msg.conversation_id === activeConvRef.current) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === msg.id)) return prev;
              return [...prev, msg];
            });
          }
        }
      )
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'conversations' },
        () => { loadConversations(); }
      )
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'conversations' },
        () => { loadConversations(); }
      )
      .subscribe();

    // Polling fallback every 10s (in case realtime fails)
    const pollInterval = setInterval(() => { loadConversations(); }, 10000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, loadConversations]);

  // Load messages when active conversation changes
  useEffect(() => {
    if (!activeConv) return;
    loadMessages(activeConv);

    // Reset unread count for this conversation
    if (profile) {
      supabase.rpc('reset_unread', { p_conv_id: activeConv, p_user_id: profile.user_id });
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConv ? { ...c, unread: 0 } : c))
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConv, profile]);

  async function loadMessages(convId: string) {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', convId)
      .order('created_at', { ascending: true });
    setMessages((data as Message[]) ?? []);
  }

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function send() {
    if (!text.trim() || !activeConv || !profile) return;
    setSending(true);
    const content = text.trim();
    setText('');
    const { data } = await supabase
      .from('messages')
      .insert({ conversation_id: activeConv, sender_id: profile.user_id, content })
      .select('*')
      .maybeSingle();
    if (data) {
      setMessages((prev) => {
        if (prev.some((m) => m.id === data.id)) return prev;
        return [...prev, data as Message];
      });
      // Notify the other party
      const conv = conversations.find((c) => c.id === activeConv);
      const otherId = conv?.other?.id;
      if (otherId) {
        await createNotification(otherId, 'message', 'Nouveau message', `${profile.full_name}: ${content.slice(0, 60)}`, '/messages');
      }
    }
    // Reload conversations to update ordering
    loadConversations();
    setSending(false);
  }

  if (authLoading || loading) {
    return <div className="flex items-center justify-center py-20"><Spinner className="h-8 w-8 text-brand-600" /></div>;
  }
  if (!profile) return null;

  const active = conversations.find((c) => c.id === activeConv);
  const filteredConversations = searchQuery.trim()
    ? conversations.filter((c) =>
        c.other?.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.other?.email?.toLowerCase().includes(searchQuery.toLowerCase()))
    : conversations;

  const totalUnread = conversations.reduce((sum, c) => sum + c.unread, 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <div className="flex items-center gap-3 mb-4">
        <h1 className="text-2xl font-extrabold text-ink-900 font-display">Messages</h1>
        {totalUnread > 0 && (
          <span className="h-6 min-w-6 px-2 rounded-full bg-brand-600 text-white text-xs font-bold flex items-center justify-center">
            {totalUnread}
          </span>
        )}
      </div>
      <Card className="overflow-hidden h-[calc(100vh-220px)] min-h-[480px] flex">
        {/* Conversation list */}
        <div className={`w-full sm:w-80 border-r border-ink-100 flex flex-col ${activeConv ? 'hidden sm:flex' : 'flex'}`}>
          <div className="p-3 border-b border-ink-100">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher…"
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-ink-50 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {filteredConversations.length === 0 ? (
              <EmptyState icon={<MessageSquare className="h-6 w-6" />} title="Aucune conversation" description="Démarrez une conversation depuis le profil d'un répétiteur." />
            ) : (
              filteredConversations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveConv(c.id)}
                  className={`w-full flex items-center gap-3 p-3 text-left transition-colors border-b border-ink-50 relative
                    ${activeConv === c.id ? 'bg-brand-50' : 'hover:bg-ink-50'}`}
                >
                  <Avatar name={c.other?.full_name} url={c.other?.avatar_url} size="md" />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm truncate ${c.unread > 0 ? 'font-bold text-ink-900' : 'font-semibold text-ink-800'}`}>
                      {c.other?.full_name ?? '—'}
                    </p>
                    <p className="text-xs text-ink-500 truncate">
                      {c.lastMessage ?? 'Aucun message pour le moment'}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-xs text-ink-400">{timeAgo(c.lastMessageAt ?? c.updated_at)}</span>
                    {c.unread > 0 && (
                      <span className="h-5 min-w-5 px-1.5 rounded-full bg-brand-600 text-white text-[10px] font-bold flex items-center justify-center">
                        {c.unread}
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Chat area */}
        <div className={`flex-1 flex flex-col ${activeConv ? 'flex' : 'hidden sm:flex'}`}>
          {active ? (
            <>
              <div className="p-3 border-b border-ink-100 flex items-center gap-3">
                <button className="sm:hidden h-9 w-9 rounded-lg flex items-center justify-center text-ink-600 hover:bg-ink-100" onClick={() => setActiveConv(null)}>
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <Avatar name={active.other?.full_name} url={active.other?.avatar_url} size="sm" />
                <div>
                  <p className="font-semibold text-ink-900 text-sm">{active.other?.full_name}</p>
                  <p className="text-xs text-ink-500">{active.other?.email}</p>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-ink-50/30">
                {messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full text-center">
                    <div>
                      <MessageSquare className="h-10 w-10 text-ink-300 mx-auto mb-2" />
                      <p className="text-sm text-ink-500">Démarrez la conversation — envoyez votre premier message.</p>
                    </div>
                  </div>
                ) : (
                  messages.map((m) => {
                    const mine = m.sender_id === profile.user_id;
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                        <div className={`max-w-[75%] px-3.5 py-2 rounded-2xl text-sm ${
                          mine ? 'bg-brand-600 text-white rounded-br-sm' : 'bg-white border border-ink-100 text-ink-800 rounded-bl-sm'
                        }`}>
                          <p className="whitespace-pre-wrap break-words">{m.content}</p>
                          <p className={`text-[10px] mt-1 ${mine ? 'text-brand-100' : 'text-ink-400'}`}>{formatTime(m.created_at)}</p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>
              <div className="p-3 border-t border-ink-100 flex items-center gap-2">
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), send())}
                  placeholder="Écrivez votre message…"
                  className="flex-1 h-11 px-4 rounded-xl bg-ink-50 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                />
                <Button onClick={send} loading={sending} leftIcon={<Send className="h-4 w-4" />} className="shrink-0">
                  <span className="hidden sm:inline">Envoyer</span>
                </Button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <EmptyState icon={<MessageSquare className="h-6 w-6" />} title="Sélectionnez une conversation" description="Choisissez une conversation à gauche pour afficher les messages." />
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
