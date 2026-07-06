// Firebase project configuration (compat SDK)
const firebaseConfig = {
  apiKey: "AIzaSyAMJs8P9sA1TmoF7o-y-uR6B0w6-Tro61s",
  authDomain: "companys-interviews.firebaseapp.com",
  projectId: "companys-interviews",
  storageBucket: "companys-interviews.firebasestorage.app",
  messagingSenderId: "841862837645",
  appId: "1:841862837645:web:f171bbb94077e8dfbfb9c4"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();

// Messaging is only usable over HTTPS or localhost, and only if the browser supports it.
let messaging = null;
if (firebase.messaging && firebase.messaging.isSupported && firebase.messaging.isSupported()) {
  messaging = firebase.messaging();
}

// Replace with the VAPID key from Firebase Console > Project Settings > Cloud Messaging > Web Push certificates.
const FCM_VAPID_KEY = "PASTE_YOUR_VAPID_KEY_HERE";

// UIDs (or emails) treated as admins - can edit/delete any interview, not just their own.
const ADMIN_EMAILS = [
  // "you@gmail.com"
];
