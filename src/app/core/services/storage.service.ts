import { Injectable } from '@angular/core';

/**
 * Wrapper delgado sobre localStorage.
 * Centraliza el acceso y captura errores de parseo/cuota.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      // Dato corrupto: lo removemos para evitar loops
      localStorage.removeItem(key);
      return fallback;
    }
  }

  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      // Cuota llena u otro error del navegador
      console.error(`[StorageService] No se pudo guardar "${key}"`, err);
      throw new Error('No se pudo guardar en el almacenamiento local.');
    }
  }

  remove(key: string): void {
    localStorage.removeItem(key);
  }
}
