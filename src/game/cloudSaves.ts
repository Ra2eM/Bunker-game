import {User} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {auth, db, handleFirestoreError, OperationType} from '../firebase';
import {SaveSummary} from './storage';
import {WorldState} from './types';
import {ensureWorldDefaults} from './world';

export interface CloudSaveRecord {
  id: string;
  ownerId: string;
  slotName: string;
  isAutoSave: boolean;
  day: number;
  rescuedCount: number;
  builtBunkersCount: number;
  locationTitle: string;
  schemaVersion: number;
  world: WorldState;
  updatedAtMs: number;
  createdAtMs: number;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export function makeSafeSaveId(raw?: string): string {
  if (raw && VALID_ID_RE.test(raw)) return raw;
  const cleaned = (raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 36);
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  const candidate = cleaned ? `${cleaned}_${stamp}` : `slot_${stamp}_${rand}`;
  return candidate.slice(0, 120);
}

function getLocationLabel(world: WorldState): string {
  if (world.scene === 'TENT_INTERIOR') {
    return 'Camp Tent';
  }
  if (world.chapter === 2) {
    return 'Sunstone Desert';
  }
  if (world.scene === 'BUNKER_INTERIOR') {
    const bunker = world.bunkers.find((b) => b.id === world.activeBunkerId);
    return (bunker?.name ?? 'Shelter 04').slice(0, 80);
  }
  if (world.scene === 'SHOP_INTERIOR') {
    const shop = world.shops.find((s) => s.id === world.activeShopId);
    return (shop?.name ?? 'Supply Shop').slice(0, 80);
  }
  return 'Wasteland Town';
}

export function serializeWorldForCloud(world: WorldState): WorldState {
  const compact: WorldState = {
    ...world,
    particles: [],
    floatingTexts: [],
    projectiles: [],
    lastMessage: null,
    lastMessageTimer: 0,
    activeInteraction: null,
  };
  // Strip undefined properties while preserving native JS Maps/Lists/primitives for Firestore
  return JSON.parse(JSON.stringify(compact)) as WorldState;
}

export function hydrateCloudWorld(rawWorld: WorldState): WorldState {
  return ensureWorldDefaults({
    ...rawWorld,
    particles: Array.isArray(rawWorld.particles) ? rawWorld.particles : [],
    floatingTexts: Array.isArray(rawWorld.floatingTexts)
      ? rawWorld.floatingTexts
      : [],
    projectiles: Array.isArray(rawWorld.projectiles)
      ? rawWorld.projectiles
      : [],
    lastMessage: 'Cloud save loaded.',
    lastMessageTimer: 3.2,
    causeOfDeath: null,
    activeInteraction: null,
  });
}

export async function ensureUserProfile(
  user: User,
  localStats?: SaveSummary
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeDisplayName = (user.displayName ?? 'Survivor').slice(0, 100);
  const safeEmail = (user.email ?? '').slice(0, 200);
  const safePhoto = (user.photoURL ?? '').slice(0, 500);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    console.warn('Temporary connection delay during user profile fetch; will sync when online.', error);
    return;
  }

  if (!snap || !snap.exists()) {
    try {
      await setDoc(ref, {
        uid: user.uid,
        displayName: safeDisplayName,
        email: safeEmail,
        photoURL: safePhoto,
        bestDay: Math.max(1, Math.min(9999, localStats?.bestDay ?? 1)),
        bestRescued: Math.max(0, Math.min(100, localStats?.bestRescued ?? 0)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  } else {
    const prev = snap.data();
    const bestDay = Math.max(
      Number(prev?.bestDay ?? 0),
      localStats?.bestDay ?? 0
    );
    const bestRescued = Math.max(
      Number(prev?.bestRescued ?? 0),
      localStats?.bestRescued ?? 0
    );
    try {
      await updateDoc(ref, {
        displayName: safeDisplayName,
        photoURL: safePhoto,
        bestDay: Math.min(9999, bestDay),
        bestRescued: Math.min(100, bestRescued),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }
}

export async function listCloudSaves(uid: string): Promise<CloudSaveRecord[]> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return [];
  const colPath = `users/${uid}/saves`;
  try {
    const q = query(
      collection(db, 'users', uid, 'saves'),
      where('ownerId', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    const records: CloudSaveRecord[] = snap.docs.map((d) => {
      const data = d.data();
      const updatedTs = data.updatedAt as Timestamp | undefined;
      const createdTs = data.createdAt as Timestamp | undefined;
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        slotName: String(data.slotName ?? d.id),
        isAutoSave: Boolean(data.isAutoSave),
        day: Number(data.day ?? 1),
        rescuedCount: Number(data.rescuedCount ?? 0),
        builtBunkersCount: Number(data.builtBunkersCount ?? 1),
        locationTitle: String(data.locationTitle ?? 'Shelter 04'),
        schemaVersion: Number(data.schemaVersion ?? 3),
        world: data.world as WorldState,
        updatedAtMs: updatedTs?.toMillis ? updatedTs.toMillis() : Date.now(),
        createdAtMs: createdTs?.toMillis ? createdTs.toMillis() : Date.now(),
      };
    });

    records.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return records;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveWorldToCloudSlot(
  uid: string,
  world: WorldState,
  opts: {
    saveId: string;
    slotName: string;
    isAutoSave: boolean;
  }
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;

  const safeId = makeSafeSaveId(opts.saveId);
  const safeName = (opts.slotName.trim() || 'Expedition Save').slice(0, 60);
  const docPath = `users/${uid}/saves/${safeId}`;
  const saveRef = doc(db, 'users', uid, 'saves', safeId);

  const rescuedCount = world.survivors.filter(
    (s) => s.status === 'IN_BUNKER'
  ).length;
  const builtBunkersCount = world.bunkers.filter((b) => b.built).length;
  const locationTitle = getLocationLabel(world);
  const cleanWorld = serializeWorldForCloud(world);

  let existingSnap;
  try {
    existingSnap = await getDoc(saveRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (existingSnap.exists()) {
    try {
      await updateDoc(saveRef, {
        slotName: safeName,
        isAutoSave: opts.isAutoSave,
        day: Math.max(1, Math.min(9999, Math.round(world.day))),
        rescuedCount: Math.max(0, Math.min(100, rescuedCount)),
        builtBunkersCount: Math.max(0, Math.min(20, builtBunkersCount)),
        locationTitle,
        schemaVersion: 3,
        world: cleanWorld,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  } else {
    try {
      await setDoc(saveRef, {
        ownerId: uid,
        slotName: safeName,
        isAutoSave: opts.isAutoSave,
        day: Math.max(1, Math.min(9999, Math.round(world.day))),
        rescuedCount: Math.max(0, Math.min(100, rescuedCount)),
        builtBunkersCount: Math.max(0, Math.min(20, builtBunkersCount)),
        locationTitle,
        schemaVersion: 3,
        world: cleanWorld,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }
}

export async function renameCloudSaveSlot(
  uid: string,
  saveId: string,
  newName: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  if (!VALID_ID_RE.test(saveId)) return;
  const safeName = newName.trim().slice(0, 60);
  if (!safeName) return;

  const docPath = `users/${uid}/saves/${saveId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'saves', saveId), {
      slotName: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteCloudSaveSlot(
  uid: string,
  saveId: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  if (!VALID_ID_RE.test(saveId)) return;

  const docPath = `users/${uid}/saves/${saveId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'saves', saveId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
