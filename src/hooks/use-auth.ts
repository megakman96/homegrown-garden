import { useState, useEffect, useCallback } from 'react';
import { Platform } from 'react-native';
import { pb, pbReady } from '../lib/pb';
import { logoutPurchases } from '../lib/subscription';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
}

function modelToUser(model: any): AuthUser | null {
  if (!model) return null;
  return { id: model.id, email: model.email, name: model.name ?? undefined };
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(
    pb.authStore.isValid ? modelToUser(pb.authStore.record ?? pb.authStore.model) : null
  );
  // Wait for fresh-install Keychain check + AsyncAuthStore hydration on native
  // before letting AuthGuard redirect.
  const [loading, setLoading] = useState(Platform.OS !== 'web');

  useEffect(() => {
    let active = true;

    const unsub = pb.authStore.onChange((_, model) => {
      if (!active) return;
      setUser(modelToUser(model));
    });

    pbReady.finally(() => {
      if (!active) return;
      setUser(pb.authStore.isValid ? modelToUser(pb.authStore.record ?? pb.authStore.model) : null);
      setLoading(false);
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  const signOut = useCallback(() => {
    logoutPurchases().catch(() => {});
    pb.authStore.clear();
  }, []);

  return { user, session: pb.authStore.isValid ? pb.authStore : null, loading, signOut };
}
