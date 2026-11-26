
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyA38cPWiCJlcdzsyrDNzfyYH_kxMD7qXI4",
  authDomain: "vjm-web-solutions.firebaseapp.com",
  projectId: "vjm-web-solutions",
  storageBucket: "vjm-web-solutions.firebasestorage.app",
  messagingSenderId: "624695396578",
  appId: "1:624695396578:web:7b83c6d733c338531376bb"
};

const firebaseApp = initializeApp(firebaseConfig);

export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
