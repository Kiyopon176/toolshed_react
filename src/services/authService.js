import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

/** Maps Firebase error codes to i18n keys (translated by the UI). */
export function authErrorMessage(error) {
  const map = {
    'auth/email-already-in-use': 'errors.auth.emailInUse',
    'auth/invalid-email': 'errors.auth.invalidEmail',
    'auth/invalid-credential': 'errors.auth.wrongCredentials',
    'auth/wrong-password': 'errors.auth.wrongCredentials',
    'auth/user-not-found': 'errors.auth.wrongCredentials',
    'auth/too-many-requests': 'errors.auth.tooMany',
    'auth/network-request-failed': 'errors.auth.network',
    'auth/weak-password': 'errors.auth.weakPassword',
  };
  return map[error?.code] ?? error?.message ?? 'errors.generic';
}

export const authService = {
  subscribe(callback) {
    return onAuthStateChanged(auth, callback);
  },

  async signup({ name, email, password }) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    // Create the private user profile document.
    await setDoc(doc(db, 'users', cred.user.uid), {
      displayName: name,
      email,
      district: '',
      createdAt: Date.now(),
    });
    return cred.user;
  },

  async login({ email, password }) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  },

  logout() {
    return signOut(auth);
  },

  async getProfile(uid) {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? snap.data() : null;
  },

  async updateProfile(user, { displayName, district }) {
    await updateProfile(user, { displayName });
    await setDoc(doc(db, 'users', user.uid), { displayName, district, email: user.email }, { merge: true });
  },
};
