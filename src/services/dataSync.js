import { ref, set, onValue, off, get } from 'firebase/database'
import { database } from '../firebase'

const TASKS_PATH = 'babyTasks'
const BABIES_PATH = 'babies'

// Check if Firebase is configured
const isFirebaseConfigured = () => {
  return database && !database.app.options.apiKey.includes('YOUR_API_KEY')
}

// Save tasks to Firebase
export const saveTasksToFirebase = async (tasks) => {
  console.log('🔥 Attempting to save to Firebase:', tasks.length, 'tasks')
  
  if (!isFirebaseConfigured()) {
    console.warn('⚠️ Firebase not configured, using localStorage only')
    return false
  }

  try {
    const tasksRef = ref(database, TASKS_PATH)
    console.log('🔥 Firebase ref created:', TASKS_PATH)
    console.log('🔥 About to save tasks:', tasks)
    await set(tasksRef, tasks)
    console.log('✅ Successfully saved', tasks.length, 'tasks to Firebase')
    // Verify the save by reading back
    const verifyRef = ref(database, TASKS_PATH)
    const snapshot = await get(verifyRef)
    const savedData = snapshot.val()
    console.log('✅ Verified Firebase save - data exists:', !!savedData, 'count:', savedData ? (Array.isArray(savedData) ? savedData.length : Object.keys(savedData).length) : 0)
    return true
  } catch (error) {
    console.error('❌ Error saving tasks to Firebase:', error)
    console.error('❌ Error details:', error.message, error.code)
    console.error('❌ Full error:', error)
    return false
  }
}

// Load tasks from Firebase
export const loadTasksFromFirebase = async () => {
  if (!isFirebaseConfigured()) {
    return null
  }

  try {
    const tasksRef = ref(database, TASKS_PATH)
    const snapshot = await get(tasksRef)
    const data = snapshot.val()
    return data ? Object.values(data) : []
  } catch (error) {
    console.error('Error loading tasks from Firebase:', error)
    return null
  }
}

// Subscribe to tasks changes
export const subscribeToTasks = (callback) => {
  if (!isFirebaseConfigured()) {
    return () => {}
  }

  const tasksRef = ref(database, TASKS_PATH)
  onValue(tasksRef, (snapshot) => {
    const data = snapshot.val()
    const tasks = data ? Object.values(data) : []
    callback(tasks)
  }, (error) => {
    console.error('Error subscribing to tasks:', error)
  })

  // Return unsubscribe function
  return () => {
    off(tasksRef)
  }
}

// Save babies to Firebase
export const saveBabiesToFirebase = async (babies) => {
  if (!isFirebaseConfigured()) {
    return false
  }

  try {
    const babiesRef = ref(database, BABIES_PATH)
    await set(babiesRef, babies)
    return true
  } catch (error) {
    console.error('Error saving babies to Firebase:', error)
    return false
  }
}

// Load babies from Firebase
export const loadBabiesFromFirebase = async () => {
  if (!isFirebaseConfigured()) {
    return null
  }

  try {
    const babiesRef = ref(database, BABIES_PATH)
    const snapshot = await get(babiesRef)
    const data = snapshot.val()
    return data ? Object.values(data) : null
  } catch (error) {
    console.error('Error loading babies from Firebase:', error)
    return null
  }
}

// Subscribe to babies changes
export const subscribeToBabies = (callback) => {
  if (!isFirebaseConfigured()) {
    return () => {}
  }

  const babiesRef = ref(database, BABIES_PATH)
  onValue(babiesRef, (snapshot) => {
    const data = snapshot.val()
    const babies = data ? Object.values(data) : []
    callback(babies)
  }, (error) => {
    console.error('Error subscribing to babies:', error)
  })

  return () => {
    off(babiesRef)
  }
}

