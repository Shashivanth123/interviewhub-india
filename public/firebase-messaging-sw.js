importScripts("https://www.gstatic.com/firebasejs/12.15.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/12.15.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAMJs8P9sA1TmoF7o-y-uR6B0w6-Tro61s",
  authDomain: "companys-interviews.firebaseapp.com",
  projectId: "companys-interviews",
  storageBucket: "companys-interviews.firebasestorage.app",
  messagingSenderId: "841862837645",
  appId: "1:841862837645:web:f171bbb94077e8dfbfb9c4"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "InterviewHub India";
  const options = {
    body: payload.notification?.body || "New interview update",
    icon: "/assets/icon.png"
  };
  self.registration.showNotification(title, options);
});
