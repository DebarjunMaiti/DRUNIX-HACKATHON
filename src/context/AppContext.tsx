import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_EVENT_CONFIG } from '../shared/hackathonLogic';
import type { AdminUserPublic, EventConfig } from '../shared/types';
import { api } from '../lib/api';

interface AppContextValue {
  config: EventConfig;
  configLoading: boolean;
  refreshConfig: () => Promise<void>;
  setConfigDirectly: (next: EventConfig) => void;
  adminToken: string | null;
  adminUser: AdminUserPublic | null;
  setAdminSession: (token: string, user: AdminUserPublic) => void;
  clearAdminSession: () => void;
  receiptTokens: Record<string, string>;
  rememberReceiptToken: (regId: string, token: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<EventConfig>(DEFAULT_EVENT_CONFIG);
  const [configLoading, setConfigLoading] = useState<boolean>(true);
  // Admin JWT is intentionally held in JS memory only (never localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUserPublic | null>(null);
  const [receiptTokens, setReceiptTokens] = useState<Record<string, string>>({});

  const refreshConfig = useCallback(async () => {
    try {
      const next = await api.getConfig();
      setConfig(next);
    } catch {
      // Keep default config if server is briefly unavailable
    } finally {
      setConfigLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshConfig();
  }, [refreshConfig]);

  const setAdminSession = useCallback((token: string, user: AdminUserPublic) => {
    setAdminToken(token);
    setAdminUser(user);
  }, []);

  const clearAdminSession = useCallback(() => {
    setAdminToken(null);
    setAdminUser(null);
  }, []);

  const rememberReceiptToken = useCallback((regId: string, token: string) => {
    setReceiptTokens((prev) => ({ ...prev, [regId.toUpperCase()]: token }));
  }, []);

  return (
    <AppContext.Provider
      value={{
        config,
        configLoading,
        refreshConfig,
        setConfigDirectly: setConfig,
        adminToken,
        adminUser,
        setAdminSession,
        clearAdminSession,
        receiptTokens,
        rememberReceiptToken,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppProvider');
  return ctx;
}
