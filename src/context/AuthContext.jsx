import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

/**
 * Global authentication state. Firebase keeps the session in IndexedDB,
 * so the user stays signed in after reload; `initializing` is true until
 * Firebase reports the restored session.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  // Bumped after profile edits so consumers re-render with the new displayName.
  const [version, setVersion] = useState(0);
  // True while signup is still writing the profile document. Guest-only pages must not
  // redirect away before that write is confirmed (an unconfirmed write interrupted by a
  // page reload can block the Firestore write queue).
  const [signingUp, setSigningUp] = useState(false);

  useEffect(
    () =>
      authService.subscribe((firebaseUser) => {
        setUser(firebaseUser);
        setInitializing(false);
      }),
    [],
  );

  const login = useCallback((credentials) => authService.login(credentials), []);
  const signup = useCallback(async (data) => {
    setSigningUp(true);
    try {
      const u = await authService.signup(data);
      setVersion((v) => v + 1);
      return u;
    } finally {
      setSigningUp(false);
    }
  }, []);
  const logout = useCallback(() => authService.logout(), []);
  const updateProfile = useCallback(
    async (data) => {
      await authService.updateProfile(user, data);
      setVersion((v) => v + 1);
    },
    [user],
  );

  const value = useMemo(
    () => ({
      user: user
        ? {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || user.email?.split('@')[0],
            createdAt: Number(user.metadata?.createdAt) || null,
            lastLoginAt: Number(user.metadata?.lastLoginAt) || null,
            raw: user,
          }
        : null,
      isAuthenticated: Boolean(user),
      initializing,
      signingUp,
      login,
      signup,
      logout,
      updateProfile,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, initializing, signingUp, version, login, signup, logout, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
