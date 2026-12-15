
importScripts(
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js'
);

firebase.initializeApp({
  apiKey: "AIzaSyATuGEENoUzVnxKzL32qfEki4W4kcndDDw",
  authDomain: "jopjarma1.firebaseapp.com",
  projectId: "jopjarma1",
  storageBucket: "jopjarma1.firebasestorage.app",
  messagingSenderId: "28745160540",
  appId: "1:28745160540:web:c0afce9464f26fc8019399",
  measurementId: "G-Q83X52PF8F"
});

firebase.messaging();
