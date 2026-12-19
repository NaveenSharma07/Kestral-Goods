import { create } from 'zustand';
import type { User } from '../types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  authReady: boolean;
  setAuth: (user: User, accessToken: string) => void;
  setUser: (user: User) => void;
  clearAuth: () => void;
  setAuthReady: (ready: boolean) => void;
}

/**
 * Access tokens are intentionally stored strictly in JS memory (never localStorage/sessionStorage).
 * Silent session restoration relies on the rotating httpOnly, Secure refresh cookie.
 */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  authReady: false,
  setAuth: (user, accessToken) => set({ user, accessToken, authReady: true }),
  setUser: (user) => set({ user }),
  clearAuth: () => set({ user: null, accessToken: null, authReady: true }),
  setAuthReady: (authReady) => set({ authReady }),
}));
