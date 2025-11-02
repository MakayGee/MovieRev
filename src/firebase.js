// firebase.js
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDrLFXs9ed2QgJMbK3PVSUrYDBjiSgmqVE",
  authDomain: "movie-rev-e7aee.firebaseapp.com",
  projectId: "movie-rev-e7aee",
  storageBucket: "movie-rev-e7aee.firebasestorage.app",
  messagingSenderId: "275922862721",
  appId: "1:275922862721:web:f8fd3b8bcfc5277b8e0380",
  measurementId: "G-Q8QQ1NVLKW"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);