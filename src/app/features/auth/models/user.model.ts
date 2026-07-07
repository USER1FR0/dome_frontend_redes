export type UserRole = 'admin' | 'user';

export interface User {
  username: string;
  role: UserRole;
}

export interface LoginCredentials {
  username: string;
  password: string;
}
