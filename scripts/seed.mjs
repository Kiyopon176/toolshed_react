// Seeds the Firestore `tools` collection through the public client API.
// Each demo neighbour account signs up (or signs in) and lists its own tools,
// so the data goes through the same security rules as the real app.
//
// Usage: npm run seed            (requires .env with VITE_FIREBASE_* and SEED_PASSWORD)
//        npm run seed -- --reset (deletes the neighbours' existing tools first)
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, signOut } from 'firebase/auth';
import { getFirestore, collection, writeBatch, doc, query, where, getDocs } from 'firebase/firestore';
import { generateTools, NEIGHBOURS } from './seedData.mjs';

const env = process.env;
const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);
const password = env.SEED_PASSWORD;
if (!password) throw new Error('SEED_PASSWORD is not set');
const reset = process.argv.includes('--reset');

async function login(neighbour) {
  try {
    const cred = await createUserWithEmailAndPassword(auth, neighbour.email, password);
    await updateProfile(cred.user, { displayName: neighbour.name });
    return cred.user;
  } catch (e) {
    if (e.code !== 'auth/email-already-in-use') throw e;
    return (await signInWithEmailAndPassword(auth, neighbour.email, password)).user;
  }
}

const tools = generateTools();
let total = 0;

for (let i = 0; i < NEIGHBOURS.length; i++) {
  const user = await login(NEIGHBOURS[i]);
  const existing = await getDocs(query(collection(db, 'tools'), where('ownerId', '==', user.uid)));
  if (existing.size && !reset) {
    console.log(`${NEIGHBOURS[i].name}: already has ${existing.size} tools, skipping (use --reset)`);
    total += existing.size;
    await signOut(auth);
    continue;
  }
  const batch = writeBatch(db);
  existing.forEach((d) => batch.delete(d.ref));
  const mine = tools.filter((t) => t.ownerIndex === i);
  for (const { ownerIndex, ...tool } of mine) {
    batch.set(doc(collection(db, 'tools')), { ...tool, ownerId: user.uid });
  }
  await batch.commit();
  total += mine.length;
  console.log(`${NEIGHBOURS[i].name}: listed ${mine.length} tools`);
  await signOut(auth);
}

console.log(`Done. Catalog size: ${total}`);
process.exit(0);
