import { Injectable, inject } from '@angular/core';
import { StorageService } from '../../../core/services/storage.service';
import { LoginCredentials, User } from '../models/user.model';

/**
 * Autenticación 100% estática para demostración.
 * Credenciales válidas: admin / admin123
 * La sesión se persiste en localStorage bajo la key SESSION_KEY.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private static readonly SESSION_KEY = 'app.session';

  private static readonly VALID_USER = 'admin';
  private static readonly VALID_PASS = 'admin123';

  private storage = inject(StorageService);

  login({ username, password }: LoginCredentials): User {
    const user = (username ?? '').trim();
    const pass = password ?? '';

    if (!user || !pass) {
      throw new Error('Debes ingresar usuario y contraseña.');
    }

    if (user !== AuthService.VALID_USER || pass !== AuthService.VALID_PASS) {
      throw new Error('Credenciales incorrectas.');
    }

    const session: User = { username: user };
    this.storage.set(AuthService.SESSION_KEY, session);
    return session;
  }

  logout(): void {
    this.storage.remove(AuthService.SESSION_KEY);
  }

  currentUser(): User | null {
    return this.storage.get<User | null>(AuthService.SESSION_KEY, null);
  }

  isLoggedIn(): boolean {
    return this.currentUser() !== null;
  }
}
