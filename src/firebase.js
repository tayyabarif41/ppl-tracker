import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  setPersistence,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDgbRFI8jpe15GV_PSN7KuZJ_ABjEQoxgI',
  authDomain: 'rebuild-556b6.firebaseapp.com',
  projectId: 'rebuild-556b6',
  storageBucket: 'rebuild-556b6.firebasestorage.app',
  messagingSenderId: '121360180656',
  appId: '1:121360180656:web:ba28cafed0562406bee275',
  measurementId: 'G-SKBBF3C9L0'
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const authPersistence = setPersistence(auth, browserLocalPersistence);
export { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut };
