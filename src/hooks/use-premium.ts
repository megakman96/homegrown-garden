import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { checkPremium } from '@/lib/subscription';
import { subscribe, emit } from '@/lib/events';
import { pb } from '@/lib/pb';

export const FREE_LIMITS = {
  gardens: 1,
  plants: 15,
};

// Bust and re-broadcast after any successful purchase/redemption or auth refresh
export function notifyPremiumChanged() {
  emit('premium:changed');
}

interface PremiumContextValue {
  isPremium: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
}

const PremiumContext = createContext<PremiumContextValue>({
  isPremium: false,
  loading: true,
  refresh: async () => {},
});

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const p = await checkPremium();
    setIsPremium(p);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const unsubEvent = subscribe('premium:changed', () => { refresh(); });
    const unsubAuth = pb.authStore.onChange(() => { refresh(); });
    return () => {
      unsubEvent();
      unsubAuth();
    };
  }, [refresh]);

  return React.createElement(
    PremiumContext.Provider,
    { value: { isPremium, loading, refresh } },
    children,
  );
}

export function usePremium() {
  return useContext(PremiumContext);
}
