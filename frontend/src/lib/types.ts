export type Role = 'ADMIN' | 'USER' | 'STORE_OWNER';

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrator',
  USER: 'Normal user',
  STORE_OWNER: 'Store owner',
};

export interface User {
  id: number;
  name: string;
  email: string;
  address: string;
  role: Role;
}

export interface UserDetail extends User {
  store?: { id: number; name: string } | null;
  rating?: number | null;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
