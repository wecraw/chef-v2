import { Injectable, inject } from '@angular/core';
import {
  Auth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  user,
  User,
} from '@angular/fire/auth';
import {
  Firestore,
  doc,
  docData,
} from '@angular/fire/firestore';
import { Observable, of } from 'rxjs';
import { switchMap, map } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth = inject(Auth);
  private firestore = inject(Firestore);

  /** The currently signed-in Firebase user, or null. */
  readonly user$: Observable<User | null> = user(this.auth);

  /**
   * Emits true when the signed-in user's email exists in the `admins`
   * collection (the allowlist enforced by Firestore security rules).
   */
  readonly isAdmin$: Observable<boolean> = this.user$.pipe(
    switchMap((u) => {
      if (!u?.email) {
        return of(false);
      }
      const adminRef = doc(this.firestore, `admins/${u.email}`);
      return docData(adminRef).pipe(map((d) => !!d));
    })
  );

  async loginWithGoogle(): Promise<void> {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(this.auth, provider);
  }

  async logout(): Promise<void> {
    await signOut(this.auth);
  }
}
