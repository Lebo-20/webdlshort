import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

// PASTE YOUR FIREBASE CONFIG HERE FROM FIREBASE CONSOLE:
// Project Settings > General > Your Apps > Web App
const firebaseConfig = {
  apiKey: "AIzaSyB002YB4mCrZuHmjZvdvzWhoMa8xSzGz_E",
  authDomain: "teamdl.firebaseapp.com",
  projectId: "teamdl",
  storageBucket: "teamdl.firebasestorage.app",
  messagingSenderId: "333398306911",
  appId: "1:333398306911:web:b499ed2c1c9c5c23732bea",
  measurementId: "G-9NW0ZEK75Q",
  databaseURL: "https://teamdl-default-rtdb.firebaseio.com"
};

const app = initializeApp(firebaseConfig);
export const database = getDatabase(app);
