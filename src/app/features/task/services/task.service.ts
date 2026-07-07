import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CreateTaskDto, Task, UpdateTaskDto } from '../models/task.model';

/**
 * CRUD de tareas contra la API REST (NestJS).
 * Expone `tasks` como signal para que el componente reaccione automaticamente.
 */
@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  private readonly url = `${environment.API_URL}/tasks`;

  private readonly _tasks = signal<Task[]>([]);
  readonly tasks = this._tasks.asReadonly();

  loadAll(): Observable<Task[]> {
    return this.http.get<Task[]>(this.url).pipe(
      tap((list) => this._tasks.set(list ?? [])),
      catchError((err) => this.handleError(err))
    );
  }

  create(dto: CreateTaskDto): Observable<Task> {
    return this.http.post<Task>(this.url, dto).pipe(
      tap((task) => this._tasks.update((list) => [task, ...list])),
      catchError((err) => this.handleError(err))
    );
  }

  update(id: number, dto: UpdateTaskDto): Observable<Task> {
    return this.http.patch<Task>(`${this.url}/${id}`, dto).pipe(
      tap((task) => {
        this._tasks.update((list) =>
          list.map((t) => (t.id === id ? { ...t, ...task } : t))
        );
      }),
      catchError((err) => this.handleError(err))
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(
      tap(() => {
        this._tasks.update((list) => list.filter((t) => t.id !== id));
      }),
      catchError((err) => this.handleError(err))
    );
  }

  private handleError(err: HttpErrorResponse): Observable<never> {
    let message = 'Error de conexion con el servidor.';

    if (err.status === 0) {
      message = 'No se pudo conectar con el servidor. Esta encendido el backend?';
    } else if (err.error?.message) {
      // NestJS ValidationPipe devuelve message como string o string[]
      message = Array.isArray(err.error.message)
        ? err.error.message.join(', ')
        : err.error.message;
    } else if (err.statusText) {
      message = `${err.status} ${err.statusText}`;
    }

    return throwError(() => new Error(message));
  }
}
