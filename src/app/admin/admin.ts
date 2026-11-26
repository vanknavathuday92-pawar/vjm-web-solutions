
import {
  Component,
  ChangeDetectorRef,
  OnInit,
  OnDestroy
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';

import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';

import { auth, db } from '../services/firebase.config';

// Your authorised Firebase Admin UID
const ADMIN_UID = 'GGTKhWEfpWSDa9pTdnsydmOfaG42';

interface Enquiry {
  id: string;
  customerName: string;
  mobile: string;
  email: string;
  businessName?: string;
  websiteType: string;
  budget: string;
  pages?: string;
  features?: string;
  description: string;
  status: string;
  createdAt?: any;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink
  ],
  templateUrl: './admin.html',
  styleUrl: './admin.scss'
})

export class Admin implements OnInit, OnDestroy {

  email = '';
  password = '';

  loading = false;
  dataLoading = false;
  saving = false;

  errorMessage = '';
  successMessage = '';

  currentUser: User | null = null;

  enquiries: Enquiry[] = [];

  searchText = '';
  statusFilter = 'All';

  selectedEnquiry: Enquiry | null = null;
  editingEnquiry: Enquiry | null = null;

  editForm: Partial<Enquiry> = {};

  private unsubscribeAuth?: () => void;
  private unsubscribeEnquiries?: () => void;

  constructor(
    private cdr: ChangeDetectorRef
  ) {}

  // Check Firebase login status
  ngOnInit(): void {

    this.unsubscribeAuth = onAuthStateChanged(
      auth,
      async (user) => {

        this.unsubscribeEnquiries?.();
        this.unsubscribeEnquiries = undefined;

        this.currentUser = null;
        this.enquiries = [];

        if (!user) {
          this.cdr.detectChanges();
          return;
        }

        // Verify authorised Admin UID
        if (user.uid !== ADMIN_UID) {

          this.errorMessage =
            'This account is not authorised for Admin access.';

          this.cdr.detectChanges();

          await signOut(auth);
          return;
        }

        this.currentUser = user;
        this.errorMessage = '';

        this.loadEnquiries();

        this.cdr.detectChanges();
      }
    );
  }

