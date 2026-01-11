import { initializeApp } from 'firebase/app'
import { getDatabase } from 'firebase/database'

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCzSY4odW-ket_unXa1gCPYWl4xiW-IESc",
  authDomain: "tasks-f492e.firebaseapp.com",
  databaseURL: "https://tasks-f492e-default-rtdb.firebaseio.com",
  projectId: "tasks-f492e",
  storageBucket: "tasks-f492e.firebasestorage.app",
  messagingSenderId: "79792249576",
  appId: "1:79792249576:web:04ac0953aced2edac2875d"
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)

// Initialize Realtime Database
export const database = getDatabase(app)

