import { Injectable, inject, signal } from '@angular/core';
import { StorageService } from '../../../core/services/storage.service';
import { Task, TaskInput, TaskStatus } from '../models/task.model';

/**
 * CRUD de tareas persistiendo en localStorage.
 * Expone un signal `tasks` para que la vista se re-renderice al vuelo.
 */
@Injectable({ providedIn: 'root' })
export class TaskService {
  private static readonly STORAGE_KEY = 'app.tasks';

  private storage = inject(StorageService);

  private readonly _tasks = signal<Task[]>(this.load());
  readonly tasks = this._tasks.asReadonly();

  // --- CRUD ---

  create(input: TaskInput): Task {
    const clean = this.validate(input);
    const task: Task = {
      id: this.newId(),
      title: clean.title,
      description: clean.description,
      status: clean.status,
      createdAt: new Date().toISOString(),
    };
    const next = [task, ...this._tasks()];
    this.persist(next);
    return task;
  }

  update(id: string, input: TaskInput): Task {
    const clean = this.validate(input);
    const current = this._tasks();
    const idx = current.findIndex((t) => t.id === id);
    if (idx === -1) throw new Error('La tarea que intentas editar no existe.');

    const updated: Task = { ...current[idx], ...clean };
    const next = [...current];
    next[idx] = updated;
    this.persist(next);
    return updated;
  }

  delete(id: string): void {
    const next = this._tasks().filter((t) => t.id !== id);
    if (next.length === this._tasks().length) {
      throw new Error('La tarea no existe o ya fue eliminada.');
    }
    this.persist(next);
  }

  changeStatus(id: string, status: TaskStatus): Task {
    const current = this._tasks();
    const found = current.find((t) => t.id === id);
    if (!found) throw new Error('La tarea no existe.');
    return this.update(id, {
      title: found.title,
      description: found.description,
      status,
    });
  }

  // --- Helpers privados ---

  private validate(input: TaskInput): TaskInput {
    const title = (input.title ?? '').trim();
    const description = (input.description ?? '').trim();
    const status = input.status;

    if (!title) throw new Error('El título es obligatorio.');
    if (title.length < 3) throw new Error('El título debe tener al menos 3 caracteres.');
    if (title.length > 80) throw new Error('El título no puede superar los 80 caracteres.');
    if (description.length > 500) throw new Error('La descripción es muy larga (máx. 500).');
    if (!['pending', 'in_progress', 'done'].includes(status)) {
      throw new Error('Estado inválido.');
    }

    return { title, description, status };
  }

  private persist(list: Task[]): void {
    this.storage.set(TaskService.STORAGE_KEY, list);
    this._tasks.set(list);
  }

  private load(): Task[] {
    return this.storage.get<Task[]>(TaskService.STORAGE_KEY, []);
  }

  private newId(): string {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
}
