import { useCallback, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { KernelSnapshot } from '../server/types';
import { AuthPage } from './components/AuthPage';
import { ConnectAgentView } from './components/ConnectAgentView';
import type { ConsoleView } from './components/ConsoleSidebar';
import { DeviceLinkPage } from './components/DeviceLinkPage';
import { LandingPage } from './components/LandingPage';
import { MonitoringConsole } from './components/MonitoringConsole';
import { SafetyRulesView } from './components/SafetyRulesView';
import { SettingsView } from './components/SettingsView';
import { useRewindStore, type AppMode } from './store/useRewindStore';
import { generateRandomDeviceCode, parseAppRoute } from './utils/rewindRouting';

function routeToPath(mode: AppMode, clientKey?: string, deviceCode?: string): string {
  if (mode === 'console') return '/app';
  if (mode === 'login') return '/login';
  if (mode === 'signup') return '/signup';
  if (mode === 'link') {
    const c = encodeURIComponent(clientKey || 'claude-code');
    const code = encodeURIComponent(deviceCode || 'RW-8492');
    return `/link?client=${c}&device_code=${code}`;
  }
  return '/';
}

export default function App() {
  const mode = useRewindStore((s) => s.mode);
  const activeConsoleView = useRewindStore((s) => s.activeConsoleView);
  const linkClientKey = useRewindStore((s) => s.linkClientKey);
  const linkDeviceCode = useRewindStore((s) => s.linkDeviceCode);
  const sessions = useRewindStore((s) => s.sessions);
  const liveSnapshot = useRewindStore((s) => s.liveSnapshot);
  const activeSessionId = useRewindStore((s) => s.activeSessionId);
  const selectedTxBySession = useRewindStore((s) => s.selectedTxBySession);
  const rules = useRewindStore((s) => s.rules);
  const selectedClient = useRewindStore((s) => s.selectedClient);
  const user = useRewindStore((s) => s.user);
  const devices = useRewindStore((s) => s.devices);

  const setMode = useRewindStore((s) => s.setMode);
  const setActiveConsoleView = useRewindStore((s) => s.setActiveConsoleView);
  const setActiveSessionId = useRewindStore((s) => s.setActiveSessionId);
  const selectTransaction = useRewindStore((s) => s.selectTransaction);
  const setLiveSnapshot = useRewindStore((s) => s.setLiveSnapshot);
  const simulateRogueAgent = useRewindStore((s) => s.simulateRogueAgent);
  const resetActiveSession = useRewindStore((s) => s.resetActiveSession);
  const toggleRule = useRewindStore((s) => s.toggleRule);
  const setSelectedClient = useRewindStore((s) => s.setSelectedClient);
  const setAuthSession = useRewindStore((s) => s.setAuthSession);
  const getAllSessions = useRewindStore((s) => s.getAllSessions);

  // Sync URL into Zustand mode
  useEffect(() => {
    const applyCurrentUrl = () => {
      const parsed = parseAppRoute(window.location.pathname, window.location.search);
      if (parsed.page === 'link') {
        setMode('link', { clientKey: parsed.clientKey, deviceCode: parsed.deviceCode });
      } else {
        setMode(parsed.page);
      }
    };
    applyCurrentUrl();
    window.addEventListener('popstate', applyCurrentUrl);
    return () => window.removeEventListener('popstate', applyCurrentUrl);
  }, [setMode]);

  const navigate = useCallback(
    (nextMode: AppMode, opts?: { clientKey?: string; deviceCode?: string }) => {
      const targetPath = routeToPath(nextMode, opts?.clientKey, opts?.deviceCode);
      if (`${window.location.pathname}${window.location.search}` !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      if (nextMode === 'landing') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      setMode(nextMode, opts);
    },
    [setMode],
  );

  // Hydrate auth session & linked MCP devices
  useEffect(() => {
    let active = true;
    fetch('/api/auth/session')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setAuthSession(data.user ?? null, Array.isArray(data.devices) ? data.devices : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [setAuthSession]);

  // Subscribe to live Express SSE runtime stream
  useEffect(() => {
    const es = new EventSource('/api/events');
    const handleSnapshot = (event: MessageEvent) => {
      try {
        const parsed = JSON.parse(event.data) as KernelSnapshot;
        if (parsed && Array.isArray(parsed.checkpoints)) {
          setLiveSnapshot(parsed);
        }
      } catch {
        // Ignore non-JSON SSE heartbeats
      }
    };
    es.addEventListener('snapshot', handleSnapshot as EventListener);
    es.onmessage = handleSnapshot;
    return () => {
      es.close();
    };
  }, [setLiveSnapshot]);

  const allSessions = useMemo(() => {
    void sessions;
    void liveSnapshot;
    return getAllSessions();
  }, [sessions, liveSnapshot, getAllSessions]);

  const activeSession = useMemo(() => {
    return allSessions.find((s) => s.id === activeSessionId) ?? allSessions[0];
  }, [allSessions, activeSessionId]);

  const selectedTxId = useMemo(() => {
    const stored = selectedTxBySession[activeSession.id];
    if (stored && activeSession.transactions.some((t) => t.id === stored)) {
      return stored;
    }
    return activeSession.transactions[activeSession.transactions.length - 1]?.id ?? '';
  }, [activeSession, selectedTxBySession]);

  // Left/Right & J/K checkpoint keyboard navigation inside Console Timeline
  useEffect(() => {
    if (mode !== 'console' || activeConsoleView !== 'timeline') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const idx = activeSession.transactions.findIndex((t) => t.id === selectedTxId);
      if (idx < 0) return;

      if (e.key === 'j' || e.key === 'ArrowRight') {
        const next =
          activeSession.transactions[Math.min(activeSession.transactions.length - 1, idx + 1)];
        if (next && next.id !== selectedTxId) {
          e.preventDefault();
          selectTransaction(next.id);
        }
      } else if (e.key === 'k' || e.key === 'ArrowLeft') {
        const prev = activeSession.transactions[Math.max(0, idx - 1)];
        if (prev && prev.id !== selectedTxId) {
          e.preventDefault();
          selectTransaction(prev.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, activeConsoleView, activeSession.transactions, selectedTxId, selectTransaction]);

  // Auth & Device API handlers
  const handleEmailLogin = useCallback(
    async (email: string, password: string) => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'email', email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to sign in.');
      setAuthSession(data.user ?? null, Array.isArray(data.devices) ? data.devices : []);
    },
    [setAuthSession],
  );

  const handleEmailSignup = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to create account.');
      setAuthSession(data.user ?? null, Array.isArray(data.devices) ? data.devices : []);
    },
    [setAuthSession],
  );

  const handleProviderLogin = useCallback(
    async (provider: 'github' | 'google') => {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to sign in.');
      setAuthSession(data.user ?? null, Array.isArray(data.devices) ? data.devices : []);
    },
    [setAuthSession],
  );

  const handleSignOut = useCallback(async () => {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    setAuthSession(null, Array.isArray(data.devices) ? data.devices : devices);
  }, [devices, setAuthSession]);

  const handleAuthorizeDevice = useCallback(
    async (params: {
      clientKey: string;
      clientLabel: string;
      machineName: string;
      deviceCode: string;
    }) => {
      const res = await fetch('/api/devices/authorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to authorize MCP device.');
      setAuthSession(
        data.user ?? user,
        Array.isArray(data.devices) ? data.devices : devices,
      );
    },
    [user, devices, setAuthSession],
  );

  const handleRevokeDevice = useCallback(
    async (deviceId: string) => {
      const res = await fetch(`/api/devices/${encodeURIComponent(deviceId)}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.devices)) {
        setAuthSession(user, data.devices);
      } else {
        setAuthSession(
          user,
          devices.filter((d) => d.id !== deviceId),
        );
      }
    },
    [user, devices, setAuthSession],
  );

  const handleClearLocalSnapshots = useCallback(async () => {
    await fetch('/api/reset', { method: 'POST' }).catch(() => {});
    resetActiveSession();
  }, [resetActiveSession]);

  const consoleNavItems: Array<{ id: ConsoleView; label: string }> = [
    { id: 'timeline', label: 'Timeline' },
    { id: 'connect', label: 'Connect MCP' },
    { id: 'rules', label: 'Safety Rules' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className="min-h-screen w-full bg-[#050505] text-[#FAFAFA] relative">
      <AnimatePresence mode="wait">
        {mode === 'landing' && (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            <LandingPage
              onLaunchConsole={(initialView = 'timeline') => {
                setActiveConsoleView(initialView);
                navigate('console');
              }}
              onOpenAuth={(authMode) => navigate(authMode)}
              userEmail={user?.email ?? null}
            />
          </motion.div>
        )}

        {(mode === 'login' || mode === 'signup') && (
          <motion.div
            key="auth"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="min-h-screen w-full"
          >
            <AuthPage
              initialMode={mode}
              onEmailLogin={async (email, password) => {
                await handleEmailLogin(email, password);
                setActiveConsoleView('timeline');
                navigate('console');
              }}
              onEmailSignup={async (name, email, password) => {
                await handleEmailSignup(name, email, password);
                setActiveConsoleView('timeline');
                navigate('console');
              }}
              onProviderLogin={async (provider) => {
                await handleProviderLogin(provider);
                setActiveConsoleView('timeline');
                navigate('console');
              }}
              onSwitchMode={(next) => navigate(next)}
              onGoHome={() => navigate('landing')}
            />
          </motion.div>
        )}

        {mode === 'link' && (
          <motion.div
            key="link"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="min-h-screen w-full"
          >
            <DeviceLinkPage
              user={user}
              clientKey={linkClientKey}
              deviceCode={linkDeviceCode}
              onEmailLogin={handleEmailLogin}
              onEmailSignup={handleEmailSignup}
              onProviderLogin={handleProviderLogin}
              onAuthorizeDevice={handleAuthorizeDevice}
              onOpenConsole={() => {
                setActiveConsoleView('timeline');
                navigate('console');
              }}
              onOpenSettings={() => {
                setActiveConsoleView('settings');
                navigate('console');
              }}
              onGoHome={() => navigate('landing')}
            />
          </motion.div>
        )}

        {mode === 'console' && (
          <motion.div
            key="console"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="h-screen w-full overflow-hidden flex flex-col bg-[#050505]"
          >
            {/* Minimal Console Top Header */}
            <header className="h-14 shrink-0 px-6 sm:px-8 border-b border-white/[0.08] bg-[#050505]/90 backdrop-blur-md flex items-center justify-between gap-6 z-40">
              <div className="flex items-center gap-6 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('landing')}
                  className="font-display text-[15px] font-bold tracking-[-0.02em] text-[#FAFAFA] hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  ← Rewind
                </button>

                <nav
                  aria-label="Console views"
                  className="flex items-center gap-5 text-[13px] font-medium"
                >
                  {consoleNavItems.map((item) => {
                    const active = activeConsoleView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveConsoleView(item.id)}
                        className={`transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'text-[#FAFAFA] font-semibold'
                            : 'text-[#71717A] hover:text-[#FAFAFA]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Session Switcher + Account */}
              <div className="hidden md:flex items-center gap-4 font-mono text-[11px]">
                <div className="flex items-center gap-1.5">
                  {allSessions.map((sess) => {
                    const active = sess.id === activeSession.id;
                    return (
                      <button
                        key={sess.id}
                        type="button"
                        onClick={() => setActiveSessionId(sess.id)}
                        className={`px-2.5 py-1 border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'border-white/35 text-[#FAFAFA] bg-white/[0.06]'
                            : 'border-white/[0.08] text-[#71717A] hover:text-[#FAFAFA]'
                        }`}
                      >
                        {sess.label}
                      </button>
                    );
                  })}
                </div>

                {user ? (
                  <button
                    type="button"
                    onClick={() => setActiveConsoleView('settings')}
                    className="text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {user.email}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('login')}
                    className="px-3 py-1 border border-white/[0.14] hover:border-white/35 text-[#FAFAFA] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Sign In
                  </button>
                )}
              </div>
            </header>

            {/* Active Console View */}
            <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {activeConsoleView === 'timeline' && (
                <MonitoringConsole session={activeSession} selectedTxId={selectedTxId} />
              )}

              {activeConsoleView === 'connect' && (
                <div className="flex-1 min-h-0 overflow-y-auto bg-[#050505]">
                  <ConnectAgentView
                    selectedClient={selectedClient}
                    onSelectClient={setSelectedClient}
                    onOpenDeviceLinkFlow={(clientKey, deviceCode) =>
                      navigate('link', { clientKey, deviceCode })
                    }
                    onSimulateSelfHealingRun={() => {
                      setActiveConsoleView('timeline');
                      simulateRogueAgent();
                    }}
                  />
                </div>
              )}

              {activeConsoleView === 'rules' && (
                <div className="flex-1 min-h-0 overflow-y-auto bg-[#050505]">
                  <SafetyRulesView rules={rules} onToggleRule={toggleRule} />
                </div>
              )}

              {activeConsoleView === 'settings' && (
                <div className="flex-1 min-h-0 overflow-y-auto bg-[#050505]">
                  <SettingsView
                    user={user}
                    devices={devices}
                    onSignOut={handleSignOut}
                    onOpenLogin={() => navigate('login')}
                    onRevokeDevice={handleRevokeDevice}
                    onLinkNewDevice={() =>
                      navigate('link', {
                        clientKey: 'cursor',
                        deviceCode: generateRandomDeviceCode(),
                      })
                    }
                    onClearLocalSnapshots={handleClearLocalSnapshots}
                  />
                </div>
              )}
            </main>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
