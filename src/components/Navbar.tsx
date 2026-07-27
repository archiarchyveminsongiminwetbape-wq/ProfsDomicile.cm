import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, GraduationCap, LogOut, User as UserIcon, LayoutDashboard, Calendar, MessageSquare, Search, Bell, CheckCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { fetchNotifications, markNotificationRead, markAllNotificationsRead, fetchUnreadCount } from '../lib/notifications';
import type { AppNotification } from '../lib/types';

export function Navbar() {
  const { session: profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifUnread, setNotifUnread] = useState(0);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const notifRef = useRef<HTMLDivElement>(null);

  // Fetch unread message count
  useEffect(() => {
    if (!profile) { setUnreadCount(0); return; }
    const col = profile.role === 'teacher' ? 'teacher_unread' : 'parent_unread';
    const eqCol = profile.role === 'teacher' ? 'teacher_id' : 'parent_id';

    async function fetchUnread() {
      const { data } = await supabase
        .from('conversations')
        .select(col)
        .eq(eqCol, profile!.user_id);
      const total = (data as Record<string, unknown>[])?.reduce((s, c) => s + ((c[col] as number) ?? 0), 0) ?? 0;
      setUnreadCount(total);
    }

    fetchUnread();

    const channel = supabase
      .channel('navbar-unread')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'conversations' },
        () => { fetchUnread(); }
      )
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        () => { fetchUnread(); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [profile]);

  // Fetch notifications
  useEffect(() => {
    if (!profile) { setNotifUnread(0); setNotifications([]); return; }

    async function load() {
      const [notifs, count] = await Promise.all([
        fetchNotifications(profile!.user_id),
        fetchUnreadCount(profile!.user_id),
      ]);
      setNotifications(notifs);
      setNotifUnread(count);
    }

    load();

    const channel = supabase
      .channel('navbar-notifs')
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        () => { load(); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [profile]);

  // Close notif dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  async function handleNotifClick(n: AppNotification) {
    await markNotificationRead(n.id);
    setNotifications((prev) => prev.map((x) => x.id === n.id ? { ...x, is_read: true } : x));
    setNotifUnread((c) => Math.max(0, c - 1));
    if (n.link) navigate(n.link);
    setNotifOpen(false);
  }

  async function handleMarkAllRead() {
    if (!profile) return;
    await markAllNotificationsRead(profile.user_id);
    setNotifications((prev) => prev.map((x) => ({ ...x, is_read: true })));
    setNotifUnread(0);
  }

  const links = [
    { to: '/', label: 'Accueil' },
    { to: '/search', label: 'Trouver un prof' },
    { to: '/how-it-works', label: 'Comment ça marche' },
    { to: '/faq', label: 'FAQ' },
  ];

  return (
    <header className="sticky top-0 z-40 glass border-b border-ink-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="h-9 w-9 rounded-xl bg-brand-600 flex items-center justify-center shadow-sm shadow-brand-600/30">
            <GraduationCap className="h-5 w-5 text-white" />
          </div>
          <div className="font-display font-extrabold text-lg text-ink-900 tracking-tight">
            Profs<span className="text-brand-600">Domicile</span>
            <span className="text-ink-400 font-medium text-sm">.cm</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="px-3.5 py-2 rounded-lg text-sm font-medium text-ink-700 hover:text-ink-900 hover:bg-ink-100/70 transition-colors"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {profile && (
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative h-10 w-10 rounded-lg flex items-center justify-center text-ink-600 hover:bg-ink-100 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {notifUnread > 0 && (
                  <span className="absolute top-1 right-1 h-4 min-w-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {notifUnread > 9 ? '9+' : notifUnread}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-card border border-ink-100 z-50 animate-scale-in origin-top-right max-h-96 overflow-hidden flex flex-col">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-ink-100">
                    <span className="font-semibold text-sm text-ink-900">Notifications</span>
                    {notifUnread > 0 && (
                      <button onClick={handleMarkAllRead} className="text-xs text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1">
                        <CheckCheck className="h-3.5 w-3.5" /> Tout marquer lu
                      </button>
                    )}
                  </div>
                  <div className="overflow-y-auto flex-1">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center text-sm text-ink-500">
                        <Bell className="h-8 w-8 mx-auto mb-2 text-ink-300" />
                        Aucune notification
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => handleNotifClick(n)}
                          className={`w-full text-left px-4 py-3 border-b border-ink-50 hover:bg-ink-50 transition-colors ${!n.is_read ? 'bg-brand-50/50' : ''}`}
                        >
                          <div className="flex items-start gap-2">
                            {!n.is_read && <span className="mt-1.5 h-2 w-2 rounded-full bg-brand-600 shrink-0" />}
                            <div className={n.is_read ? 'pl-4' : ''}>
                              <p className="text-sm font-medium text-ink-900">{n.title}</p>
                              {n.body && <p className="text-xs text-ink-500 mt-0.5 line-clamp-2">{n.body}</p>}
                              <p className="text-[10px] text-ink-400 mt-1">{new Date(n.created_at).toLocaleString('fr-FR')}</p>
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
          {profile ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-ink-100 transition-colors"
              >
                <Avatar name={profile.full_name} url={profile.avatar_url} size="sm" />
                <span className="hidden sm:block text-sm font-semibold text-ink-800 max-w-[120px] truncate">
                  {profile.full_name?.split(' ')[0]}
                </span>
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-card border border-ink-100 py-1.5 z-20 animate-scale-in origin-top-right">
                    <div className="px-3.5 py-2.5 border-b border-ink-100">
                      <p className="text-sm font-semibold text-ink-900 truncate">{profile.full_name}</p>
                      <p className="text-xs text-ink-500 truncate">{profile.email}</p>
                    </div>
                    <MenuItem icon={<LayoutDashboard className="h-4 w-4" />} onClick={() => { setMenuOpen(false); navigate('/dashboard'); }}>
                      Tableau de bord
                    </MenuItem>
                    {profile.role === 'parent' && (
                      <MenuItem icon={<Search className="h-4 w-4" />} onClick={() => { setMenuOpen(false); navigate('/search'); }}>
                        Rechercher un prof
                      </MenuItem>
                    )}
                    {profile.role === 'teacher' && (
                      <MenuItem icon={<Calendar className="h-4 w-4" />} onClick={() => { setMenuOpen(false); navigate('/dashboard?tab=availability'); }}>
                        Mes disponibilités
                      </MenuItem>
                    )}
                    <MenuItem icon={<MessageSquare className="h-4 w-4" />} onClick={() => { setMenuOpen(false); navigate('/messages'); }}>
                      Messages
                      {unreadCount > 0 && (
                        <span className="ml-auto h-5 min-w-5 px-1.5 rounded-full bg-brand-600 text-white text-[10px] font-bold flex items-center justify-center">
                          {unreadCount}
                        </span>
                      )}
                    </MenuItem>
                    {profile.role === 'admin' && (
                      <MenuItem icon={<LayoutDashboard className="h-4 w-4" />} onClick={() => { setMenuOpen(false); navigate('/admin'); }}>
                        Espace Admin
                      </MenuItem>
                    )}
                    <div className="my-1 border-t border-ink-100" />
                    <MenuItem icon={<LogOut className="h-4 w-4 text-red-600" />} onClick={() => { setMenuOpen(false); signOut(); navigate('/'); }} danger>
                      Déconnexion
                    </MenuItem>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate('/auth?mode=signin')} className="hidden sm:inline-flex">
                Connexion
              </Button>
              <Button size="sm" onClick={() => navigate('/auth?mode=signup')}>
                S'inscrire
              </Button>
            </>
          )}
          <button
            className="md:hidden h-10 w-10 rounded-lg flex items-center justify-center text-ink-700 hover:bg-ink-100"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-ink-100 bg-white animate-fade-in">
          <nav className="px-4 py-3 flex flex-col gap-1">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-ink-700 hover:bg-ink-100"
              >
                {l.label}
              </Link>
            ))}
            {!profile && (
              <Button variant="outline" size="sm" fullWidth onClick={() => { setMobileOpen(false); navigate('/auth?mode=signin'); }}>
                <UserIcon className="h-4 w-4" /> Connexion
              </Button>
            )}
            {profile && (
              <Button variant="ghost" size="sm" fullWidth onClick={() => { setMobileOpen(false); signOut(); navigate('/'); }}>
                Déconnexion
              </Button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

function MenuItem({ icon, children, onClick, danger }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-sm font-medium rounded-lg transition-colors text-left
        ${danger ? 'text-red-600 hover:bg-red-50' : 'text-ink-700 hover:bg-ink-100'}`}
    >
      {icon}
      {children}
    </button>
  );
}
