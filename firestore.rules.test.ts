/**
 * Verification specification for Dirty Dozen adversarial payloads against firestore.rules.
 * Used with @firebase/rules-unit-testing when running in a local Firestore emulator.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read of Cloud Save',
    collectionPath: 'users/userA/saves/autosave',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Profile Write',
    collectionPath: 'users/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User Profile PII Read',
    collectionPath: 'users/userA',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Users Collection List Scrape',
    collectionPath: 'users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Profile Identity Spoofing (uid mismatch)',
    collectionPath: 'users/userB',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Ghost Field on Save Create',
    collectionPath: 'users/userA/saves/slot_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned Save Without Parent UserProfile',
    collectionPath: 'users/userA/saves/slot_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Cross-Owner Save Injection',
    collectionPath: 'users/userA/saves/slot_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Path ID Poisoning (invalid characters)',
    collectionPath: 'users/userA/saves/bad$id!',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client Timestamp Forgery',
    collectionPath: 'users/userA/saves/slot_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Immutable ownerId / createdAt Mutation',
    collectionPath: 'users/userA/saves/slot_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Value Poisoning (oversized slotName or JSON string world)',
    collectionPath: 'users/userA/saves/slot_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
];
