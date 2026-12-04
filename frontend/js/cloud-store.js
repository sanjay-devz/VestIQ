(() => {
  'use strict';

  /**
   * VestIQ Cloud Workspace Store & Legacy IndexedDB Import Helper
   * Persists the authenticated user's full workspace in Supabase Postgres (`wardrobe_workspaces`).
   */

  function sanitizeWorkspacePayload(raw, defaults) {
    const safeDefaults = defaults || {
      user: { name: 'Member', role: 'Personal Wardrobe', email: '' },
      theme: { mode: 'linen', accent: 'sage', dummyFace: 'boy', styleMode: 'unisex' }
    };
    const src = raw && typeof raw === 'object' ? raw : {};

    const cleanUserRaw = src.user && typeof src.user === 'object' ? src.user : {};
    const cleanUser = {
      name: String(cleanUserRaw.name ?? safeDefaults.user.name ?? '').slice(0, 60),
      role: String(cleanUserRaw.role ?? safeDefaults.user.role ?? 'Personal Wardrobe').slice(0, 60),
      email: String(cleanUserRaw.email ?? safeDefaults.user.email ?? '').slice(0, 100)
    };

    const cleanThemeRaw = src.theme && typeof src.theme === 'object' ? src.theme : {};
    const cleanTheme = {
      mode: ['linen', 'pure', 'midnight'].includes(cleanThemeRaw.mode) ? cleanThemeRaw.mode : safeDefaults.theme.mode,
      accent: ['sage', 'terracotta', 'indigo', 'plum', 'espresso'].includes(cleanThemeRaw.accent)
        ? cleanThemeRaw.accent
        : safeDefaults.theme.accent,
      dummyFace: cleanThemeRaw.dummyFace === 'girl' ? 'girl' : 'boy',
      styleMode: ['female', 'unisex', 'male'].includes(cleanThemeRaw.styleMode)
        ? cleanThemeRaw.styleMode
        : safeDefaults.theme.styleMode
    };

    return {
      items: Array.isArray(src.items) ? src.items : [],
      outfits: Array.isArray(src.outfits) ? src.outfits : [],
      collections: Array.isArray(src.collections) ? src.collections : [],
      user: cleanUser,
      theme: cleanTheme
    };
  }

  function hasMeaningfulData(ws) {
    if (!ws || typeof ws !== 'object') return false;
    const itemCount = Array.isArray(ws.items) ? ws.items.length : 0;
    const outfitCount = Array.isArray(ws.outfits) ? ws.outfits.length : 0;
    const colCount = Array.isArray(ws.collections) ? ws.collections.length : 0;
    return itemCount > 0 || outfitCount > 0 || colCount > 0;
  }

  window.createVestIQCloudStore = function createVestIQCloudStore() {
    async function loadWorkspace(client, userId, defaults) {
      if (!client) throw new Error('Supabase client is not initialized.');
      if (!userId) throw new Error('Authenticated user ID is required to load cloud data.');

      const { data, error } = await client
        .from('wardrobe_workspaces')
        .select('user_id, workspace, updated_at')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        throw new Error(error.message || 'Could not load your cloud wardrobe workspace.');
      }

      if (!data) {
        return { exists: false, workspace: null, updatedAt: null };
      }

      return {
        exists: true,
        workspace: sanitizeWorkspacePayload(data.workspace, defaults),
        updatedAt: data.updated_at || null
      };
    }

    async function saveWorkspace(client, userId, payload, defaults) {
      if (!client) throw new Error('Supabase client is not initialized.');
      if (!userId) throw new Error('You must be signed in to save changes.');

      const clean = sanitizeWorkspacePayload(payload, defaults);
      const { data, error } = await client
        .from('wardrobe_workspaces')
        .upsert(
          { user_id: userId, workspace: clean },
          { onConflict: 'user_id' }
        )
        .select('updated_at')
        .single();

      if (error) {
        throw new Error(error.message || 'Could not save changes to your cloud wardrobe.');
      }

      return {
        ok: true,
        workspace: clean,
        updatedAt: data?.updated_at || new Date().toISOString()
      };
    }

    async function inspectLegacyIndexedDb(openDbFn, readWorkspaceFn) {
      try {
        const db = await openDbFn();
        const data = await readWorkspaceFn(db);
        if (!hasMeaningfulData(data)) {
          return { db, hasData: false, data: null };
        }
        return { db, hasData: true, data };
      } catch {
        return { db: null, hasData: false, data: null };
      }
    }

    function clearLegacyIndexedDb(db) {
      if (!db) return Promise.resolve();
      return new Promise((resolve, reject) => {
        try {
          const tx = db.transaction('workspace', 'readwrite');
          tx.objectStore('workspace').delete('data');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error || new Error('Could not clear legacy browser storage.'));
        } catch (err) {
          reject(err);
        }
      });
    }

    return {
      sanitizeWorkspacePayload,
      hasMeaningfulData,
      loadWorkspace,
      saveWorkspace,
      inspectLegacyIndexedDb,
      clearLegacyIndexedDb
    };
  };
})();
