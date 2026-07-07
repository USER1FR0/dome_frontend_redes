import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { TaskService } from '../../services/task.service';
import { Task, TASK_STATUS_LABEL, TaskStatus } from '../../models/task.model';
import { AlertService } from '../../../../core/services/alert.service';
import { AuthService } from '../../../auth/services/auth.service';

type Filter = 'ALL' | TaskStatus;

@Component({
  selector: 'app-task',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './task.component.html',
  styleUrl: './task.component.css',
})
export class TaskComponent implements OnInit {
  private fb = inject(FormBuilder);
  private taskService = inject(TaskService);
  private alert = inject(AlertService);
  private auth = inject(AuthService);
  private router = inject(Router);

  protected readonly statusLabels = TASK_STATUS_LABEL;
  protected readonly statuses: TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];
  protected readonly filters: { key: Filter; label: string }[] = [
    { key: 'ALL', label: 'Todas' },
    { key: 'PENDING', label: 'Pendientes' },
    { key: 'IN_PROGRESS', label: 'En progreso' },
    { key: 'COMPLETED', label: 'Completadas' },
  ];

  protected user = this.auth.currentUser();
  protected filter = signal<Filter>('ALL');
  protected editingId = signal<number | null>(null);
  protected showForm = signal(false);
  protected loading = signal(false);

  protected tasks = this.taskService.tasks;

  protected filteredTasks = computed(() => {
    const f = this.filter();
    const list = this.tasks();
    return f === 'ALL' ? list : list.filter((t) => t.status === f);
  });

  protected counters = computed(() => {
    const list = this.tasks();
    return {
      total: list.length,
      PENDING: list.filter((t) => t.status === 'PENDING').length,
      IN_PROGRESS: list.filter((t) => t.status === 'IN_PROGRESS').length,
      COMPLETED: list.filter((t) => t.status === 'COMPLETED').length,
    };
  });

  protected form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    description: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    status: ['PENDING' as TaskStatus, [Validators.required]],
  });

  ngOnInit(): void {
    this.loadTasks();
  }

  private loadTasks(): void {
    this.loading.set(true);
    this.taskService.loadAll().subscribe({
      next: () => this.loading.set(false),
      error: (err) => {
        this.loading.set(false);
        this.alert.error(err.message ?? 'No se pudieron cargar las tareas.');
      },
    });
  }

  protected openNew(): void {
    this.editingId.set(null);
    this.form.reset({ title: '', description: '', status: 'PENDING' });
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

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { title, description, status } = this.form.getRawValue();
    const editing = this.editingId();

    if (editing !== null) {
      this.taskService.update(editing, { title, description, status }).subscribe({
        next: () => {
          this.alert.success('Tarea actualizada correctamente.');
          this.cancelForm();
        },
        error: (err) => this.alert.error(err.message ?? 'No se pudo actualizar.'),
      });
    } else {
      this.taskService.create({ title, description }).subscribe({
        next: () => {
          this.alert.success('Tarea creada correctamente.');
          this.cancelForm();
        },
        error: (err) => this.alert.error(err.message ?? 'No se pudo crear.'),
      });
    }
  }

  protected async onDelete(task: Task): Promise<void> {
    const result = await this.alert.confirm(
      `Vas a eliminar "${task.title}". Esta accion no se puede deshacer.`,
      'Eliminar tarea?'
    );
    if (!result.isConfirmed) return;

    this.taskService.delete(task.id).subscribe({
      next: () => {
        if (this.editingId() === task.id) this.cancelForm();
        this.alert.success('Tarea eliminada.');
      },
      error: (err) => this.alert.error(err.message ?? 'No se pudo eliminar.'),
    });
  }

  protected onChangeStatus(task: Task, status: TaskStatus): void {
    if (task.status === status) return;
    this.taskService.update(task.id, { status }).subscribe({
      next: () => this.alert.success('Estado actualizado.'),
      error: (err) => this.alert.error(err.message ?? 'No se pudo cambiar el estado.'),
    });
  }

  protected async onLogout(): Promise<void> {
    const result = await this.alert.confirm('Cerrar tu sesion?', 'Cerrar sesion');
    if (!result.isConfirmed) return;
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  protected trackById(_: number, t: Task): number {
    return t.id;
  }
}
