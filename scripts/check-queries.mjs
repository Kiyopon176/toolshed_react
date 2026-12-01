// Smoke test: runs representative catalog queries (search + filters + sort)
// against Firestore to make sure every combination is served by the indexes.
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, query, where, orderBy, limit, getDocs, getCountFromServer } from 'firebase/firestore';

const env = process.env;
const db = getFirestore(initializeApp({ apiKey: env.VITE_FIREBASE_API_KEY, projectId: env.VITE_FIREBASE_PROJECT_ID, appId: env.VITE_FIREBASE_APP_ID }));
const tools = collection(db, 'tools');

const cases = {
  'sort only': [orderBy('pricePerDay', 'asc')],
  'search + sort': [where('searchTokens', 'array-contains', 'dri'), orderBy('rating', 'desc')],
  'one filter + sort': [where('category', '==', 'drills'), orderBy('createdAt', 'desc')],
  'three filters + sort': [where('powerSource', '==', 'corded'), where('condition', '==', 'good'), where('priceTier', '==', 'standard'), orderBy('pricePerDay', 'desc')],
  'all filters + search + sort': [
    where('searchTokens', 'array-contains', 'sa'),
    where('category', '==', 'saws'),
    where('district', '==', 'Almaly'),
    where('condition', '==', 'good'),
    where('powerSource', '==', 'battery'),
    where('priceTier', '==', 'budget'),
    where('deliveryAvailable', '==', true),
    orderBy('nameLower', 'asc'),
  ],
};

let failed = 0;
for (const [name, constraints] of Object.entries(cases)) {
  try {
    const snap = await getDocs(query(tools, ...constraints, limit(5)));
    const count = await getCountFromServer(query(tools, ...constraints.filter((c) => c.type === 'where')));
    console.log(`OK   ${name}: page=${snap.size} total=${count.data().count}`);
  } catch (e) {
    failed++;
    console.log(`FAIL ${name}: ${e.message.split('\n')[0]}`);
  }
}
process.exit(failed ? 1 : 0);
