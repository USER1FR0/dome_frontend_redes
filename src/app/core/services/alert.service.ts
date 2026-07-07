import { Injectable } from '@angular/core';
import Swal, { SweetAlertResult } from 'sweetalert2';

/**
 * Wrapper centralizado sobre SweetAlert2.
 * Todo mensaje al usuario debería pasar por acá para mantener un estilo consistente.
 */
@Injectable({ providedIn: 'root' })
export class AlertService {
  success(message: string, title = 'Listo'): void {
    Swal.fire({
      icon: 'success',
      title,
      text: message,
      timer: 1800,
      showConfirmButton: false,
      toast: true,
      position: 'top-end',
    });
  }

  error(message: string, title = 'Ups...'): void {
    Swal.fire({
      icon: 'error',
      title,
      text: message,
      confirmButtonColor: '#2563eb',
    });
  }

  info(message: string, title = 'Aviso'): void {
    Swal.fire({
      icon: 'info',
      title,
      text: message,
      confirmButtonColor: '#2563eb',
    });
  }

  confirm(message: string, title = '¿Estás seguro?'): Promise<SweetAlertResult> {
    return Swal.fire({
      icon: 'warning',
      title,
      text: message,
      showCancelButton: true,
      confirmButtonText: 'Sí, continuar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6b7280',
      reverseButtons: true,
    });
  }
}
