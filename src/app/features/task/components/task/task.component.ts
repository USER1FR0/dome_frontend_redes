import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { TaskService } from '../../services/task.service';
import { Task, TASK_STATUS_LABEL, TaskStatus } from '../../models/task.model';
import { AlertService } from '../../../../core/services/alert.service';
import { AuthService } from '../../../auth/services/auth.service';

type Filter = 'all' | TaskStatus;

@Component({
  selector: 'app-task',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './task.component.html',
  styleUrl: './task.component.css',
})
export class TaskComponent {
  private fb = inject(FormBuilder);
  private taskService = inject(TaskService);
  private alert = inject(AlertService);
  private auth = inject(AuthService);
  private router = inject(Router);

  protected readonly statusLabels = TASK_STATUS_LABEL;
  protected readonly statuses: TaskStatus[] = ['pending', 'in_progress', 'done'];
  protected readonly filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'Todas' },
    { key: 'pending', label: 'Pendientes' },
    { key: 'in_progress', label: 'En progreso' },
    { key: 'done', label: 'Completadas' },
  ];

  protected user = this.auth.currentUser();
  protected filter = signal<Filter>('all');
  protected editingId = signal<string | null>(null);
  protected showForm = signal(false);

  protected tasks = this.taskService.tasks;

  protected filteredTasks = computed(() => {
    const f = this.filter();
    const list = this.tasks();
    return f === 'all' ? list : list.filter((t) => t.status === f);
  });

  protected counters = computed(() => {
    const list = this.tasks();
    return {
      total: list.length,
      pending: list.filter((t) => t.status === 'pending').length,
      in_progress: list.filter((t) => t.status === 'in_progress').length,
      done: list.filter((t) => t.status === 'done').length,
    };
  });

  protected form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    description: ['', [Validators.maxLength(500)]],
    status: ['pending' as TaskStatus, [Validators.required]],
  });

  // --- UI helpers ---

  protected openNew(): void {
    this.editingId.set(null);
    this.form.reset({ title: '', description: '', status: 'pending' });
    this.showForm.set(true);
  }

  protected openEdit(task: Task): void {
    this.editingId.set(task.id);
    this.form.reset({
      title: task.title,
      description: task.description,
      status: task.status,
    });
    this.showForm.set(true);
  }

  protected cancelForm(): void {
    this.showForm.set(false);
    this.editingId.set(null);
  }

  protected setFilter(f: Filter): void {
    this.filter.set(f);
  }

  // --- Acciones ---

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const payload = this.form.getRawValue();
    const editing = this.editingId();

    try {
      if (editing) {
        this.taskService.update(editing, payload);
        this.alert.success('Tarea actualizada correctamente.');
      } else {
        this.taskService.create(payload);
        this.alert.success('Tarea creada correctamente.');
      }
      this.cancelForm();
    } catch (err) {
      this.alert.error(err instanceof Error ? err.message : 'Ocurrió un error al guardar.');
    }
  }

  protected async onDelete(task: Task): Promise<void> {
    const result = await this.alert.confirm(
      `Vas a eliminar "${task.title}". Esta acción no se puede deshacer.`,
      '¿Eliminar tarea?'
    );
    if (!result.isConfirmed) return;

    try {
      this.taskService.delete(task.id);
      if (this.editingId() === task.id) this.cancelForm();
      this.alert.success('Tarea eliminada.');
    } catch (err) {
      this.alert.error(err instanceof Error ? err.message : 'No se pudo eliminar la tarea.');
    }
  }

  protected onChangeStatus(task: Task, status: TaskStatus): void {
    if (task.status === status) return;
    try {
      this.taskService.changeStatus(task.id, status);
      this.alert.success('Estado actualizado.');
    } catch (err) {
      this.alert.error(err instanceof Error ? err.message : 'No se pudo cambiar el estado.');
    }
  }

  protected async onLogout(): Promise<void> {
    const result = await this.alert.confirm('¿Cerrar tu sesión?', 'Cerrar sesión');
    if (!result.isConfirmed) return;
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  protected trackById(_: number, t: Task): string {
    return t.id;
  }
}
