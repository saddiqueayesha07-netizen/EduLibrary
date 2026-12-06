// Firebase SDK imports
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";


// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyCvRkea_rsl80q2bvBB1zWkrA1aiJXK2pE",
    authDomain: "edulibrary-ba04f.firebaseapp.com",
    projectId: "edulibrary-ba04f",
    storageBucket: "edulibrary-ba04f.firebasestorage.app",
    messagingSenderId: "1095164315896",
    appId: "1:1095164315896:web:2a9668261dab2b869fd30d",
    measurementId: "G-6P96EW8JE7"
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);

const analytics = getAnalytics(app);


// Firebase Authentication
export const auth = getAuth(app);


// Firestore Database
export const db = getFirestore(app);

console.log("Firebase connected successfully!");