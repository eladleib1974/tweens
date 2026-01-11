import { useState, useEffect, useRef } from 'react'
import TaskForm from './components/TaskForm'
import TaskList from './components/TaskList'
import BabyManager from './components/BabyManager'
import { 
  saveTasksToFirebase, 
  loadTasksFromFirebase, 
  subscribeToTasks,
  saveBabiesToFirebase,
  loadBabiesFromFirebase,
  subscribeToBabies
} from './services/dataSync'
import './App.css'

const TASK_TYPES = {
  feeding: { label: 'האכלה', icon: '🍼', color: '#FFB6C1' },
  medicine: { label: 'תרופה', icon: '💊', color: '#FFA07A' },
  diaper: { label: 'החלפת חיתול', icon: '🧷', color: '#87CEEB' },
  sleep: { label: 'שינה', icon: '😴', color: '#DDA0DD' },
  bath: { label: 'רחצה', icon: '🛁', color: '#98D8C8' },
  other: { label: 'אחר', icon: '📝', color: '#F0E68C' }
}

const SHIFTS = {
  elad: { id: 'elad', name: 'אלעד', color: '#4A90E2', icon: '👨' },
  mor: { id: 'mor', name: 'מור', color: '#E94B7F', icon: '👩' }
}

// Load initial data from localStorage synchronously
const loadInitialTasks = () => {
  try {
    const saved = localStorage.getItem('babyTasks')
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed) && parsed.length > 0) {
        console.log('✅ Loaded initial tasks from localStorage:', parsed.length, 'tasks')
        return parsed
      }
    }
  } catch (e) {
    console.error('Error loading initial tasks:', e)
  }
  return []
}

