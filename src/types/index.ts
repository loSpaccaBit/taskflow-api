import type { User, Task } from '../db/schema.js';

export type { User, Task };

export interface AuthenticatedUser {
  id: number;
  email: string;
  role: 'user' | 'admin';
}

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
