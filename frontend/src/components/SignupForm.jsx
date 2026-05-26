import React, { startTransition, useEffect, useEffectEvent, useState } from 'react';
import PasswordInput from './PasswordInput';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000').replace(/\/$/, '');

const AUTH_MODES = {
  register: 'register',
  login: 'login',
};

const EMPTY_STRENGTH = {
  score: 0,
  warning: null,
  suggestions: [],
};

const modeContent = {
  register: {
    eyebrow: 'Create identity',
    title: 'Register a trusted operator',
    description: 'Passwords are scored live before they are hashed and stored in MongoDB.',
    buttonLabel: 'Register securely',
    passwordLabel: 'New password',
    passwordPlaceholder: 'Use a unique passphrase',
    autoComplete: 'new-password',
  },
  login: {
    eyebrow: 'Authenticate',
    title: 'Login with guarded access',
    description: 'Sign-in attempts are rate-limited, audited, and locked after repeated failures.',
    buttonLabel: 'Login securely',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    autoComplete: 'current-password',
  },
};

const normalizeStrengthPayload = (payload) => ({
  score: typeof payload?.score === 'number' ? payload.score : 0,
  warning: payload?.warning ?? null,
  suggestions: Array.isArray(payload?.suggestions) ? payload.suggestions : [],
});

const normalizeSessionPayload = (payload) => ({
  email: typeof payload?.email === 'string' ? payload.email : '',
  status: typeof payload?.status === 'string' ? payload.status : 'unknown',
  expiresAt: typeof payload?.expires_at === 'string' ? payload.expires_at : '',
});

const getErrorMessage = (payload, fallbackMessage) => {
  if (typeof payload?.detail === 'string' && payload.detail.trim()) {
    return payload.detail;
  }

  if (Array.isArray(payload?.detail) && payload.detail.length > 0) {
    return payload.detail.map((item) => item?.msg || 'Validation error').join(' ');
  }

  return fallbackMessage;
};

const formatExpiresAt = (value) => {
  if (!value) {
    return 'Unknown';
  }

  const parsedDate = new Date(value);
  if (Number.isNaN(parsedDate.getTime())) {
    return 'Unknown';
  }

  return parsedDate.toLocaleString();
};

