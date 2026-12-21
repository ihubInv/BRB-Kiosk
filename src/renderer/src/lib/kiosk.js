// Bridge to the main process (SQLite logging). Falls back to no-ops when the UI is
// opened in a plain browser during design work, so screens still render.
const fallback = {
  startSession: async () => `browser-${Date.now()}`,
  logEvent: async () => true,
  endSession: async () => true,
  getStats: async () => ({ sessions: {}, modules: [] }),
  getContent: async () => null,
  contentVersion: async () => 0,
  syncStatus: async () => ({ configured: false }),
  syncNow: async () => ({ configured: false }),
  onContentUpdated: () => () => {}
}

export const kiosk = window.kiosk ?? fallback
