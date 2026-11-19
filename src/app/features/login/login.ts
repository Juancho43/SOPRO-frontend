import { Component, inject, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { AuthHelper } from './logic/auth-helper';

@Component({
  selector: 'app-login',
  imports: [
    MatCardModule, 
    MatButtonModule, 
    MatInputModule, 
    MatFormFieldModule, 
    MatIconModule
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private authService = inject(AuthHelper);
  loginError = signal<string | null>(null);

  loginWithGoogle(): void {
    this.loginError.set(null);
    this.authService.loginWithGoogle().catch((err: any) => {
      if (err?.code === 'auth/popup-blocked') {
        this.loginError.set(
          'En el entorno de escritorio las ventanas emergentes están bloqueadas por seguridad. Usa "Continuar como usuario local" para acceder directamente con SQLite.'
        );
      } else {
        this.loginError.set('Ocurrió un error al intentar iniciar sesión con Google.');
      }
    });
  }

  loginAsLocalUser(): void {
    this.authService.loginAsLocalUser();
  }
}
