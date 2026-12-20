import { User } from 'firebase/auth';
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
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  COLOR_PALETTES,
  DEFAULT_MONTHLY_BUDGET,
  FIELD_LIMITS,
  generateId,
  getDefaultCategories,
  getDefaultRoutineItems,
  getDefaultTransactions,
  normalizePlatform,
  sanitizeImageUrl,
  sanitizeInitialBalances,
} from './constants';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  Category,
  InitialBalances,
  PaymentPlatform,
  RoutineItem,
  SavingVisualMode,
  Transaction,
  TransactionType,
} from '../types/finance';

function clampMoney(value: number, allowZero: boolean): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return allowZero ? 0 : 1;
  const rounded = Math.round(n);
  if (allowZero) {
    return Math.min(FIELD_LIMITS.MAX_MONEY, Math.max(0, rounded));
  }
  return Math.min(FIELD_LIMITS.MAX_MONEY, Math.max(1, rounded));
}

function clampString(value: string, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

function sanitizePaletteIndex(index: number): number {
  const n = Math.floor(Number(index) || 0);
  return Math.min(COLOR_PALETTES.length - 1, Math.max(0, n));
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeEmail = clampString(user.email || '', FIELD_LIMITS.EMAIL_MAX);
  const safeDisplayName = clampString(user.displayName || '', FIELD_LIMITS.DISPLAY_NAME_MAX);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: safeEmail,
        displayName: safeDisplayName,
        monthlyBudget: DEFAULT_MONTHLY_BUDGET,
        soundEnabled: true,
        seeded: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const data = snap.data();
    if (data.email !== safeEmail || data.displayName !== safeDisplayName) {
      await updateDoc(ref, {
        email: safeEmail,
        displayName: safeDisplayName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedInitialWorkspace(
  uid: string,
  includeDemoTransactions: boolean,
  initialBalances?: InitialBalances,
): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    const defaultCats = getDefaultCategories(uid);
    for (const cat of defaultCats) {
      const catRef = doc(db, 'users', uid, 'categories', cat.id);
      batch.set(catRef, {
        ownerId: uid,
        name: clampString(cat.name, FIELD_LIMITS.CATEGORY_NAME_MAX),
        emoji: clampString(cat.emoji, FIELD_LIMITS.CATEGORY_EMOJI_MAX),
        imageUrl: sanitizeImageUrl(cat.imageUrl),
        desc: clampString(cat.desc, FIELD_LIMITS.CATEGORY_DESC_MAX),
        limit: clampMoney(cat.limit, true),
        paletteIndex: sanitizePaletteIndex(cat.paletteIndex),
        sortOrder: Math.min(FIELD_LIMITS.MAX_SORT_ORDER, Math.max(0, cat.sortOrder)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (includeDemoTransactions) {
      const defaultTxs = getDefaultTransactions(uid);
      for (const tx of defaultTxs) {
        const txRef = doc(db, 'users', uid, 'transactions', tx.id);
        batch.set(txRef, {
          ownerId: uid,
          type: tx.type,
          title: clampString(tx.title, FIELD_LIMITS.TX_TITLE_MAX),
          amount: clampMoney(tx.amount, false),
          categoryId: tx.type === 'expense' ? tx.categoryId : '',
          platform: normalizePlatform(tx.platform),
          imageUrl: sanitizeImageUrl(tx.imageUrl),
          date: tx.date,
          monthKey: tx.date.slice(0, 7),
          store: clampString(tx.store, FIELD_LIMITS.TX_STORE_MAX),
          note: clampString(tx.note, FIELD_LIMITS.TX_NOTE_MAX),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const defaultRoutines = getDefaultRoutineItems(uid);
      for (const item of defaultRoutines) {
        const rtnRef = doc(db, 'users', uid, 'routineItems', item.id);
        batch.set(rtnRef, {
          ownerId: uid,
          title: clampString(item.title, FIELD_LIMITS.TX_TITLE_MAX),
          defaultAmount: clampMoney(item.defaultAmount, false),
          categoryId: item.categoryId,
          platform: normalizePlatform(item.platform),
          imageUrl: sanitizeImageUrl(item.imageUrl),
          store: clampString(item.store, FIELD_LIMITS.TX_STORE_MAX),
          note: clampString(item.note, FIELD_LIMITS.TX_NOTE_MAX),
          intervalMonths: Math.min(24, Math.max(1, Math.round(item.intervalMonths))),
          lastPurchasedDate: item.lastPurchasedDate,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const safeBalances = sanitizeInitialBalances(initialBalances);
    batch.update(doc(db, 'users', uid), {
      seeded: true,
      monthlyBudget: DEFAULT_MONTHLY_BUDGET,
      initialBalances: safeBalances,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function updateInitialBalances(
  uid: string,
  balances: InitialBalances,
): Promise<void> {
  const path = `users/${uid}`;
  const safeBalances = sanitizeInitialBalances(balances);
  try {
    await updateDoc(doc(db, 'users', uid), {
      initialBalances: safeBalances,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateMonthlyBudget(uid: string, monthlyBudget: number): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      monthlyBudget: clampMoney(monthlyBudget, true),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateSoundEnabled(uid: string, soundEnabled: boolean): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      soundEnabled: Boolean(soundEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CategoryInput {
  id?: string;
  name: string;
  emoji: string;
  imageUrl?: string;
  desc: string;
  limit: number;
  paletteIndex: number;
  sortOrder: number;
}

export async function saveCategory(uid: string, input: CategoryInput): Promise<string> {
  const catId = input.id && FIELD_LIMITS.ID_PATTERN.test(input.id) ? input.id : generateId('cat');
  const path = `users/${uid}/categories/${catId}`;
  const safeName = clampString(input.name, FIELD_LIMITS.CATEGORY_NAME_MAX);
  const safeEmoji = clampString(input.emoji, FIELD_LIMITS.CATEGORY_EMOJI_MAX) || '🎀';
  const safeImageUrl = sanitizeImageUrl(input.imageUrl);
  const safeDesc = clampString(input.desc, FIELD_LIMITS.CATEGORY_DESC_MAX);
  const safeLimit = clampMoney(input.limit, true);
  const safePalette = sanitizePaletteIndex(input.paletteIndex);
  const safeSort = Math.min(FIELD_LIMITS.MAX_SORT_ORDER, Math.max(0, Math.round(input.sortOrder)));

  if (!safeName) {
    throw new Error('Nama kategori tidak boleh kosong.');
  }

  try {
    const ref = doc(db, 'users', uid, 'categories', catId);
    if (input.id) {
      await updateDoc(ref, {
        name: safeName,
        emoji: safeEmoji,
        imageUrl: safeImageUrl,
        desc: safeDesc,
        limit: safeLimit,
        paletteIndex: safePalette,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        name: safeName,
        emoji: safeEmoji,
        imageUrl: safeImageUrl,
        desc: safeDesc,
        limit: safeLimit,
        paletteIndex: safePalette,
        sortOrder: safeSort,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return catId;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function reorderCategories(uid: string, orderedIds: string[]): Promise<void> {
  const path = `users/${uid}/categories`;
  if (orderedIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    orderedIds.forEach((catId, index) => {
      if (!FIELD_LIMITS.ID_PATTERN.test(catId)) return;
      const safeOrder = Math.min(FIELD_LIMITS.MAX_SORT_ORDER, Math.max(0, index));
      batch.update(doc(db, path, catId), {
        sortOrder: safeOrder,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function countTransactionsForCategory(uid: string, categoryId: string): Promise<number> {
  const path = `users/${uid}/transactions`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      where('categoryId', '==', categoryId),
      limit(500),
    );
    const snap = await getDocs(q);
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteCategoryAndReassign(
  uid: string,
  categoryId: string,
  fallbackCategoryId: string,
): Promise<number> {
  const txPath = `users/${uid}/transactions`;
  const rtnPath = `users/${uid}/routineItems`;
  try {
    const [txSnap, rtnSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, txPath),
          where('ownerId', '==', uid),
          where('categoryId', '==', categoryId),
          limit(500),
        ),
      ),
      getDocs(
        query(
          collection(db, rtnPath),
          where('ownerId', '==', uid),
          where('categoryId', '==', categoryId),
          limit(200),
        ),
      ),
    ]);

    const refsToReassign = [...txSnap.docs.map((d) => d.ref), ...rtnSnap.docs.map((d) => d.ref)];
    const chunkSize = 400;
    for (let i = 0; i < refsToReassign.length; i += chunkSize) {
      const batch = writeBatch(db);
      const chunk = refsToReassign.slice(i, i + chunkSize);
      chunk.forEach((ref) => {
        batch.update(ref, {
          categoryId: fallbackCategoryId,
          updatedAt: serverTimestamp(),
        });
      });
      if (i + chunkSize >= refsToReassign.length) {
        batch.delete(doc(db, 'users', uid, 'categories', categoryId));
      }
      await batch.commit();
    }

    if (refsToReassign.length === 0) {
      await deleteDoc(doc(db, 'users', uid, 'categories', categoryId));
    }

    return txSnap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/categories/${categoryId}`);
  }
}

export interface TransactionInput {
  id?: string;
  type: TransactionType;
  title: string;
  amount: number;
  categoryId: string;
  platform: PaymentPlatform;
  imageUrl?: string;
  date: string;
  store: string;
  note: string;
}

export async function saveTransaction(uid: string, input: TransactionInput): Promise<string> {
  const txId = input.id && FIELD_LIMITS.ID_PATTERN.test(input.id) ? input.id : generateId('tx');
  const path = `users/${uid}/transactions/${txId}`;
  const safeTitle = clampString(input.title, FIELD_LIMITS.TX_TITLE_MAX);
  const safeAmount = clampMoney(input.amount, false);
  const safeDate = txSafeDate(input.date);
  const safeMonthKey = safeDate.slice(0, 7);
  const safeStore = clampString(input.store, FIELD_LIMITS.TX_STORE_MAX);
  const safeNote = clampString(input.note, FIELD_LIMITS.TX_NOTE_MAX);
  const safeCatId = input.type === 'expense' ? input.categoryId.trim() : '';
  const safePlatform = normalizePlatform(input.platform);
  const safeImageUrl = sanitizeImageUrl(input.imageUrl);

  if (!safeTitle || !FIELD_LIMITS.DATE_PATTERN.test(safeDate) || !FIELD_LIMITS.MONTH_KEY_PATTERN.test(safeMonthKey)) {
    throw new Error('Data transaksi tidak valid.');
  }
  if (input.type === 'expense' && (!safeCatId || !FIELD_LIMITS.ID_PATTERN.test(safeCatId))) {
    throw new Error('Pilih kategori yang valid.');
  }

  try {
    const ref = doc(db, 'users', uid, 'transactions', txId);
    if (input.id) {
      await updateDoc(ref, {
        type: input.type,
        title: safeTitle,
        amount: safeAmount,
        categoryId: safeCatId,
        platform: safePlatform,
        imageUrl: safeImageUrl,
        date: safeDate,
        monthKey: safeMonthKey,
        store: safeStore,
        note: safeNote,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        type: input.type,
        title: safeTitle,
        amount: safeAmount,
        categoryId: safeCatId,
        platform: safePlatform,
        imageUrl: safeImageUrl,
        date: safeDate,
        monthKey: safeMonthKey,
        store: safeStore,
        note: safeNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return txId;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

function txSafeDate(val: string): string {
  return String(val ?? '').trim();
}

export async function deleteTransaction(uid: string, txId: string): Promise<void> {
  const path = `users/${uid}/transactions/${txId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'transactions', txId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllTransactions(uid: string): Promise<void> {
  const path = `users/${uid}/transactions`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(500));
    const snap = await getDocs(q);
    if (snap.empty) return;

    const docs = snap.docs;
    const chunkSize = 400;
    for (let i = 0; i < docs.length; i += chunkSize) {
      const batch = writeBatch(db);
      docs.slice(i, i + chunkSize).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resetDemoData(uid: string, existingCategories: Category[], _existingTransactions: Transaction[]): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    const txSnap = await getDocs(
      query(collection(db, 'users', uid, 'transactions'), where('ownerId', '==', uid), limit(500)),
    );
    const catSnap = await getDocs(
      query(collection(db, 'users', uid, 'categories'), where('ownerId', '==', uid), limit(200)),
    );

    const defaultCats = getDefaultCategories(uid);
    const defaultCatIds = new Set(defaultCats.map((c) => c.id));
    const defaultTxs = getDefaultTransactions(uid);

    // Delete old transactions first so existsAfter doesn't conflict with removed custom categories
    if (!txSnap.empty) {
      const txBatch = writeBatch(db);
      txSnap.docs.forEach((d) => txBatch.delete(d.ref));
      await txBatch.commit();
    }

    const seedBatch = writeBatch(db);
    // Delete obsolete custom categories not in default set
    catSnap.docs.forEach((d) => {
      if (!defaultCatIds.has(d.id)) {
        seedBatch.delete(d.ref);
      }
    });

    // Upsert default categories
    const existingCatIds = new Set(catSnap.docs.map((d) => d.id));
    existingCategories.forEach((c) => existingCatIds.add(c.id));

    for (const cat of defaultCats) {
      const catRef = doc(db, 'users', uid, 'categories', cat.id);
      if (existingCatIds.has(cat.id) && catSnap.docs.some((d) => d.id === cat.id)) {
        seedBatch.update(catRef, {
          name: cat.name,
          emoji: cat.emoji,
          imageUrl: sanitizeImageUrl(cat.imageUrl),
          desc: cat.desc,
          limit: cat.limit,
          paletteIndex: cat.paletteIndex,
          sortOrder: cat.sortOrder,
          updatedAt: serverTimestamp(),
        });
      } else {
        seedBatch.set(catRef, {
          ownerId: uid,
          name: cat.name,
          emoji: cat.emoji,
          imageUrl: sanitizeImageUrl(cat.imageUrl),
          desc: cat.desc,
          limit: cat.limit,
          paletteIndex: cat.paletteIndex,
          sortOrder: cat.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const tx of defaultTxs) {
      const txRef = doc(db, 'users', uid, 'transactions', tx.id);
      seedBatch.set(txRef, {
        ownerId: uid,
        type: tx.type,
        title: tx.title,
        amount: tx.amount,
        categoryId: tx.categoryId,
        platform: normalizePlatform(tx.platform),
        imageUrl: sanitizeImageUrl(tx.imageUrl),
        date: tx.date,
        monthKey: tx.monthKey,
        store: tx.store,
        note: tx.note,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const rtnSnap = await getDocs(
      query(collection(db, 'users', uid, 'routineItems'), where('ownerId', '==', uid), limit(200)),
    );
    if (!rtnSnap.empty) {
      const rtnDelBatch = writeBatch(db);
      rtnSnap.docs.forEach((d) => rtnDelBatch.delete(d.ref));
      await rtnDelBatch.commit();
    }

    const defaultRoutines = getDefaultRoutineItems(uid);
    for (const item of defaultRoutines) {
      const rtnRef = doc(db, 'users', uid, 'routineItems', item.id);
      seedBatch.set(rtnRef, {
        ownerId: uid,
        title: clampString(item.title, FIELD_LIMITS.TX_TITLE_MAX),
        defaultAmount: clampMoney(item.defaultAmount, false),
        categoryId: item.categoryId,
        platform: normalizePlatform(item.platform),
        imageUrl: sanitizeImageUrl(item.imageUrl),
        store: clampString(item.store, FIELD_LIMITS.TX_STORE_MAX),
        note: clampString(item.note, FIELD_LIMITS.TX_NOTE_MAX),
        intervalMonths: item.intervalMonths,
        lastPurchasedDate: item.lastPurchasedDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    seedBatch.update(doc(db, 'users', uid), {
      seeded: true,
      monthlyBudget: DEFAULT_MONTHLY_BUDGET,
      updatedAt: serverTimestamp(),
    });

    await seedBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export interface RoutineItemInput {
  id?: string;
  title: string;
  defaultAmount: number;
  categoryId: string;
  platform: PaymentPlatform;
  imageUrl?: string;
  store: string;
  note: string;
  intervalMonths: number;
  lastPurchasedDate?: string;
}

export async function saveRoutineItem(uid: string, input: RoutineItemInput): Promise<string> {
  const itemId = input.id && FIELD_LIMITS.ID_PATTERN.test(input.id) ? input.id : generateId('rtn');
  const path = `users/${uid}/routineItems/${itemId}`;
  const safeTitle = clampString(input.title, FIELD_LIMITS.TX_TITLE_MAX);
  const safeAmount = clampMoney(input.defaultAmount, false);
  const safeCatId = input.categoryId.trim();
  const safePlatform = normalizePlatform(input.platform);
  const safeImageUrl = sanitizeImageUrl(input.imageUrl);
  const safeStore = clampString(input.store, FIELD_LIMITS.TX_STORE_MAX);
  const safeNote = clampString(input.note, FIELD_LIMITS.TX_NOTE_MAX);
  const safeInterval = Math.min(24, Math.max(1, Math.round(Number(input.intervalMonths) || 1)));
  const safeLastDate =
    input.lastPurchasedDate && FIELD_LIMITS.DATE_PATTERN.test(input.lastPurchasedDate)
      ? input.lastPurchasedDate
      : '';

  if (!safeTitle || !safeCatId || !FIELD_LIMITS.ID_PATTERN.test(safeCatId)) {
    throw new Error('Nama barang dan kategori wajib diisi.');
  }

  try {
    const ref = doc(db, 'users', uid, 'routineItems', itemId);
    if (input.id) {
      await updateDoc(ref, {
        title: safeTitle,
        defaultAmount: safeAmount,
        categoryId: safeCatId,
        platform: safePlatform,
        imageUrl: safeImageUrl,
        store: safeStore,
        note: safeNote,
        intervalMonths: safeInterval,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        title: safeTitle,
        defaultAmount: safeAmount,
        categoryId: safeCatId,
        platform: safePlatform,
        imageUrl: safeImageUrl,
        store: safeStore,
        note: safeNote,
        intervalMonths: safeInterval,
        lastPurchasedDate: safeLastDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return itemId;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteRoutineItem(uid: string, itemId: string): Promise<void> {
  const path = `users/${uid}/routineItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'routineItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordRoutineRepurchase(
  uid: string,
  routineItem: RoutineItem,
  txInput: Omit<TransactionInput, 'id'>,
  syncTemplatePrice: boolean,
): Promise<string> {
  const txId = generateId('tx');
  const txPath = `users/${uid}/transactions/${txId}`;
  const safeTitle = clampString(txInput.title, FIELD_LIMITS.TX_TITLE_MAX);
  const safeAmount = clampMoney(txInput.amount, false);
  const safeDate = txInput.date.trim();
  const safeMonthKey = safeDate.slice(0, 7);
  const safePlatform = normalizePlatform(txInput.platform);
  const safeImageUrl = sanitizeImageUrl(txInput.imageUrl);
  const safeStore = clampString(txInput.store, FIELD_LIMITS.TX_STORE_MAX);
  const safeNote = clampString(txInput.note, FIELD_LIMITS.TX_NOTE_MAX);
  const safeCatId = txInput.categoryId.trim();

  if (!safeTitle || !FIELD_LIMITS.DATE_PATTERN.test(safeDate) || !FIELD_LIMITS.MONTH_KEY_PATTERN.test(safeMonthKey)) {
    throw new Error('Data transaksi tidak valid.');
  }
  if (!safeCatId || !FIELD_LIMITS.ID_PATTERN.test(safeCatId)) {
    throw new Error('Pilih kategori yang valid.');
  }

  try {
    const batch = writeBatch(db);
    const txRef = doc(db, 'users', uid, 'transactions', txId);
    batch.set(txRef, {
      ownerId: uid,
      type: 'expense',
      title: safeTitle,
      amount: safeAmount,
      categoryId: safeCatId,
      platform: safePlatform,
      imageUrl: safeImageUrl,
      date: safeDate,
      monthKey: safeMonthKey,
      store: safeStore,
      note: safeNote,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const rtnRef = doc(db, 'users', uid, 'routineItems', routineItem.id);
    const latestDate =
      !routineItem.lastPurchasedDate || safeDate >= routineItem.lastPurchasedDate
        ? safeDate
        : routineItem.lastPurchasedDate;

    if (syncTemplatePrice) {
      batch.update(rtnRef, {
        defaultAmount: safeAmount,
        platform: safePlatform,
        imageUrl: safeImageUrl,
        store: safeStore,
        note: safeNote,
        lastPurchasedDate: latestDate,
        updatedAt: serverTimestamp(),
      });
    } else if (latestDate !== routineItem.lastPurchasedDate) {
      batch.update(rtnRef, {
        lastPurchasedDate: latestDate,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return txId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, txPath);
  }
}

export async function seedSampleRoutineItems(uid: string, categories: Category[]): Promise<number> {
  const path = `users/${uid}/routineItems`;
  if (categories.length === 0) return 0;
  try {
    const fallbackCatId = categories[0].id;
    const catIds = new Set(categories.map((c) => c.id));
    const defaults = getDefaultRoutineItems(uid);
    const batch = writeBatch(db);

    for (const item of defaults) {
      const safeCatId = catIds.has(item.categoryId) ? item.categoryId : fallbackCatId;
      const ref = doc(db, 'users', uid, 'routineItems', item.id);
      batch.set(ref, {
        ownerId: uid,
        title: clampString(item.title, FIELD_LIMITS.TX_TITLE_MAX),
        defaultAmount: clampMoney(item.defaultAmount, false),
        categoryId: safeCatId,
        platform: normalizePlatform(item.platform),
        imageUrl: sanitizeImageUrl(item.imageUrl),
        store: clampString(item.store, FIELD_LIMITS.TX_STORE_MAX),
        note: clampString(item.note, FIELD_LIMITS.TX_NOTE_MAX),
        intervalMonths: item.intervalMonths,
        lastPurchasedDate: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return defaults.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateInitialSavingBalance(uid: string, amount: number): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      initialSavingBalance: clampMoney(amount, true),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface SavingGoalInput {
  id?: string;
  title: string;
  targetAmount: number;
  currentAmount?: number;
  emoji: string;
  visualMode: SavingVisualMode;
  paletteIndex: number;
  note: string;
}

export async function saveSavingGoal(uid: string, input: SavingGoalInput): Promise<string> {
  const goalId = input.id && FIELD_LIMITS.ID_PATTERN.test(input.id) ? input.id : generateId('sav');
  const path = `users/${uid}/savingGoals/${goalId}`;
  const safeTitle = clampString(input.title, FIELD_LIMITS.SAVING_TITLE_MAX);
  const safeTarget = clampMoney(input.targetAmount, true);
  const safeCurrent = clampMoney(input.currentAmount ?? 0, true);
  const safeEmoji = clampString(input.emoji, FIELD_LIMITS.CATEGORY_EMOJI_MAX) || '🫙';
  const safeMode: SavingVisualMode = input.visualMode === 'cat' ? 'cat' : 'jar';
  const safePalette = sanitizePaletteIndex(input.paletteIndex);
  const safeNote = clampString(input.note, FIELD_LIMITS.SAVING_NOTE_MAX);

  if (!safeTitle) {
    throw new Error('Nama celengan tabungan tidak boleh kosong.');
  }

  try {
    const ref = doc(db, 'users', uid, 'savingGoals', goalId);
    if (input.id) {
      const payload: Record<string, unknown> = {
        title: safeTitle,
        targetAmount: safeTarget,
        emoji: safeEmoji,
        visualMode: safeMode,
        paletteIndex: safePalette,
        note: safeNote,
        updatedAt: serverTimestamp(),
      };
      if (typeof input.currentAmount === 'number') {
        payload.currentAmount = safeCurrent;
      }
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        title: safeTitle,
        targetAmount: safeTarget,
        currentAmount: safeCurrent,
        emoji: safeEmoji,
        visualMode: safeMode,
        paletteIndex: safePalette,
        note: safeNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return goalId;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function recordSavingEntry(
  uid: string,
  goalId: string,
  previousAmount: number,
  payload: {
    action: 'deposit' | 'withdraw';
    amount: number;
    platform: PaymentPlatform;
    date: string;
    note: string;
  },
): Promise<number> {
  const safeAmount = clampMoney(payload.amount, false);
  const safePlatform = normalizePlatform(payload.platform);
  const safeDate = payload.date.trim();
  const safeNote = clampString(payload.note, FIELD_LIMITS.SAVING_ENTRY_NOTE_MAX);
  const entryId = generateId('sae');
  const goalPath = `users/${uid}/savingGoals/${goalId}`;

  if (!FIELD_LIMITS.ID_PATTERN.test(goalId) || !FIELD_LIMITS.DATE_PATTERN.test(safeDate)) {
    throw new Error('Data setoran tabungan tidak valid.');
  }

  const nextAmount =
    payload.action === 'deposit'
      ? Math.min(FIELD_LIMITS.MAX_MONEY, Math.max(0, Math.round(previousAmount + safeAmount)))
      : Math.max(0, Math.round(previousAmount - safeAmount));

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, goalPath), {
      currentAmount: nextAmount,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'savingEntries', entryId), {
      ownerId: uid,
      goalId,
      action: payload.action,
      amount: safeAmount,
      platform: safePlatform,
      date: safeDate,
      note: safeNote,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return nextAmount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, goalPath);
  }
}

export async function deleteSavingGoalWithEntries(uid: string, goalId: string): Promise<void> {
  const goalPath = `users/${uid}/savingGoals/${goalId}`;
  try {
    const entrySnap = await getDocs(
      query(
        collection(db, 'users', uid, 'savingEntries'),
        where('ownerId', '==', uid),
        where('goalId', '==', goalId),
        limit(300),
      ),
    );
    const batch = writeBatch(db);
    entrySnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, goalPath));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, goalPath);
  }
}