const loadInitialBabies = () => {
  try {
    const saved = localStorage.getItem('babies')
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch (e) {
    console.error('Error loading initial babies:', e)
  }
  return [
    { id: 'baby1', name: 'נאיה', color: '#FFB6C1' },
    { id: 'baby2', name: 'עלמא', color: '#87CEEB' }
  ]
}

function App() {
  const [tasks, setTasks] = useState(loadInitialTasks)
  const [babies, setBabies] = useState(loadInitialBabies)
  const [selectedBabyFilter, setSelectedBabyFilter] = useState('all')
  const [selectedShiftFilter, setSelectedShiftFilter] = useState('all')
  const [isSyncingFromFirebase, setIsSyncingFromFirebase] = useState(false)
  const [isInitialLoad, setIsInitialLoad] = useState(true)
  const [hasLoadedData, setHasLoadedData] = useState(false) // Prevent double loading in StrictMode
  const tasksRef = useRef([]) // Keep reference to current tasks for Firebase callback

  // Load tasks and babies on mount (only for Firebase sync and migration)
  useEffect(() => {
    // Prevent double loading in React StrictMode
    if (hasLoadedData) {
      console.log('⏭️ Skipping data load - already loaded')
      return
    }
    
    console.log('🚀 Starting Firebase sync and migration...')
    console.log('📊 Current tasks in state:', tasks.length)
    
    const loadData = async () => {
      try {
        // Get current state (already loaded from localStorage in useState)
        let loadedTasks = [...tasks]
        let loadedBabies = [...babies]
        
        console.log('📦 Current state check:')
        console.log('  - tasks in state:', loadedTasks.length)
        console.log('  - babies in state:', loadedBabies.length)
        
        // Migrate old tasks (only if needed)
        const migratedTasks = loadedTasks.map(task => {
          let updatedTask = { ...task }
          if (!task.babyId && loadedBabies.length > 0) {
            updatedTask.babyId = loadedBabies[0].id
          }
          if (!task.performedBy) {
            updatedTask.performedBy = 'elad'
          }
          if (task.performedBy === 'manar') {
            updatedTask.performedBy = 'mor'
          }
          return updatedTask
        })
        
        // Only update state if migration changed something
        const needsUpdate = migratedTasks.some((task, idx) => {
          const original = loadedTasks[idx]
          return !original || task.babyId !== original.babyId || task.performedBy !== original.performedBy
        })
        
        if (needsUpdate && migratedTasks.length > 0) {
          console.log('🔄 Migrating tasks, updating state')
          tasksRef.current = migratedTasks
          setTasks(migratedTasks)
          localStorage.setItem('babyTasks', JSON.stringify(migratedTasks))
        } else {
          console.log('✅ No migration needed, keeping current state')
        }
        
        // ALWAYS ensure localStorage is in sync
        try {
          localStorage.setItem('babyTasks', JSON.stringify(migratedTasks))
          localStorage.setItem('babies', JSON.stringify(loadedBabies))
          console.log('✅ Ensured localStorage is synced:', migratedTasks.length, 'tasks')
        } catch (e) {
          console.error('❌ Error saving to localStorage:', e)
        }
        
        // Mark as loaded
        setHasLoadedData(true)
        
        // Try to sync with Firebase (but don't overwrite local data)
        try {
          const firebaseBabies = await loadBabiesFromFirebase()
          const firebaseTasks = await loadTasksFromFirebase()
          
          // Use Firebase data if we have it and it's not empty AND has more than local
          if (firebaseBabies && Array.isArray(firebaseBabies) && firebaseBabies.length > 0) {
            if (firebaseBabies.length >= loadedBabies.length) {
              setBabies(firebaseBabies)
              localStorage.setItem('babies', JSON.stringify(firebaseBabies))
            }
          }
          
          if (firebaseTasks && Array.isArray(firebaseTasks)) {
            if (firebaseTasks.length > migratedTasks.length) {
              console.log('✅ Firebase has more tasks, updating:', firebaseTasks.length, 'vs', migratedTasks.length)
              tasksRef.current = firebaseTasks
              setTasks(firebaseTasks)
              localStorage.setItem('babyTasks', JSON.stringify(firebaseTasks))
            } else if (migratedTasks.length > 0) {
              // Keep local tasks, but sync to Firebase
              saveTasksToFirebase(migratedTasks)
            }
          } else if (migratedTasks.length > 0) {
            // Firebase failed but we have local data - sync to Firebase
            saveTasksToFirebase(migratedTasks)
          }
        } catch (error) {
          console.error('Error syncing with Firebase:', error)
          // Continue with local data
        }
        
        // Verify state was set (after a short delay to allow React to update)
        setTimeout(() => {
          console.log('🔍 Checking tasks state after setState...')
          // We can't directly check state here, but we can check localStorage
          const check = localStorage.getItem('babyTasks')
          if (check) {
            const checkParsed = JSON.parse(check)
            console.log('🔍 localStorage still has:', checkParsed.length, 'tasks')
          }
        }, 100)
        
        // Mark initial load as complete
        setTimeout(() => {
          setIsInitialLoad(false)
          console.log('✅ Initial load complete')
        }, 500)
        
        // Save to Firebase (async, doesn't block)
        if (migratedTasks.length > 0) {
          saveTasksToFirebase(migratedTasks).catch(e => {
            console.error('Error saving to Firebase:', e)
          })
        }
        saveBabiesToFirebase(loadedBabies).catch(e => {
          console.error('Error saving babies to Firebase:', e)
        })
        
        // Subscribe to real-time updates from Firebase
        // This will sync data between devices in real-time
        let initialLoadComplete = false
        setTimeout(() => {
          initialLoadComplete = true
          console.log('✅ Initial load complete, Firebase subscription now active')
        }, 1500) // Wait 1.5 seconds after initial load
        
        const unsubscribeTasks = subscribeToTasks((firebaseTasks) => {
          // Skip Firebase updates during initial load to prevent overwriting
          if (!initialLoadComplete) {
            console.log('⏭️ Skipping Firebase update - initial load not complete')
            return
          }
          
          if (!firebaseTasks || !Array.isArray(firebaseTasks)) {
            console.log('⚠️ Firebase returned invalid data, ignoring')
            return
          }
          
          // Get current local tasks from ref (always up-to-date)
          const currentTasks = tasksRef.current
          
          console.log('📡 Firebase update received:', firebaseTasks.length, 'tasks. Local has:', currentTasks.length)
          
          // Compare by task IDs to see which is newer
          const firebaseTaskIds = new Set(firebaseTasks.map(t => t.id))
          const localTaskIds = new Set(currentTasks.map(t => t.id))
          
          // Check if Firebase has new tasks that local doesn't have
          const hasNewTasks = firebaseTasks.some(t => !localTaskIds.has(t.id))
          // Check if local has tasks that Firebase doesn't have
          const hasLocalOnlyTasks = currentTasks.some(t => !firebaseTaskIds.has(t.id))
          
          // If Firebase has new tasks, merge them
          if (hasNewTasks || firebaseTasks.length > currentTasks.length) {
            console.log('✅ Firebase has new tasks, merging...')
            
            // Merge: keep local tasks that Firebase doesn't have, add Firebase tasks
            const mergedTasks = [...currentTasks]
            firebaseTasks.forEach(fbTask => {
              const existingIndex = mergedTasks.findIndex(t => t.id === fbTask.id)
              if (existingIndex >= 0) {
                // Task exists - keep the one with newer timestamp
                const existing = mergedTasks[existingIndex]
                const fbTime = new Date(fbTask.timestamp).getTime()
                const localTime = new Date(existing.timestamp).getTime()
                if (fbTime > localTime) {
                  mergedTasks[existingIndex] = fbTask
                }
              } else {
                // New task from Firebase
                mergedTasks.push(fbTask)
              }
            })
            
            // Sort by timestamp (newest first)
            mergedTasks.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            
            console.log('✅ Merged tasks:', mergedTasks.length, 'total')
            setIsSyncingFromFirebase(true)
            tasksRef.current = mergedTasks // Update ref
            setTasks(mergedTasks)
            localStorage.setItem('babyTasks', JSON.stringify(mergedTasks))
            setTimeout(() => setIsSyncingFromFirebase(false), 100)
          } else if (hasLocalOnlyTasks && currentTasks.length > firebaseTasks.length) {
            // Local has tasks that Firebase doesn't have - sync to Firebase
            console.log('✅ Local has new tasks, syncing to Firebase')
            saveTasksToFirebase(currentTasks)
          } else if (firebaseTasks.length === currentTasks.length && firebaseTasks.length > 0) {
            // Same count - check if tasks are different (maybe updated)
            const tasksChanged = firebaseTasks.some((fbTask, idx) => {
              const localTask = currentTasks.find(t => t.id === fbTask.id)
              if (!localTask) return true
              // Check if task was updated
              return JSON.stringify(fbTask) !== JSON.stringify(localTask)
            })
            
            if (tasksChanged) {
              console.log('✅ Tasks updated in Firebase, syncing...')
              setIsSyncingFromFirebase(true)
              tasksRef.current = firebaseTasks // Update ref
              setTasks(firebaseTasks)
              localStorage.setItem('babyTasks', JSON.stringify(firebaseTasks))
              setTimeout(() => setIsSyncingFromFirebase(false), 100)
            }
          }
        })
        
        const unsubscribeBabies = subscribeToBabies((firebaseBabies) => {
          if (firebaseBabies && Array.isArray(firebaseBabies) && firebaseBabies.length > 0) {
            setIsSyncingFromFirebase(true)
            setBabies(firebaseBabies)
            // Always save to localStorage as backup
            try {
              localStorage.setItem('babies', JSON.stringify(firebaseBabies))
            } catch (e) {
              console.error('Error saving to localStorage:', e)
            }
            setTimeout(() => setIsSyncingFromFirebase(false), 100)
          }
        })
        
        return () => {
          unsubscribeTasks()
          unsubscribeBabies()
        }
      } catch (error) {
        console.error('Error loading data:', error)
      }
    }
    
    loadData()
  }, [])

  // Save tasks to Firebase and localStorage whenever tasks change
  useEffect(() => {
    // Skip saving if we're syncing from Firebase to avoid loops
    if (isSyncingFromFirebase) {
      return
    }
    
    // Skip saving during initial load (first 500ms)
    if (isInitialLoad) {
      return
    }
    
    // CRITICAL: Never save empty array if localStorage has data
    const savedTasksJson = localStorage.getItem('babyTasks')
    const savedTasks = savedTasksJson ? JSON.parse(savedTasksJson) : []
    
    if (tasks.length === 0 && savedTasks.length > 0) {
      console.error('❌ CRITICAL: State is empty but localStorage has data! Restoring...')
      setIsSyncingFromFirebase(true)
      tasksRef.current = savedTasks
      setTasks(savedTasks)
      setTimeout(() => setIsSyncingFromFirebase(false), 100)
      return
    }
    
    // Only save if we have tasks or if we're explicitly clearing
    if (tasks.length > 0) {
      try {
        const tasksJson = JSON.stringify(tasks)
        localStorage.setItem('babyTasks', tasksJson)
        console.log('💾 Saved tasks to localStorage:', tasks.length, 'tasks')
        
        // Save to Firebase for sync
        saveTasksToFirebase(tasks).then(success => {
          if (success) {
            localStorage.setItem('firebaseUsed', 'true')
          }
        })
      } catch (error) {
        console.error('❌ Error saving tasks:', error)
      }
    }
  }, [tasks, isSyncingFromFirebase, isInitialLoad])

  // Save babies to Firebase and localStorage whenever babies change
  useEffect(() => {
    if (isSyncingFromFirebase) return
    
    try {
      // Always save to localStorage as backup
      localStorage.setItem('babies', JSON.stringify(babies))
      
      // Save to Firebase for sync
      saveBabiesToFirebase(babies).then(success => {
        if (success) {
          localStorage.setItem('firebaseUsed', 'true')
        }
      })
    } catch (error) {
      console.error('Error saving babies:', error)
    }
  }, [babies, isSyncingFromFirebase])

  const addTask = (taskType, babyId, performedBy, notes = '', customTimestamp = null) => {
    const timestamp = customTimestamp || new Date().toISOString()
    console.log('➕ Adding task with timestamp:', timestamp, 'custom:', !!customTimestamp)
    const newTask = {
      id: Date.now(),
      type: taskType,
      babyId: babyId,
      performedBy: performedBy,
      timestamp: timestamp,
      notes: notes.trim()
    }
    const updatedTasks = [newTask, ...tasks]
    
    console.log('➕ Adding new task:', newTask)
    console.log('📊 Current tasks count:', tasks.length)
    console.log('📊 Updated tasks count:', updatedTasks.length)
    
    // Save to localStorage FIRST, before updating state
    try {
      const tasksJson = JSON.stringify(updatedTasks)
      localStorage.setItem('babyTasks', tasksJson)
      console.log('✅ Saved task immediately to localStorage. Total tasks:', updatedTasks.length)
      
      // Verify it was saved
      const verify = localStorage.getItem('babyTasks')
      if (verify) {
        const verifyParsed = JSON.parse(verify)
        console.log('✅ Verified localStorage has:', verifyParsed.length, 'tasks after save')
        if (verifyParsed.length !== updatedTasks.length) {
          console.error('❌ CRITICAL: Task count mismatch! Expected:', updatedTasks.length, 'Got:', verifyParsed.length)
        }
      } else {
        console.error('❌ CRITICAL: localStorage save failed - no data found after save!')
      }
      
      // Update state and ref
      tasksRef.current = updatedTasks
      setTasks(updatedTasks)
      
      // Also save to Firebase (async, doesn't block)
      saveTasksToFirebase(updatedTasks).then(success => {
        if (success) {
          console.log('✅ Saved task to Firebase - confirmed')
        } else {
          console.warn('⚠️ Failed to save task to Firebase')
        }
      }).catch(error => {
        console.error('❌ Error in saveTasksToFirebase promise:', error)
      })
    } catch (error) {
      console.error('❌ Error saving task immediately:', error)
      // Still update state even if save failed
      tasksRef.current = updatedTasks
      setTasks(updatedTasks)
    }
  }

  const deleteTask = (id) => {
    const updatedTasks = tasks.filter(task => task.id !== id)
    
    // Save to localStorage FIRST
    try {
      localStorage.setItem('babyTasks', JSON.stringify(updatedTasks))
      console.log('✅ Saved after delete to localStorage. Remaining tasks:', updatedTasks.length)
      tasksRef.current = updatedTasks
      setTasks(updatedTasks)
      saveTasksToFirebase(updatedTasks)
    } catch (error) {
      console.error('❌ Error saving after delete:', error)
      tasksRef.current = updatedTasks
      setTasks(updatedTasks)
    }
  }

  const updateTaskNotes = (id, newNotes) => {
    const updatedTasks = tasks.map(task => 
      task.id === id ? { ...task, notes: newNotes.trim() } : task
    )
    
    // Save to localStorage FIRST
    try {
      localStorage.setItem('babyTasks', JSON.stringify(updatedTasks))
      console.log('✅ Saved after notes update to localStorage')
      tasksRef.current = updatedTasks
      setTasks(updatedTasks)
      saveTasksToFirebase(updatedTasks)
    } catch (error) {
      console.error('❌ Error saving after update:', error)
      tasksRef.current = updatedTasks
      setTasks(updatedTasks)
    }
  }

  const clearAllTasks = () => {
    if (window.confirm('האם אתה בטוח שברצונך למחוק את כל המשימות? פעולה זו לא ניתנת לביטול!')) {
      // Clear from state and ref
      tasksRef.current = []
      setTasks([])
      
      // Clear from localStorage
      try {
        localStorage.removeItem('babyTasks')
        console.log('✅ Cleared tasks from localStorage')
      } catch (error) {
        console.error('❌ Error clearing localStorage:', error)
      }
      
      // Clear from Firebase
      saveTasksToFirebase([]).then(success => {
        if (success) {
          console.log('✅ Cleared tasks from Firebase')
        }
      })
    }
  }

  const updateBabyName = (babyId, newName) => {
    setBabies(babies.map(baby => 
      baby.id === babyId ? { ...baby, name: newName } : baby
    ))
  }

  // Update ref whenever tasks change
  useEffect(() => {
    tasksRef.current = tasks
  }, [tasks])

  // Debug: Log tasks state and ensure sync with localStorage
  useEffect(() => {
    console.log('📊 Tasks state changed:', tasks.length, 'tasks')
    if (tasks.length > 0) {
      console.log('📊 First task:', tasks[0])
    }
    
    // CRITICAL: If state is empty but localStorage has data, restore it
    if (tasks.length === 0 && !isInitialLoad && hasLoadedData) {
      const savedTasksJson = localStorage.getItem('babyTasks')
      if (savedTasksJson) {
        const savedTasks = JSON.parse(savedTasksJson)
        if (savedTasks.length > 0) {
          console.error('❌ CRITICAL: State is empty but localStorage has', savedTasks.length, 'tasks! Restoring...')
          setIsSyncingFromFirebase(true)
          tasksRef.current = savedTasks
          setTasks(savedTasks)
          setTimeout(() => setIsSyncingFromFirebase(false), 100)
        }
      }
    }
  }, [tasks, isInitialLoad, hasLoadedData])
  
  // Filter tasks based on selected baby and shift
  let filteredTasks = tasks
  
  console.log('🔍 Filtering tasks - total:', tasks.length, 'selectedBabyFilter:', selectedBabyFilter, 'selectedShiftFilter:', selectedShiftFilter)
  
  if (selectedBabyFilter !== 'all') {
    filteredTasks = filteredTasks.filter(task => task.babyId === selectedBabyFilter)
    console.log('🔍 After baby filter:', filteredTasks.length, 'tasks')
  }
  
  if (selectedShiftFilter !== 'all') {
    filteredTasks = filteredTasks.filter(task => task.performedBy === selectedShiftFilter)
    console.log('🔍 After shift filter:', filteredTasks.length, 'tasks')
  }
  
  console.log('🔍 Final filtered tasks:', filteredTasks.length, 'tasks')

  return (
    <div className="app">
      <header className="app-header">
        <h1>👶👶 מעקב משימות תאומות</h1>
        <p className="subtitle">תזכורת משותפת לך ולבת הזוג</p>
      </header>

      <BabyManager 
        babies={babies} 
        onUpdateBabyName={updateBabyName}
      />

      <main className="app-main">
        <TaskForm 
          taskTypes={TASK_TYPES} 
          babies={babies}
          shifts={SHIFTS}
          onAddTask={addTask} 
        />
        <TaskList 
          tasks={filteredTasks} 
          allTasks={tasks}
          taskTypes={TASK_TYPES}
          babies={babies}
          shifts={SHIFTS}
          selectedBabyFilter={selectedBabyFilter}
          selectedShiftFilter={selectedShiftFilter}
          onBabyFilterChange={setSelectedBabyFilter}
          onShiftFilterChange={setSelectedShiftFilter}
          onDeleteTask={deleteTask}
          onUpdateTaskNotes={updateTaskNotes}
          onClearAll={clearAllTasks}
        />
      </main>
    </div>
  )
}

export default App

