import { collection, doc, query, orderBy, where, addDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import { readDocs, readDoc, requireOnline } from './firestoreHelpers';
import { NotFoundError } from './toolsService';

/**
 * Projects API — the secondary entity with full CRUD.
 * Stored at users/{uid}/projects/{projectId}; security rules restrict access to the owner.
 */
const projectsCol = (uid) => collection(db, 'users', uid, 'projects');

export async function listProjects(uid) {
  const { docs, fromCache } = await readDocs(query(projectsCol(uid), orderBy('createdAt', 'desc')));
  return { items: docs, fromCache };
}

export async function getProject(uid, projectId) {
  if (!projectId || projectId.includes('/')) throw new NotFoundError('Project not found');
  const project = await readDoc(doc(db, 'users', uid, 'projects', projectId));
  if (!project) throw new NotFoundError('Project not found');
  return project;
}

function clean(data) {
  return {
    title: data.title.trim(),
    description: (data.description || '').trim(),
    type: data.type,
    status: data.status,
    startDate: data.startDate,
    endDate: data.endDate,
    budget: Number(data.budget),
  };
}

export async function createProject(uid, data) {
  requireOnline();
  const now = Date.now();
  const payload = { ...clean(data), spent: 0, createdAt: now, updatedAt: now };
  const ref = await addDoc(projectsCol(uid), payload);
  return { id: ref.id, ...payload };
}

export async function updateProject(uid, projectId, data) {
  requireOnline();
  const payload = { ...clean(data), updatedAt: Date.now() };
  await updateDoc(doc(db, 'users', uid, 'projects', projectId), payload);
  return payload;
}

/** Deleting is blocked while the project still has tools out (booked, not returned). */
export async function deleteProject(uid, projectId) {
  requireOnline();
  const { docs } = await readDocs(
    query(collection(db, 'rentals'), where('userId', '==', uid), where('projectId', '==', projectId), where('status', '==', 'booked')),
  );
  if (docs.length) {
    throw new Error(`This project still has ${docs.length} open rental(s). Return or cancel them first.`);
  }
  await deleteDoc(doc(db, 'users', uid, 'projects', projectId));
}
