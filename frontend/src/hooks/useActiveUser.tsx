import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { DataMode, HistoryUser } from '../models/history.types';
import { getUsers } from '../services/historyApi';

const STORAGE_KEY = 'pokedex_active_user_id';

interface ActiveUserContextValue {
  users: HistoryUser[];
  activeUser: HistoryUser | null;
  dataMode: DataMode;
  loadingUsers: boolean;
  setActiveUserId: (id: number) => void;
  setDataMode: (mode: DataMode) => void;
  refreshUsers: (selectUserId?: number) => Promise<void>;
}

const ActiveUserContext = createContext<ActiveUserContextValue | null>(null);

export function ActiveUserProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<HistoryUser[]>([]);
  const [activeUserId, setActiveUserIdState] = useState<number | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? Number(saved) : null;
  });
  const [dataMode, setDataMode] = useState<DataMode>('api');
  const [loadingUsers, setLoadingUsers] = useState(true);

  const refreshUsers = useCallback(async (selectUserId?: number) => {
    setLoadingUsers(true);
    try {
      const result = await getUsers();
      setUsers(result.users);
      setDataMode(result.mode);
      setActiveUserIdState((prev) => {
        if (selectUserId && result.users.some((u) => u.id === selectUserId)) {
          localStorage.setItem(STORAGE_KEY, String(selectUserId));
          return selectUserId;
        }
        if (prev && result.users.some((u) => u.id === prev)) return prev;
        const firstId = result.users[0]?.id ?? null;
        if (firstId !== null) localStorage.setItem(STORAGE_KEY, String(firstId));
        return firstId;
      });
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    void refreshUsers();
  }, [refreshUsers]);

  const setActiveUserId = useCallback((id: number) => {
    setActiveUserIdState(id);
    localStorage.setItem(STORAGE_KEY, String(id));
  }, []);

  const activeUser = users.find((u) => u.id === activeUserId) ?? users[0] ?? null;

  return (
    <ActiveUserContext.Provider
      value={{
        users,
        activeUser,
        dataMode,
        loadingUsers,
        setActiveUserId,
        setDataMode,
        refreshUsers,
      }}
    >
      {children}
    </ActiveUserContext.Provider>
  );
}

export function useActiveUser(): ActiveUserContextValue {
  const ctx = useContext(ActiveUserContext);
  if (!ctx) {
    throw new Error('useActiveUser debe usarse dentro de ActiveUserProvider');
  }
  return ctx;
}
