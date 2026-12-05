import { useState, type FormEvent } from 'react';
import { ArrowLeft, Github } from 'lucide-react';

interface AuthPageProps {
  initialMode: 'login' | 'signup';
  linkBanner?: {
    clientLabel: string;
    deviceCode: string;
  } | null;
  onEmailLogin: (email: string, password: string) => Promise<void>;
  onEmailSignup: (name: string, email: string, password: string) => Promise<void>;
  onProviderLogin: (provider: 'github' | 'google') => Promise<void>;
  onSwitchMode: (mode: 'login' | 'signup') => void;
  onGoHome: () => void;
}

export function AuthPage({
  initialMode,
  linkBanner,
  onEmailLogin,
  onEmailSignup,
  onProviderLogin,
  onSwitchMode,
  onGoHome,
}: AuthPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('alex@rewind.dev');
  const [password, setPassword] = useState('rewind-dev-2026');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isSignup = initialMode === 'signup';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isSignup) {
        await onEmailSignup(name || 'Developer', email, password);
      } else {
        await onEmailLogin(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProvider = async (provider: 'github' | 'google') => {
    setError(null);
    setSubmitting(true);
    try {
      await onProviderLogin(provider);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-screen overflow-y-auto bg-[#09090B] text-[#FAFAFA] flex flex-col">
      <div className="h-[56px] px-6 border-b border-[#222227] flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2 text-[14px] text-[#8E8E98] hover:text-[#FAFAFA] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Rewind</span>
        </button>

        <span className="font-mono text-[12px] text-[#8E8E98]">localhost:4040</span>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-4">
          {/* MCP Device Link Handshake Banner (when triggered from /link) */}
          {linkBanner && (
            <div className="p-4 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/[0.06] space-y-1">
              <div className="text-[14px] font-semibold text-[#FAFAFA]">
                Link {linkBanner.clientLabel} MCP to Rewind
              </div>
              <p className="text-[13px] text-[#D4D4D8] leading-relaxed">
                Sign in to authorize device code{' '}
                <code className="font-mono text-[#F59E0B] font-semibold">
                  {linkBanner.deviceCode}
                </code>{' '}
                and start monitoring your agent.
              </p>
            </div>
          )}

          {/* Centered Auth Card */}
          <div className="bg-[#111114] border border-[#222227] rounded-lg p-7 space-y-6">
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-md bg-[#16161A] border border-[#2A2A32] flex items-center justify-center font-mono text-[13px] font-semibold text-[#F59E0B]">
                RW
              </div>
              <h1 className="text-[20px] font-semibold text-[#FAFAFA] tracking-[-0.015em]">
                {isSignup ? 'Create your Rewind account' : 'Sign in to Rewind'}
              </h1>
              <p className="text-[14px] text-[#8E8E98]">
                {isSignup
                  ? 'Link your IDE agents and sync safety rules across workspaces.'
                  : 'Access your autonomous rewind console and linked MCP clients.'}
              </p>
            </div>

            {/* OAuth Provider Buttons */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleProvider('github')}
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-md bg-[#16161A] hover:bg-[#1E1E24] border border-[#2A2A32] text-[14px] font-medium text-[#FAFAFA] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Github className="w-4 h-4 text-[#D4D4D8] shrink-0" />
                <span>Continue with GitHub</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleProvider('google')}
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-md bg-[#16161A] hover:bg-[#1E1E24] border border-[#2A2A32] text-[14px] font-medium text-[#FAFAFA] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="font-mono text-[13px] font-semibold text-[#D4D4D8] shrink-0">
                  G
                </span>
                <span>Continue with Google</span>
              </button>
            </div>

            <div className="relative flex items-center">
              <div className="flex-1 border-t border-[#222227]" />
              <span className="px-3 text-[12px] font-mono text-[#6B7280]">OR EMAIL</span>
              <div className="flex-1 border-t border-[#222227]" />
            </div>

            {/* Email & Password Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {isSignup && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-name"
                    className="block text-[13px] font-medium text-[#D4D4D8]"
                  >
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full px-3.5 py-2.5 rounded-md bg-[#0E0E11] border border-[#242429] focus:border-[#F59E0B] focus:outline-none text-[14px] text-[#FAFAFA] placeholder:text-[#52525B]"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-email"
                  className="block text-[13px] font-medium text-[#D4D4D8]"
                >
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-3.5 py-2.5 rounded-md bg-[#0E0E11] border border-[#242429] focus:border-[#F59E0B] focus:outline-none text-[14px] text-[#FAFAFA] placeholder:text-[#52525B]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-password"
                  className="block text-[13px] font-medium text-[#D4D4D8]"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-md bg-[#0E0E11] border border-[#242429] focus:border-[#F59E0B] focus:outline-none text-[14px] text-[#FAFAFA] placeholder:text-[#52525B]"
                />
              </div>

              {error && (
                <div className="p-3 rounded-md border border-[#F59E0B]/50 bg-[#F59E0B]/[0.08] text-[13px] text-[#F59E0B]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-md bg-[#F59E0B] hover:bg-[#FBBF24] text-[#09090B] text-[14px] font-semibold transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Please wait...'
                  : isSignup
                    ? 'Create Account'
                    : 'Sign In'}
              </button>
            </form>

            {/* Toggle Sign In / Sign Up */}
            <div className="pt-2 border-t border-[#222227] text-center text-[13px] text-[#8E8E98]">
              {isSignup ? 'Already have a Rewind account?' : 'New to Rewind?'}{' '}
              <button
                type="button"
                onClick={() => onSwitchMode(isSignup ? 'login' : 'signup')}
                className="text-[#F59E0B] hover:underline font-medium cursor-pointer"
              >
                {isSignup ? 'Sign In' : 'Create Account'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
