import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

/** Maps Firebase error codes to readable messages. */
export function authErrorMessage(error) {
  const map = {
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/invalid-email': 'The email address is not valid.',
    'auth/invalid-credential': 'Wrong email or password.',
    'auth/wrong-password': 'Wrong email or password.',
    'auth/user-not-found': 'Wrong email or password.',
    'auth/too-many-requests': 'Too many attempts. Please wait a minute and try again.',
    'auth/network-request-failed': 'Network error — check your connection.',
    'auth/weak-password': 'Password is too weak.',
  };
  return map[error?.code] ?? error?.message ?? 'Something went wrong.';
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