const SignupForm = () => {
  const [mode, setMode] = useState(AUTH_MODES.register);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordStrength, setPasswordStrength] = useState(EMPTY_STRENGTH);
  const [session, setSession] = useState(null);
  const [isCheckingStrength, setIsCheckingStrength] = useState(false);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const isRegisterMode = mode === AUTH_MODES.register;
  const isAuthenticated = Boolean(session?.email);
  const activeMode = modeContent[mode];

  const syncSession = useEffectEvent(async (showLoader = false) => {
    if (showLoader) {
      setIsSessionLoading(true);
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/me`, {
        method: 'GET',
        credentials: 'include',
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        startTransition(() => {
          setSession(null);
        });
        return null;
      }

      const nextSession = normalizeSessionPayload(payload);
      if (!nextSession.email) {
        startTransition(() => {
          setSession(null);
        });
        return null;
      }

      startTransition(() => {
        setSession(nextSession);
        setEmail(nextSession.email);
        setMode(AUTH_MODES.login);
      });

      return nextSession;
    } catch (error) {
      startTransition(() => {
        setSession(null);
      });
      return null;
    } finally {
      setIsSessionLoading(false);
    }
  });

  useEffect(() => {
    void syncSession(true);
  }, []);

  useEffect(() => {
    if (!isRegisterMode || isAuthenticated) {
      setPasswordStrength(EMPTY_STRENGTH);
      setIsCheckingStrength(false);
      return;
    }

    if (!password) {
      setPasswordStrength(EMPTY_STRENGTH);
      setIsCheckingStrength(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setIsCheckingStrength(true);

      try {
        const response = await fetch(`${API_BASE_URL}/api/check-strength`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ password }),
          signal: controller.signal,
        });

        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          setPasswordStrength({
            ...EMPTY_STRENGTH,
            warning: getErrorMessage(payload, 'Unable to analyze password strength right now.'),
          });
          return;
        }

        startTransition(() => {
          setPasswordStrength(normalizeStrengthPayload(payload));
        });
      } catch (error) {
        if (error.name !== 'AbortError') {
          setPasswordStrength({
            ...EMPTY_STRENGTH,
            warning: 'Security backend unavailable. Check that the FastAPI API is running.',
          });
        }
      } finally {
        setIsCheckingStrength(false);
      }
    }, 350);

    return () => {
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [isAuthenticated, isRegisterMode, password]);

  const resetFeedback = () => {
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleModeChange = (nextMode) => {
    if (nextMode === mode) {
      return;
    }

    setMode(nextMode);
    setPassword('');
    setPasswordStrength(EMPTY_STRENGTH);
    resetFeedback();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    resetFeedback();
    setIsSubmitting(true);

    const endpoint = mode === AUTH_MODES.register ? '/api/register' : '/api/login';

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setErrorMessage(getErrorMessage(payload, 'The request could not be completed.'));
        return;
      }

      if (mode === AUTH_MODES.register) {
        setMode(AUTH_MODES.login);
        setPassword('');
        setPasswordStrength(EMPTY_STRENGTH);
        setSuccessMessage(payload.message || 'Registration complete. You can sign in now.');
        return;
      }

      setPassword('');
      setSuccessMessage(payload.message || 'Login successful. Session established.');
      await syncSession(true);
    } catch (error) {
      setErrorMessage('Unable to reach the identity service. Verify that the backend is running.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    resetFeedback();
    setIsLoggingOut(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/logout`, {
        method: 'POST',
        credentials: 'include',
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setErrorMessage(getErrorMessage(payload, 'Unable to end the current session.'));
        return;
      }

      startTransition(() => {
        setSession(null);
        setMode(AUTH_MODES.login);
        setPassword('');
        setPasswordStrength(EMPTY_STRENGTH);
      });
      setSuccessMessage(payload.message || 'You have been logged out.');
    } catch (error) {
      setErrorMessage('Unable to reach the identity service. Verify that the backend is running.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">
          {isSessionLoading
            ? 'Session check'
            : isAuthenticated
              ? 'Authenticated'
              : activeMode.eyebrow}
        </p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-vault-950">
          {isSessionLoading
            ? 'Checking secure session'
            : isAuthenticated
              ? 'Session active'
              : activeMode.title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {isSessionLoading
            ? 'Verifying whether this browser already has a valid HttpOnly session cookie.'
            : isAuthenticated
              ? 'This browser is signed in through a protected session cookie instead of exposing raw JWTs in the interface.'
              : activeMode.description}
        </p>
      </div>

      {isSessionLoading ? (
        <div className="rounded-3xl border border-white/80 bg-white/90 p-6 shadow-sm">
          <p className="text-sm font-medium text-slate-700">Checking for an existing session...</p>
        </div>
      ) : isAuthenticated ? (
        <div className="space-y-5">
          {errorMessage && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
              {successMessage}
            </div>
          )}

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-vault-950">{session.email}</p>
                <p className="mt-1 text-sm text-slate-600">
                  Your account is authenticated and ready to call protected endpoints.
                </p>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
                {session.status}
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Session storage
                </p>
                <p className="mt-2 text-sm text-slate-700">
                  Stored in an HttpOnly cookie so frontend scripts cannot read the token.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Session expiry
                </p>
                <p className="mt-2 text-sm text-slate-700">{formatExpiresAt(session.expiresAt)}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="mt-5 flex w-full items-center justify-center rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-vault-950 shadow-sm transition hover:border-slate-400 hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-sky-100 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoggingOut ? 'Signing out...' : 'Logout securely'}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="inline-flex w-full rounded-full bg-sand-100 p-1 ring-1 ring-inset ring-slate-200">
            {Object.entries(AUTH_MODES).map(([key, value]) => (
              <button
                key={key}
                type="button"
                onClick={() => handleModeChange(value)}
                className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  mode === value
                    ? 'bg-white text-vault-950 shadow-sm'
                    : 'text-slate-500 hover:text-vault-900'
                }`}
              >
                {value === AUTH_MODES.register ? 'Register' : 'Login'}
              </button>
            ))}
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {errorMessage && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                {errorMessage}
              </div>
            )}

            {successMessage && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                {successMessage}
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoComplete="email"
                className="block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-4 focus:ring-sky-100"
                placeholder="name@company.com"
              />
            </div>

            <PasswordInput
              id="password"
              label={activeMode.passwordLabel}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              strength={passwordStrength}
              showStrength={isRegisterMode}
              isChecking={isCheckingStrength}
              disabled={isSubmitting}
              placeholder={activeMode.passwordPlaceholder}
              autoComplete={activeMode.autoComplete}
            />

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center rounded-2xl bg-vault-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-vault-900 focus:outline-none focus:ring-4 focus:ring-sky-100 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? 'Processing...' : activeMode.buttonLabel}
            </button>

            <p className="text-xs leading-5 text-slate-500">
              Register writes a new user document and audit log entry. Login resets failed attempts
              on success and starts a cookie-backed session for protected routes.
            </p>
          </form>
        </>
      )}

      <div aria-live="polite" className="sr-only">
        {errorMessage || successMessage}
      </div>
    </div>
  );
};

export default SignupForm;
