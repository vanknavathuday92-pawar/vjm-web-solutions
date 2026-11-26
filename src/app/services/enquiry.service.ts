
import { Injectable } from '@angular/core';
import {
  addDoc,
  collection,
  serverTimestamp
} from 'firebase/firestore';

import { db } from './firebase.config';

export interface CustomerEnquiry {
  customerName: string;
  mobile: string;
  email: string;
  businessName: string;
  websiteType: string;
  budget: string;
  pages: string;
  features: string;
  description: string;
}

@Injectable({
  providedIn: 'root'
})
export class EnquiryService {

  async submitEnquiry(data: CustomerEnquiry): Promise<void> {

    const enquiriesCollection = collection(db, 'enquiries');

    await addDoc(enquiriesCollection, {
      ...data,
      status: 'New',
      createdAt: serverTimestamp()
    });
  }
}
