
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-security',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './security.html',
  styleUrl: './security.css'
})
export class SecurityComponent {

  loading = false;
  enabling = false;

  qrCode: string | null = null;
  code = '';

  message = '';
  errorMessage = '';

  constructor(
    public auth: AuthService,
    private router: Router
  ) {}

  setupTwoFactor(): void {

    this.loading = true;
    this.message = '';
    this.errorMessage = '';
    this.qrCode = null;
    this.code = '';

    this.auth.setupTwoFactor().subscribe({

      next: (response) => {

        console.log('QR Code received:', !!response.qrCode);
        console.log('QR Code length:', response.qrCode?.length);

        this.qrCode = response.qrCode;
        this.loading = false;

      },

      error: (error: HttpErrorResponse) => {

        this.loading = false;
        this.errorMessage = this.getErrorMessage(error);

      }

    });
  }

  enableTwoFactor(): void {

    if (!/^\d{6}$/.test(this.code)) {
      this.errorMessage = 'Please enter exactly 6 digits.';
      return;
    }

    this.enabling = true;
    this.message = '';
    this.errorMessage = '';

    this.auth.enableTwoFactor(this.code).subscribe({

      next: () => {

        this.enabling = false;
        this.message = 'Two-factor authentication enabled successfully!';

        this.qrCode = null;
        this.code = '';

      },

      error: (error: HttpErrorResponse) => {

        this.enabling = false;
        this.errorMessage = this.getErrorMessage(error);

      }

    });
  }

  private getErrorMessage(error: HttpErrorResponse): string {

    if (typeof error.error === 'string') {
      return error.error;
    }

    return error.error?.message || 'Something went wrong. Please try again.';
  }

  goBack(): void {
    this.router.navigate(['/movies']);
  }

  isCodeValid(): boolean {
  return /^\d{6}$/.test(this.code);
}
}
