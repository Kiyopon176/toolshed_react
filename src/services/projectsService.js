import { collection, doc, query, orderBy, where, addDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import { readDocs, readDoc, requireOnline } from './firestoreHelpers';
import { NotFoundError, AppError } from './toolsService';
import { spentOnProject, isOpen } from '../utils/rentalLogic';

/**
 * Projects API — the secondary entity with full CRUD.
 * Stored at users/{uid}/projects/{projectId}; security rules restrict access to the owner.
 * `spent` is derived from the user's rentals (never stored), so it is always consistent.
 */
const projectsCol = (uid) => collection(db, 'users', uid, 'projects');
const myRentals = (uid) => readDocs(query(collection(db, 'rentals'), where('userId', '==', uid)));

export async function listProjects(uid) {
  const [projects, rentals] = await Promise.all([readDocs(query(projectsCol(uid), orderBy('createdAt', 'desc'))), myRentals(uid)]);
  return {
    items: projects.docs.map((p) => ({ ...p, spent: spentOnProject(rentals.docs, p.id) })),
    fromCache: projects.fromCache,
  };
}

export async function getProject(uid, projectId) {
  if (!projectId || projectId.includes('/')) throw new NotFoundError('Project not found');
  const [project, rentals] = await Promise.all([
    readDoc(doc(db, 'users', uid, 'projects', projectId)),
    readDocs(query(collection(db, 'rentals'), where('userId', '==', uid), where('projectId', '==', projectId))),
  ]);
  if (!project) throw new NotFoundError('Project not found');
  return { ...project, spent: spentOnProject(rentals.docs, projectId) };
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
  const payload = { ...clean(data), createdAt: now, updatedAt: now };
  const ref = await addDoc(projectsCol(uid), payload);
  return { id: ref.id, ...payload, spent: 0 };
}

export async function updateProject(uid, projectId, data) {
  requireOnline();
  const payload = { ...clean(data), updatedAt: Date.now() };
  await updateDoc(doc(db, 'users', uid, 'projects', projectId), payload);
  return payload;
}

/** Deleting is blocked while the project still has open rentals (requested, approved or tools out). */
export async function deleteProject(uid, projectId) {
  requireOnline();
  const { docs } = await readDocs(query(collection(db, 'rentals'), where('userId', '==', uid), where('projectId', '==', projectId)));
  const open = docs.filter(isOpen);
  if (open.length) throw new AppError('errors.openRentals', { count: open.length });
  await deleteDoc(doc(db, 'users', uid, 'projects', projectId));
}
