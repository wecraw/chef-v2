import { Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { AuthService } from '../../../services/auth.service';
import { SOCIAL_LINKS } from '../social-links';

/** Booking, the band's accounts, and the hidden admin lock. */
@Component({
  selector: 'app-contact-section',
  standalone: true,
  imports: [AsyncPipe],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.scss',
})
export class ContactSectionComponent {
  private authService = inject(AuthService);
  readonly user$ = this.authService.user$;
  readonly isAdmin$ = this.authService.isAdmin$;
  readonly links = SOCIAL_LINKS;

  async onLockClick(isSignedIn: boolean) {
    if (isSignedIn) {
      await this.authService.logout();
    } else {
      try {
        await this.authService.loginWithGoogle();
      } catch {
        // user closed the popup or auth failed; nothing to do
      }
    }
  }
}
