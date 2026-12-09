// Scripts for firebase and firebase messaging
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey: "AIzaSyBLsM-ULdyIQ2VL4EMs0PWVDzDcol6Mb2A",
  authDomain: "gramsathi-19fe7.firebaseapp.com",
  projectId: "gramsathi-19fe7",
  storageBucket: "gramsathi-19fe7.firebasestorage.app",
  messagingSenderId: "613686119162",
  appId: "1:613686119162:web:faa338a6ac278c04ce9743"
};

try {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Received background message ', payload);
    
    const notificationTitle = payload.notification.title;
    const notificationOptions = {
      body: payload.notification.body,
      icon: '/vite.svg'
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
} catch (error) {
  console.warn('Firebase Service Worker not initialized due to missing config');
}
