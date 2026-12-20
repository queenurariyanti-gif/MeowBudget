export type TabId = 'dashboard' | 'transactions' | 'routine' | 'savings' | 'categories' | 'analytics';

export type TransactionType = 'expense' | 'income';

export type PaymentPlatform = 'seabank' | 'gopay' | 'cash';

export type SavingVisualMode = 'jar' | 'cat';

export interface ColorPalette {
  name: string;
  color: string;
  bg: string;
  border: string;
  text: string;
}

export interface PlatformMeta {
  id: PaymentPlatform;
  label: string;
  emoji: string;
  color: string;
  bg: string;
  border: string;
  text: string;
}

export interface InitialBalances {
  seabank: number;
  gopay: number;
  cash: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  monthlyBudget: number;
  soundEnabled: boolean;
  seeded: boolean;
  initialBalances?: InitialBalances;
  initialSavingBalance?: number;
}

export interface Category {
  id: string;
  ownerId: string;
  name: string;
  emoji: string;
  desc: string;
  limit: number;
  paletteIndex: number;
  sortOrder: number;
  imageUrl?: string;
}

export interface Transaction {
  id: string;
  ownerId: string;
  type: TransactionType;
  title: string;
  amount: number;
  categoryId: string;
  date: string;
  monthKey: string;
  store: string;
  note: string;
  platform?: PaymentPlatform;
  imageUrl?: string;
}

export interface RoutineItem {
  id: string;
  ownerId: string;
  title: string;
  defaultAmount: number;
  categoryId: string;
  store: string;
  note: string;
  intervalMonths: number;
  lastPurchasedDate: string;
  platform?: PaymentPlatform;
  imageUrl?: string;
}

export interface SavingGoal {
  id: string;
  ownerId: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  emoji: string;
  visualMode: SavingVisualMode;
  paletteIndex: number;
  note: string;
}

export interface SavingEntry {
  id: string;
  ownerId: string;
  goalId: string;
  action: 'deposit' | 'withdraw';
  amount: number;
  platform: PaymentPlatform;
  date: string;
  note: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export interface ParsedNotification {
  type: TransactionType;
  amount: number;
  platform: PaymentPlatform;
  title: string;
  store: string;
  note: string;
  date: string;
  categoryName?: string;
}

export interface ToastItem {
  id: string;
  message: string;
  emoji: string;
  variant: 'pink' | 'success' | 'error';
}
