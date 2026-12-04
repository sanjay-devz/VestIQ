(() => {
  'use strict';

  /**
   * VestIQ Authentication & Configuration Controller
   * Handles Supabase Auth (Sign In, Create Account, Email Confirmation, Password Reset, Sign Out),
   * session persistence/refresh, missing config detection, and explicit local-dev SQLite opt-in.
   */

  function isLocalHostname(hostname) {
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
  }

  function isSecretSupabaseKey(key) {
    if (!key) return false;
    if (String(key).startsWith('sb_secret_')) return true;
    const parts = String(key).split('.');
    if (parts.length === 3) {
      try {
        const rawB64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const b64 = rawB64 + '='.repeat((4 - (rawB64.length % 4)) % 4);
        const json = atob(b64);
        const payload = JSON.parse(json);
        if (payload && payload.role === 'service_role') return true;
      } catch {
        // Ignore malformed segments
      }
    }
    return false;
  }

  function formatAuthError(err) {
    const raw = (err && (err.message || err.error_description || String(err))) || 'Authentication request failed.';
    const lower = raw.toLowerCase();
    if (lower.includes('invalid login credentials')) {
      return 'Incorrect email or password. Please check your credentials and try again.';
    }
    if (lower.includes('email not confirmed')) {
      return 'Please confirm your email address using the verification link sent to your inbox before signing in.';
    }
    if (lower.includes('user already registered')) {
      return 'An account with this email already exists. Try signing in or resetting your password.';
    }
    if (lower.includes('rate limit') || lower.includes('too many requests')) {
      return 'Too many attempts right now. Please wait a moment before trying again.';
    }
    if (lower.includes('network') || lower.includes('failed to fetch')) {
      return 'Could not reach the authentication server. Check your internet connection and try again.';
    }
    return raw;
  }

  function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
  }

  window.createVestIQAuth = function createVestIQAuth(ctx) {
    const { $, $$, onSessionReady, onSignedOut, onDevSqliteMode } = ctx;

    let supabaseClient = null;
    let currentSession = null;
    let activePanel = 'signin';
    let pendingVerifyEmail = '';
    let authEpoch = 0;
    let urlCallbackParams = null;

    function getAuthRedirectUrl() {
      return window.location.origin + '/';
    }

    function readCallbackStateFromUrl() {
      const search = new URLSearchParams(window.location.search || '');
      const hashStr = (window.location.hash || '').replace(/^#/, '');
      const hash = new URLSearchParams(hashStr);

      const errorDesc = search.get('error_description') || hash.get('error_description') || search.get('error') || hash.get('error');
      const type = search.get('type') || hash.get('type') || '';
      const hasCode = search.has('code') || hash.has('access_token');

      if (errorDesc || hasCode || type) {
        try {
          window.history.replaceState({}, document.title, window.location.pathname || '/');
        } catch {
          // Ignore history restriction in non-standard environments
        }
      }

      return { errorDesc, type, hasCode };
    }

    async function resolveRuntimeConfig() {
      const staticEnv = window.__VESTIQ_ENV__ || {};
      let supabaseUrl = String(staticEnv.supabaseUrl || '').trim();
      let supabasePublishableKey = String(staticEnv.supabasePublishableKey || '').trim();
      let devSqliteAvailable = false;
      let devSqliteAutoEnter = false;

      if (isLocalHostname(window.location.hostname)) {
        try {
          const res = await fetch('/api/config', { cache: 'no-store' });
          if (res.ok) {
            const serverCfg = await res.json();
            if (!supabaseUrl && serverCfg.supabaseUrl) {
              supabaseUrl = String(serverCfg.supabaseUrl).trim();
            }
            if (!supabasePublishableKey && serverCfg.supabasePublishableKey) {
              supabasePublishableKey = String(serverCfg.supabasePublishableKey).trim();
            }
            devSqliteAvailable = Boolean(serverCfg.devSqliteAvailable);
            devSqliteAutoEnter = Boolean(serverCfg.devSqliteAutoEnter);
          }
        } catch {
          // Local Python backend not running
        }
      }

      if (isSecretSupabaseKey(supabasePublishableKey)) {
        return {
          status: 'invalid-key',
          message: 'Unsafe Supabase configuration detected: a secret/service_role key cannot be used in browser code. Use your public publishable key only.',
          devSqliteAvailable: false,
          devSqliteAutoEnter: false
        };
      }

      if (!supabaseUrl || !supabasePublishableKey) {
        return {
          status: 'missing-config',
          message: 'Supabase URL and publishable key are not configured for this deployment.',
          devSqliteAvailable,
          devSqliteAutoEnter
        };
      }

      if (!window.supabase || typeof window.supabase.createClient !== 'function') {
        return {
          status: 'missing-sdk',
          message: 'Supabase Auth client SDK failed to load. Check network access to cdn.jsdelivr.net and reload.',
          devSqliteAvailable: false,
          devSqliteAutoEnter: false
        };
      }

      return {
        status: 'ready',
        supabaseUrl,
        supabasePublishableKey,
        devSqliteAvailable,
        devSqliteAutoEnter
      };
    }

    let activeUserLoad = null;

    async function triggerSessionReady(session) {
      if (!session?.user) return;
      if (activeUserLoad && activeUserLoad.userId === session.user.id) {
        return activeUserLoad.promise;
      }
      const epoch = ++authEpoch;
      const promise = (async () => {
        try {
          await onSessionReady(session, () => epoch !== authEpoch);
        } finally {
          if (activeUserLoad && activeUserLoad.epoch === epoch) {
            activeUserLoad = null;
          }
        }
      })();
      activeUserLoad = { userId: session.user.id, epoch, promise };
      return promise;
    }

    function setLoadErrorActions(visible) {
      const box = $('#auth-load-error-actions');
      if (box) box.hidden = !visible;
    }

    function showAuthGate(visible) {
      const gate = $('#auth-gate');
      const shell = $('#app-shell');
      if (gate) gate.hidden = !visible;
      if (shell) shell.hidden = visible;
    }

    function setBanner(kind, message) {
      const banner = $('#auth-banner');
      if (!banner) return;
      if (!message) {
        banner.hidden = true;
        banner.className = 'auth-banner';
        banner.textContent = '';
        return;
      }
      banner.hidden = false;
      banner.className = `auth-banner is-${kind}`;
      banner.textContent = message;
    }

    function setButtonBusy(btn, busy, busyLabel) {
      if (!btn) return;
      if (busy) {
        if (!btn.dataset.idleLabel) btn.dataset.idleLabel = btn.textContent;
        btn.disabled = true;
        btn.classList.add('is-busy');
        btn.textContent = busyLabel;
      } else {
        btn.disabled = false;
        btn.classList.remove('is-busy');
        if (btn.dataset.idleLabel) btn.textContent = btn.dataset.idleLabel;
      }
    }

    function switchPanel(panelName, clearMessage = true) {
      activePanel = panelName;
      if (clearMessage) setBanner(null, '');
      const panels = ['signin', 'signup', 'reset', 'verify', 'recovery', 'config-error'];
      panels.forEach(p => {
        const el = $(`#auth-panel-${p}`);
        if (el) el.hidden = p !== panelName;
      });
      if (activePanel !== 'config-error') setLoadErrorActions(false);
      const tabRow = $('#auth-tabs');
      if (tabRow) {
        tabRow.hidden = !['signin', 'signup'].includes(panelName);
      }
      $$('[data-auth-tab]').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.authTab === panelName);
        tab.setAttribute('aria-selected', tab.dataset.authTab === panelName ? 'true' : 'false');
      });
      if (panelName === 'verify' && $('#auth-verify-email')) {
        $('#auth-verify-email').textContent = pendingVerifyEmail || 'your email';
      }
    }

    function bindPasswordToggles() {
      $$('[data-toggle-pw]').forEach(btn => {
        if (btn.dataset.bound === '1') return;
        btn.dataset.bound = '1';
        btn.addEventListener('click', () => {
          const input = $('#' + btn.dataset.togglePw);
          if (!input) return;
          const show = input.type === 'password';
          input.type = show ? 'text' : 'password';
          btn.setAttribute('aria-pressed', show ? 'true' : 'false');
          btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
          btn.textContent = show ? 'Hide' : 'Show';
        });
      });
    }

    function bindForms() {
      $$('[data-auth-tab]').forEach(tab => {
        tab.addEventListener('click', () => switchPanel(tab.dataset.authTab));
      });

      $('#auth-forgot-link')?.addEventListener('click', () => {
        const email = $('#signin-email')?.value.trim() || '';
        if (email && $('#reset-email')) $('#reset-email').value = email;
        switchPanel('reset');
        $('#reset-email')?.focus();
      });

      $$('[data-auth-nav]').forEach(btn => {
        btn.addEventListener('click', () => switchPanel(btn.dataset.authNav));
      });

      bindPasswordToggles();

      // Sign In
      $('#auth-signin-form')?.addEventListener('submit', async e => {
        e.preventDefault();
        if (!supabaseClient) return;
        const email = $('#signin-email').value.trim();
        const password = $('#signin-password').value;

        if (!validateEmail(email)) {
          setBanner('error', 'Enter a valid email address.');
          $('#signin-email').focus();
          return;
        }
        if (!password) {
          setBanner('error', 'Enter your password to sign in.');
          $('#signin-password').focus();
          return;
        }

        const btn = $('#auth-signin-submit');
        setBanner(null, '');
        setButtonBusy(btn, true, 'Signing in…');
        try {
          const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
          if (error) throw error;
          if (!data?.session) {
            throw new Error('Could not establish a signed-in session. Please try again.');
          }
          currentSession = data.session;
          await triggerSessionReady(data.session);
        } catch (err) {
          setBanner('error', formatAuthError(err));
        } finally {
          setButtonBusy(btn, false);
        }
      });

      // Create Account
      $('#auth-signup-form')?.addEventListener('submit', async e => {
        e.preventDefault();
        if (!supabaseClient) return;
        const displayName = $('#signup-name')?.value.trim() || '';
        const email = $('#signup-email').value.trim();
        const password = $('#signup-password').value;
        const confirm = $('#signup-password-confirm').value;

        if (!validateEmail(email)) {
          setBanner('error', 'Enter a valid email address.');
          $('#signup-email').focus();
          return;
        }
        if (password.length < 8) {
          setBanner('error', 'Password must be at least 8 characters long.');
          $('#signup-password').focus();
          return;
        }
        if (password !== confirm) {
          setBanner('error', 'Passwords do not match.');
          $('#signup-password-confirm').focus();
          return;
        }

        const btn = $('#auth-signup-submit');
        setBanner(null, '');
        setButtonBusy(btn, true, 'Creating account…');
        try {
          const { data, error } = await supabaseClient.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo: getAuthRedirectUrl(),
              data: displayName ? { full_name: displayName } : undefined
            }
          });
          if (error) throw error;

          if (data?.session) {
            currentSession = data.session;
            await triggerSessionReady(data.session);
          } else {
            pendingVerifyEmail = email;
            switchPanel('verify', false);
            setBanner('success', 'Account created! Open the confirmation link sent to your email to finish signing in.');
          }
        } catch (err) {
          setBanner('error', formatAuthError(err));
        } finally {
          setButtonBusy(btn, false);
        }
      });

      // Resend verification email
      $('#auth-resend-verify')?.addEventListener('click', async () => {
        if (!supabaseClient || !pendingVerifyEmail) return;
        const btn = $('#auth-resend-verify');
        setButtonBusy(btn, true, 'Sending…');
        try {
          const { error } = await supabaseClient.auth.resend({
            type: 'signup',
            email: pendingVerifyEmail,
            options: { emailRedirectTo: getAuthRedirectUrl() }
          });
          if (error) throw error;
          setBanner('success', `Confirmation link resent to ${pendingVerifyEmail}.`);
        } catch (err) {
          setBanner('error', formatAuthError(err));
        } finally {
          setButtonBusy(btn, false);
        }
      });

      // Request password reset email
      $('#auth-reset-form')?.addEventListener('submit', async e => {
        e.preventDefault();
        if (!supabaseClient) return;
        const email = $('#reset-email').value.trim();
        if (!validateEmail(email)) {
          setBanner('error', 'Enter a valid email address.');
          $('#reset-email').focus();
          return;
        }
        const btn = $('#auth-reset-submit');
        setBanner(null, '');
        setButtonBusy(btn, true, 'Sending reset link…');
        try {
          const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
            redirectTo: getAuthRedirectUrl()
          });
          if (error) throw error;
          setBanner('success', `If an account exists for ${email}, a password reset link has been sent.`);
        } catch (err) {
          setBanner('error', formatAuthError(err));
        } finally {
          setButtonBusy(btn, false);
        }
      });

      // Set new password (after clicking recovery link)
      $('#auth-recovery-form')?.addEventListener('submit', async e => {
        e.preventDefault();
        if (!supabaseClient) return;
        const password = $('#recovery-password').value;
        const confirm = $('#recovery-password-confirm').value;

        if (password.length < 8) {
          setBanner('error', 'New password must be at least 8 characters long.');
          $('#recovery-password').focus();
          return;
        }
        if (password !== confirm) {
          setBanner('error', 'Passwords do not match.');
          $('#recovery-password-confirm').focus();
          return;
        }

        const btn = $('#auth-recovery-submit');
        setBanner(null, '');
        setButtonBusy(btn, true, 'Updating password…');
        try {
          const { data, error } = await supabaseClient.auth.updateUser({ password });
          if (error) throw error;
          const { data: sessionRes } = await supabaseClient.auth.getSession();
          const session = sessionRes?.session || currentSession || (data?.user ? { user: data.user } : null);
          if (session?.user) {
            currentSession = session;
            await triggerSessionReady(session);
          } else {
            switchPanel('signin', false);
            setBanner('success', 'Password updated. Sign in with your new password.');
          }
        } catch (err) {
          setBanner('error', formatAuthError(err));
        } finally {
          setButtonBusy(btn, false);
        }
      });

      // Retry workspace load if cloud load failed after auth
      $('#auth-retry-sync')?.addEventListener('click', async () => {
        if (!currentSession) return;
        setLoadErrorActions(false);
        await triggerSessionReady(currentSession);
      });
      $('#auth-retry-signout')?.addEventListener('click', () => signOut());
    }

    function clearFormInputs() {
      ['signin-password', 'signup-password', 'signup-password-confirm', 'recovery-password', 'recovery-password-confirm'].forEach(id => {
        const el = $('#' + id);
        if (el) {
          el.value = '';
          el.type = 'password';
        }
      });
      $$('[data-toggle-pw]').forEach(btn => {
        btn.setAttribute('aria-pressed', 'false');
        btn.setAttribute('aria-label', 'Show password');
        btn.textContent = 'Show';
      });
    }

    async function signOut() {
      ++authEpoch;
      currentSession = null;
      if (supabaseClient) {
        try {
          await supabaseClient.auth.signOut();
        } catch {
          // Even if remote signout fails offline, clear local client session & memory
        }
      }
      clearFormInputs();
      onSignedOut();
      showAuthGate(true);
      switchPanel('signin', false);
      setBanner('info', 'You have been signed out. Your wardrobe stays safely saved in your account.');
    }

    async function start() {
      bindForms();
      urlCallbackParams = readCallbackStateFromUrl();

      const cfg = await resolveRuntimeConfig();
      if (cfg.status !== 'ready') {
        if (cfg.devSqliteAutoEnter && cfg.devSqliteAvailable) {
          showAuthGate(false);
          await onDevSqliteMode();
          return { mode: 'dev-sqlite' };
        }

        showAuthGate(true);
        switchPanel('config-error', false);
        const detailEl = $('#auth-config-error-detail');
        if (detailEl) detailEl.textContent = cfg.message;

        const devBtn = $('#auth-use-dev-sqlite');
        if (devBtn) {
          devBtn.hidden = !cfg.devSqliteAvailable;
          if (cfg.devSqliteAvailable) {
            devBtn.onclick = async () => {
              showAuthGate(false);
              await onDevSqliteMode();
            };
          }
        }
        return { mode: 'unconfigured', status: cfg.status };
      }

      supabaseClient = window.supabase.createClient(cfg.supabaseUrl, cfg.supabasePublishableKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });

      // Handle auth state changes across tabs, token refresh, recovery, and sign out
      supabaseClient.auth.onAuthStateChange(async (event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          currentSession = session || currentSession;
          clearFormInputs();
          showAuthGate(true);
          switchPanel('recovery', false);
          setBanner('info', 'Choose a new password for your VestIQ account.');
          return;
        }

        if (event === 'SIGNED_OUT') {
          const wasSignedIn = Boolean(currentSession);
          ++authEpoch;
          currentSession = null;
          clearFormInputs();
          onSignedOut();
          showAuthGate(true);
          if (activePanel !== 'recovery') {
            switchPanel('signin', !wasSignedIn);
            if (wasSignedIn) setBanner('info', 'Your session ended. Sign in again to access your wardrobe.');
          }
          return;
        }

        if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') && session?.user) {
          const prevUserId = currentSession?.user?.id || null;
          currentSession = session;
          if (activePanel === 'recovery') return;
          if (prevUserId !== session.user.id || $('#auth-gate')?.hidden === false) {
            await triggerSessionReady(session);
          }
        }
      });

      const { data: sessionData, error: sessionErr } = await supabaseClient.auth.getSession();
      if (sessionErr) {
        showAuthGate(true);
        switchPanel('signin', false);
        setBanner('error', formatAuthError(sessionErr));
        return { mode: 'supabase', authenticated: false };
      }

      if (urlCallbackParams?.type === 'recovery' && sessionData?.session) {
        currentSession = sessionData.session;
        showAuthGate(true);
        switchPanel('recovery', false);
        setBanner('info', 'Choose a new password for your VestIQ account.');
        return { mode: 'supabase', authenticated: true, recovery: true };
      }

      if (sessionData?.session?.user) {
        currentSession = sessionData.session;
        await triggerSessionReady(sessionData.session);
        return { mode: 'supabase', authenticated: true };
      }

      showAuthGate(true);
      switchPanel('signin', false);
      if (urlCallbackParams?.errorDesc) {
        setBanner('error', urlCallbackParams.errorDesc);
      } else if (urlCallbackParams?.hasCode || urlCallbackParams?.type === 'signup') {
        setBanner('info', 'Email link processed. Sign in with your email and password.');
      }

      return { mode: 'supabase', authenticated: false };
    }

    return {
      start,
      signOut,
      showAuthGate,
      switchPanel,
      setBanner,
      setLoadErrorActions,
      getClient: () => supabaseClient,
      getSession: () => currentSession,
      formatAuthError
    };
  };
})();
