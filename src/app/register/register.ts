
import {
  Component,
  ChangeDetectorRef,
  ViewChild
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  FormsModule,
  NgForm
} from '@angular/forms';

import { RouterLink } from '@angular/router';

import { EnquiryService } from '../services/enquiry.service';

@Component({
  selector: 'app-register',
  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],

  templateUrl: './register.html',
  styleUrl: './register.scss'
})

export class Register {

  @ViewChild('registrationForm')
  registrationForm!: NgForm;

  submitting = false;

  successMessage = '';
  errorMessage = '';

  enquiry = {
    customerName: '',
    mobile: '',
    email: '',
    businessName: '',
    websiteType: '',
    budget: '',
    pages: '',
    features: '',
    description: ''
  };

  constructor(
    private enquiryService: EnquiryService,
    private cdr: ChangeDetectorRef
  ) {}

  async submitForm(): Promise<void> {

    // Prevent duplicate submissions
    if (this.submitting) {
      return;
    }

    // Validate form
    if (!this.registrationForm || this.registrationForm.invalid) {
      this.registrationForm?.control.markAllAsTouched();
      this.cdr.detectChanges();
      return;
    }

    this.successMessage = '';
    this.errorMessage = '';

    this.submitting = true;
    this.cdr.detectChanges();

    try {

      // Copy customer information
      const customerData = {
        ...this.enquiry
      };

      // Save customer information to Firebase
      await this.enquiryService.submitEnquiry(customerData);

      // Reset all form fields and validation states
      this.registrationForm.resetForm({
        customerName: '',
        mobile: '',
        email: '',
        businessName: '',
        websiteType: '',
        budget: '',
        pages: '',
        features: '',
        description: ''
      });

      // Display success message
      this.successMessage =
        'Your website requirement has been saved successfully! We will contact you soon.';

    } catch (error: any) {

      console.error('Firebase error code:', error?.code);
      console.error('Firebase error message:', error?.message);
      console.error('Complete Firebase error:', error);

      this.errorMessage =
        error?.message ||
        'Unable to save your enquiry. Please try again.';

    } finally {

      // Restore submit button
      this.submitting = false;

      // Refresh Angular view
      this.cdr.detectChanges();
    }
  }
}