  // Admin login
  async login(): Promise<void> {

    this.errorMessage = '';
    this.successMessage = '';

    if (!this.email.trim() || !this.password) {
      this.errorMessage =
        'Please enter your Admin email and password.';
      return;
    }

    if (this.loading) return;

    this.loading = true;
    this.cdr.detectChanges();

    try {

      const result = await signInWithEmailAndPassword(
        auth,
        this.email.trim(),
        this.password
      );

      if (result.user.uid !== ADMIN_UID) {

        await signOut(auth);

        this.errorMessage =
          'This account is not authorised for Admin access.';

      } else {

        this.password = '';
        this.successMessage = 'Admin login successful!';

      }

    } catch (error: any) {

      console.error('Admin login error:', error);

      if (
        error.code === 'auth/invalid-credential' ||
        error.code === 'auth/wrong-password' ||
        error.code === 'auth/user-not-found'
      ) {
        this.errorMessage = 'Incorrect email or password.';
      } else if (error.code === 'auth/too-many-requests') {
        this.errorMessage =
          'Too many login attempts. Please try again later.';
      } else {
        this.errorMessage =
          error.message || 'Unable to login. Please try again.';
      }

    } finally {

      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  // Load live enquiries from Firestore
  loadEnquiries(): void {

    if (!this.currentUser || this.currentUser.uid !== ADMIN_UID) {
      return;
    }

    this.dataLoading = true;
    this.errorMessage = '';

    this.unsubscribeEnquiries?.();

    this.unsubscribeEnquiries = onSnapshot(
      collection(db, 'enquiries'),

      snapshot => {

        this.enquiries = snapshot.docs.map(item => ({
          id: item.id,
          ...item.data()
        } as Enquiry));

        this.enquiries.sort((a, b) =>
          (b.createdAt?.seconds || 0) -
          (a.createdAt?.seconds || 0)
        );

        this.dataLoading = false;
        this.cdr.detectChanges();
      },

      error => {

        console.error('Firestore loading error:', error);

        this.errorMessage =
          'Unable to load enquiries. Check your Firestore security rules.';

        this.dataLoading = false;
        this.cdr.detectChanges();
      }
    );
  }

  // Search and filter
  get filteredEnquiries(): Enquiry[] {

    const search = this.searchText.trim().toLowerCase();

    return this.enquiries.filter(item => {

      const matchesSearch =
        !search ||
        (item.customerName || '').toLowerCase().includes(search) ||
        (item.mobile || '').includes(search) ||
        (item.email || '').toLowerCase().includes(search) ||
        (item.businessName || '').toLowerCase().includes(search);

      const matchesStatus =
        this.statusFilter === 'All' ||
        (item.status || 'New') === this.statusFilter;

      return matchesSearch && matchesStatus;
    });
  }

  // Dashboard statistics
  get totalCount(): number {
    return this.enquiries.length;
  }

  get newCount(): number {
    return this.enquiries.filter(
      item => (item.status || 'New') === 'New'
    ).length;
  }

  get progressCount(): number {
    return this.enquiries.filter(
      item => item.status === 'In Progress'
    ).length;
  }

  get completedCount(): number {
    return this.enquiries.filter(
      item => item.status === 'Completed'
    ).length;
  }

  // View customer
  viewEnquiry(item: Enquiry): void {
    this.selectedEnquiry = item;
    this.editingEnquiry = null;
    this.successMessage = '';
    this.errorMessage = '';
  }

  closeView(): void {
    this.selectedEnquiry = null;
  }

  // Edit customer
  startEdit(item: Enquiry): void {
    this.editingEnquiry = item;
    this.editForm = { ...item };
    this.selectedEnquiry = null;
    this.errorMessage = '';
  }

  closeEdit(): void {
    this.editingEnquiry = null;
    this.editForm = {};
  }

  // Save customer changes
  async saveEdit(): Promise<void> {

    if (!this.editingEnquiry || this.saving) return;

    if (
      !this.editForm.customerName?.trim() ||
      !this.editForm.mobile?.trim() ||
      !this.editForm.email?.trim()
    ) {
      this.errorMessage =
        'Customer name, mobile and email are required.';
      return;
    }

    this.saving = true;
    this.errorMessage = '';

    try {

      const enquiryRef = doc(
        db,
        'enquiries',
        this.editingEnquiry.id
      );

      await updateDoc(enquiryRef, {

        customerName: this.editForm.customerName.trim(),
        mobile: this.editForm.mobile.trim(),
        email: this.editForm.email.trim(),

        businessName: this.editForm.businessName || '',
        websiteType: this.editForm.websiteType || '',
        budget: this.editForm.budget || '',
        pages: this.editForm.pages || '',
        features: this.editForm.features || '',
        description: this.editForm.description || '',

        status: this.editForm.status || 'New'

      });

      this.successMessage =
        'Customer enquiry updated successfully!';

      this.editingEnquiry = null;
      this.editForm = {};

    } catch (error) {

      console.error('Update error:', error);

      this.errorMessage =
        'Unable to update this enquiry. Check Firestore permissions.';

    } finally {

      this.saving = false;
      this.cdr.detectChanges();
    }
  }

  // Delete customer enquiry
  async deleteEnquiry(item: Enquiry): Promise<void> {

    const confirmed = window.confirm(
      `Are you sure you want to permanently delete the enquiry from ${item.customerName}?`
    );

    if (!confirmed) return;

    try {

      await deleteDoc(
        doc(db, 'enquiries', item.id)
      );

      this.successMessage =
        'Customer enquiry deleted successfully!';

      if (this.selectedEnquiry?.id === item.id) {
        this.selectedEnquiry = null;
      }

    } catch (error) {

      console.error('Delete error:', error);

      this.errorMessage =
        'Unable to delete this enquiry. Check Firestore permissions.';
    }

    this.cdr.detectChanges();
  }

  // Direct call
  callCustomer(mobile: string): string {

    const number = (mobile || '').replace(/\D/g, '');

    return `tel:${number}`;
  }

  // WhatsApp contact
  whatsappCustomer(mobile: string): string {

    let number = (mobile || '').replace(/\D/g, '');

    if (number.length === 10) {
      number = '91' + number;
    }

    return `https://wa.me/${number}`;
  }

  // Email contact
  emailCustomer(email: string): string {
    return `mailto:${email}`;
  }

  // Logout
  async logout(): Promise<void> {

    try {

      this.unsubscribeEnquiries?.();

      await signOut(auth);

      this.currentUser = null;
      this.enquiries = [];

      this.email = '';
      this.password = '';

      this.successMessage = '';
      this.errorMessage = '';

      this.selectedEnquiry = null;
      this.editingEnquiry = null;

    } catch (error) {

      console.error('Logout error:', error);

      this.errorMessage = 'Unable to logout. Please try again.';
    }

    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {

    this.unsubscribeAuth?.();
    this.unsubscribeEnquiries?.();
  }
}
