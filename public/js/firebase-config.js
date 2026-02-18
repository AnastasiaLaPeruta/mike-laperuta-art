// public/js/firebase-config.js

// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const firebaseConfig = {
  apiKey: "AIzaSyCMK6IMoDvoG_aCTxMR3ooquLX5EwW3rfM",
  authDomain: "mike-laperuta-art.firebaseapp.com",
  projectId: "mike-laperuta-art",
  storageBucket: "mike-laperuta-art.firebasestorage.app",
  messagingSenderId: "457730484860",
  appId: "1:457730484860:web:13e3f74c0723c2c7f6f7f9",
  measurementId: "G-2SLTJQVRP0"
};
