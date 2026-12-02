
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// Firebase Project Configuration
const firebaseConfig = {
    apiKey: "AIzaSyBTwec_OW8n-BreH-t8c9-6NGO-fN6t0K8",
    authDomain: "physio-fb1e5.firebaseapp.com",
    projectId: "physio-fb1e5",
    storageBucket: "physio-fb1e5.firebasestorage.app",
    messagingSenderId: "464166171979",
    appId: "1:464166171979:web:07c565e9bb84064c4564ce",
    measurementId: "G-QGKJ2Z4DQF"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore Database
export const db = getFirestore(app);

// Initialize Firebase Authentication
export const auth = getAuth(app);

// Export Firebase App
export default app;

