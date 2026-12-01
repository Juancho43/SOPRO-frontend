import { Injectable, inject, signal } from '@angular/core';
import {
  Auth,
  GoogleAuthProvider,
  signInWithPopup,
} from '@angular/fire/auth';
import { AuthHTTP, User } from './auth-http';
import { GoogleUser } from './auth.model';
import { Router } from '@angular/router';
import { LocalStorage } from '../../../core/logic/local-storage';
import { SystemInfoService } from '../../../core/logic/system-info.service';

@Injectable({
  providedIn: 'root',
})
export class AuthHelper {
  private apiCalls = inject(AuthHTTP);
  private auth = inject(Auth, { optional: true });
  private localStorage = inject(LocalStorage);
  private router = inject(Router);
  private systemInfo = inject(SystemInfoService);

  user = signal<User | null>(null);
  isLocalMode = signal<boolean>(false);

  isLoggedIn(): boolean {
    return !!this.localStorage.getValue(this.localStorage.TOKEN_KEY);
  }

  getToken(): string | null {
    return this.localStorage.getValue(this.localStorage.TOKEN_KEY);
  }

  deleteData() {
    this.localStorage.deleteValue(this.localStorage.TOKEN_KEY);
    this.localStorage.deleteValue(this.localStorage.USER_KEY);
  }

  getUserId(): string | null {
    return this.localStorage.getValue(this.localStorage.USER_KEY);
  }

  /**
   * Consulta /api/system/info al arrancar la app. Si el backend corre en APP_MODE=local,
   * activa sesión local transparente automáticamente sin pasar por /login.
   */
  async bootstrapLocalSession(): Promise<void> {
    const info = await this.systemInfo.loadInfo();
    if (info && info.app_mode === 'local' && info.local_user) {
      this.isLocalMode.set(true);
      this.localStorage.saveValue(this.localStorage.TOKEN_KEY, info.local_user.uid);
      this.localStorage.saveValue(this.localStorage.USER_KEY, info.local_user.uid);
      this.user.set({
        uid: info.local_user.uid,
        name: info.local_user.name,
        email: info.local_user.email,
      });
    }
  }

  loginAsLocalUser(): void {
    const localProfile = this.systemInfo.info()?.local_user;
    const uid = localProfile?.uid || 'local-owner';
    this.localStorage.saveValue(this.localStorage.TOKEN_KEY, uid);
    this.localStorage.saveValue(this.localStorage.USER_KEY, uid);
    this.user.set({
      uid,
      name: localProfile?.name || 'Juan',
      email: localProfile?.email || 'local@sopro.app',
    });
    this.router.navigateByUrl('/home');
  }

  loginWithGoogle(): Promise<void> {
    return this.callFirebase()
      .then((r) => {
        if (r && r.token) {
          this.localStorage.deleteValue(this.localStorage.TOKEN_KEY);
          this.localStorage.deleteValue(this.localStorage.USER_KEY);
          this.apiCalls.loginWithGoogle(r.token).subscribe({
            next: (res) => {
              this.localStorage.saveValue(this.localStorage.TOKEN_KEY, r.token!);
              this.localStorage.saveValue(this.localStorage.USER_KEY, r.uid);
              this.user.set(res);
              this.router.navigateByUrl('/home');
            },
            error: (err) => {
              console.error('Error al sincronizar login con backend:', err);
            },
          });
        }
      })
      .catch((error) => {
        console.error('Error en la autenticación:', error);
        throw error;
      });
  }

  async callFirebase(): Promise<GoogleUser | null> {
    if (!this.auth) {
      throw new Error('Firebase Auth no está disponible en modo local.');
    }
    try {
      const proveedor = new GoogleAuthProvider();
      proveedor.addScope('email');
      proveedor.addScope('profile');

      const resultado = await signInWithPopup(this.auth, proveedor);
      const usuarioFirebase = resultado.user;
      const token = await usuarioFirebase.getIdToken();
      if (usuarioFirebase) {
        return {
          uid: usuarioFirebase.uid,
          email: usuarioFirebase.email || '',
          nombre: usuarioFirebase.displayName || 'Usuario sin nombre',
          fotoUrl: usuarioFirebase.photoURL || undefined,
          fechaCreacion: new Date(),
          ultimaConexion: new Date(),
          token,
        };
      }
      return null;
    } catch (error) {
      console.error('❌ Error durante la autenticación:', error);
      throw error;
    }
  }
}
