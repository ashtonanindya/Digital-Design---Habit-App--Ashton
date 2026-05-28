import { db, handleFirestoreError, OperationType } from './firebase';
import { UserProfile, ForestPlant, ShopItem, BossState, QuestTask } from '../types';
import { 
  doc, 
  getDoc, 
  setDoc, 
  deleteDoc, 
  collection, 
  getDocs, 
  writeBatch 
} from 'firebase/firestore';

// Core Invariants: All operations must map to the corresponding authorized paths.

// 1. User Profile Sync
export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(userId: string, profile: UserProfile): Promise<void> {
  const path = `users/${userId}`;
  try {
    await setDoc(doc(db, 'users', userId), profile);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// 2. Plants Sync
export async function fetchPlantsAll(userId: string): Promise<ForestPlant[]> {
  const path = `users/${userId}/plants`;
  try {
    const querySnapshot = await getDocs(collection(db, 'users', userId, 'plants'));
    const list: ForestPlant[] = [];
    querySnapshot.forEach((docSnap) => {
      list.push(docSnap.data() as ForestPlant);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePlant(userId: string, plant: ForestPlant): Promise<void> {
  const path = `users/${userId}/plants/${plant.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'plants', plant.id), plant);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function savePlantsBatch(userId: string, plants: ForestPlant[]): Promise<void> {
  const path = `users/${userId}/plants`;
  try {
    const batch = writeBatch(db);
    plants.forEach((plant) => {
      const docRef = doc(db, 'users', userId, 'plants', plant.id);
      batch.set(docRef, plant);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePlant(userId: string, plantId: string): Promise<void> {
  const path = `users/${userId}/plants/${plantId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'plants', plantId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// 3. Shop Items Sync
export async function fetchShopItemsAll(userId: string): Promise<ShopItem[]> {
  const path = `users/${userId}/shopItems`;
  try {
    const querySnapshot = await getDocs(collection(db, 'users', userId, 'shopItems'));
    const list: ShopItem[] = [];
    querySnapshot.forEach((docSnap) => {
      list.push(docSnap.data() as ShopItem);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveShopItem(userId: string, item: ShopItem): Promise<void> {
  const path = `users/${userId}/shopItems/${item.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'shopItems', item.id), item);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveShopItemsBatch(userId: string, items: ShopItem[]): Promise<void> {
  const path = `users/${userId}/shopItems`;
  try {
    const batch = writeBatch(db);
    items.forEach((item) => {
      const docRef = doc(db, 'users', userId, 'shopItems', item.id);
      batch.set(docRef, item);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// 4. Boss State Sync
export async function fetchBossState(userId: string): Promise<BossState | null> {
  const path = `users/${userId}/bossState/current`;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'bossState', 'current'));
    if (snap.exists()) {
      return snap.data() as BossState;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveBossState(userId: string, boss: BossState): Promise<void> {
  const path = `users/${userId}/bossState/current`;
  try {
    await setDoc(doc(db, 'users', userId, 'bossState', 'current'), boss);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// 5. Quest Tasks Sync
export async function fetchTasksAll(userId: string): Promise<QuestTask[]> {
  const path = `users/${userId}/tasks`;
  try {
    const querySnapshot = await getDocs(collection(db, 'users', userId, 'tasks'));
    const list: QuestTask[] = [];
    querySnapshot.forEach((docSnap) => {
      list.push(docSnap.data() as QuestTask);
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveTask(userId: string, task: QuestTask): Promise<void> {
  const path = `users/${userId}/tasks/${task.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'tasks', String(task.id)), task);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveTasksBatch(userId: string, tasks: QuestTask[]): Promise<void> {
  const path = `users/${userId}/tasks`;
  try {
    const batch = writeBatch(db);
    tasks.forEach((task) => {
      const docRef = doc(db, 'users', userId, 'tasks', String(task.id));
      batch.set(docRef, task);
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
