import type { UserRole, UserStatus } from './auth.js';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: UserStatus;
  statusChangedAt: string | null;
  statusChangedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserView extends User {
  _count?: {
    baseResumes: number;
    generations: number;
  };
}
