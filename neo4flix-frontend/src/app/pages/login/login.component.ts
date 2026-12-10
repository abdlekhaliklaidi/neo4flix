
import { Component, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {

  username = '';
  password = '';

  code = '';
  challengeToken: string | null = null;

  requiresTwoFactor = false;

  error = '';
  loading = false;

  constructor(
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  submit() {

    this.error = '';

    const username = this.username.trim();

    if (!username || !this.password) {
      this.error = 'Username and password are required.';
      return;
    }

    this.loading = true;

    this.auth.login(username, this.password).subscribe({

      next: (response) => {

        this.loading = false;

        if (response.requiresTwoFactor) {

          if (!response.challengeToken) {
            this.error = 'Invalid 2FA challenge response.';
            this.cdr.detectChanges();
            return;
          }

          this.challengeToken = response.challengeToken;
          this.requiresTwoFactor = true;

          this.cdr.detectChanges();
          return;
        }

        if (!response.token) {
          this.error = 'The server did not return an access token.';
          this.cdr.detectChanges();
          return;
        }

        this.cdr.detectChanges();
        this.router.navigate(['/movies']);
      },

      error: (e) => {

        this.loading = false;

        if (e.status === 401) {
          this.error = 'Invalid username or password.';
        } else if (e.status === 0) {
          this.error = 'Cannot connect to the server.';
        } else if (e.status === 400) {
          this.error = typeof e.error === 'string'
            ? e.error
            : 'Invalid login data.';
        } else if (e.status >= 500) {
          this.error = 'Server error. Please try again later.';
        } else {
          this.error = 'Login failed. Please try again.';
        }

        this.cdr.detectChanges();
      }
    });
  }

  verifyCode() {

    this.error = '';

    if (!this.challengeToken) {
      this.error = 'Your login session has expired. Please login again.';
      return;
    }

    if (!/^\d{6}$/.test(this.code)) {
      this.error = 'Please enter a valid 6-digit code.';
      return;
    }

    this.loading = true;

    this.auth.verifyTwoFactorLogin(
      this.challengeToken,
      // Number(this.code)
      this.code
    ).subscribe({

      next: (response) => {

        this.loading = false;

        if (!response.token) {
          this.error = 'The server did not return an access token.';
          this.cdr.detectChanges();
          return;
        }

        this.challengeToken = null;
        this.code = '';

        this.cdr.detectChanges();
        this.router.navigate(['/movies']);
      },

      error: (e) => {

        this.loading = false;

        if (e.status === 401) {
          this.error = 'Invalid or expired verification code. Try again.';
        } else if (e.status === 0) {
          this.error = 'Cannot connect to the server.';
        } else {
          this.error = 'Verification failed. Please try again.';
        }

        this.cdr.detectChanges();
      }
    });
  }

  backToLogin() {

    this.requiresTwoFactor = false;
    this.challengeToken = null;
    this.code = '';
    this.error = '';
    this.password = '';
  }

  continueAsGuest(): void {
    this.router.navigate(['/movies']);
  }
}
