/* ==========================================================================
   Sumit Gifts — Supabase Client Configuration & Auth Helpers
   ==========================================================================
   SETUP: Replace SUPABASE_URL and SUPABASE_ANON_KEY with your project's
   values from Supabase Dashboard -> Project Settings -> API.
   ========================================================================== */

(function (global) {
  'use strict';

  var SUPABASE_URL = 'https://qbknuezkfvobytexrccj.supabase.co';
  var SUPABASE_ANON_KEY = 'sb_publishable_ghPDbq0l_-U1Hn5XPvdeZw_3tL2Hpxy';

  var isConfigured =
    SUPABASE_URL.indexOf('YOUR_PROJECT_ID') === -1 &&
    SUPABASE_ANON_KEY.indexOf('YOUR_SUPABASE_ANON_KEY') === -1;

  var client = null;
  if (isConfigured && global.supabase && typeof global.supabase.createClient === 'function') {
    client = global.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  }

  async function getSession() {
    if (!client) return null;
    var res = await client.auth.getSession();
    return res && res.data ? res.data.session : null;
  }

  async function getUser() {
    if (!client) return null;
    var res = await client.auth.getUser();
    return res && res.data ? res.data.user : null;
  }

  async function getProfile() {
    if (!client) return null;
    var user = await getUser();
    if (!user) return null;
    var res = await client
      .from('profiles')
      .select('id, email, full_name, phone, role, created_at')
      .eq('id', user.id)
      .single();
    if (res.error) return null;
    return res.data;
  }

  async function signOut(redirectTo) {
    if (client) {
      await client.auth.signOut();
    }
    if (redirectTo) {
      global.location.href = redirectTo;
    }
  }

  function isValidGmail(email) {
    return /^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(String(email || '').trim());
  }

  function getBasePrefix() {
    // Works both from root (/index.html) and /admin/ (/admin/index.html)
    var path = global.location.pathname || '';
    if (path.indexOf('/admin') !== -1) {
      return '../';
    }
    return '';
  }

  global.SUMIT_SUPABASE = {
    url: SUPABASE_URL,
    anonKey: SUPABASE_ANON_KEY,
    isConfigured: isConfigured,
    client: client,
    getSession: getSession,
    getUser: getUser,
    getProfile: getProfile,
    signOut: signOut,
    isValidGmail: isValidGmail,
    getBasePrefix: getBasePrefix
  };
})(window);
