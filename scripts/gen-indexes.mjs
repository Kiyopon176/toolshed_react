// Generates firestore.indexes.json.
// The tools list query combines equality filters (+ optional array-contains search)
// with one orderBy. Firestore merges composite indexes of the form
// (filterField, sortField) for multi-filter queries, so we need one index per
// (filter field × sort field × direction).
import fs from 'node:fs';

const filterFields = ['category', 'district', 'condition', 'powerSource', 'priceTier', 'deliveryAvailable'];
const sortFields = ['pricePerDay', 'rating', 'createdAt', 'nameLower'];
const directions = ['ASCENDING', 'DESCENDING'];

const indexes = [];
for (const sort of sortFields) {
  for (const order of directions) {
    for (const f of filterFields) {
      indexes.push({
        collectionGroup: 'tools',
        queryScope: 'COLLECTION',
        fields: [
          { fieldPath: f, order: 'ASCENDING' },
          { fieldPath: sort, order },
        ],
      });
    }
    indexes.push({
      collectionGroup: 'tools',
      queryScope: 'COLLECTION',
      fields: [
        { fieldPath: 'searchTokens', arrayConfig: 'CONTAINS' },
        { fieldPath: sort, order },
      ],
    });
  }
}

fs.writeFileSync('firestore.indexes.json', JSON.stringify({ indexes, fieldOverrides: [] }, null, 2) + '\n');
console.log(`Wrote ${indexes.length} indexes`);
