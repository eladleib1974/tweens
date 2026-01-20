import { useState, useEffect } from 'react'
import './TaskList.css'

function TaskNotesCell({ task, onUpdateNotes }) {
  const [isEditingNotes, setIsEditingNotes] = useState(false)
  const [editNotes, setEditNotes] = useState(task.notes || '')

  if (isEditingNotes) {
    return (
      <div className="notes-edit-cell">
        <textarea
          value={editNotes}
          onChange={(e) => setEditNotes(e.target.value)}
          className="notes-textarea-small"
          placeholder="הוסף הערות..."
          rows="2"
          autoFocus
        />
        <div className="notes-actions-small">
          <button onClick={() => {
            onUpdateNotes(task.id, editNotes)
            setIsEditingNotes(false)
          }} className="save-btn-small">שמור</button>
          <button onClick={() => {
            setEditNotes(task.notes || '')
            setIsEditingNotes(false)
          }} className="cancel-btn-small">ביטול</button>
        </div>
      </div>
    )
  }

  return (
    <div 
      className="notes-display-cell"
      onClick={() => setIsEditingNotes(true)}
    >
      {task.notes && task.notes.trim() ? (
        <span className="notes-text">{task.notes}</span>
      ) : (
        <span className="notes-placeholder">לחץ להוספת הערה</span>
      )}
    </div>
  )
}

// Get current shift based on current time
const getCurrentShift = () => {
  const now = new Date()
  const currentHour = now.getHours()
  // Find which 3-hour shift we're in
  const shiftHour = Math.floor(currentHour / 3) * 3
  return `${shiftHour.toString().padStart(2, '0')}:00`
}

function TaskList({ tasks, allTasks, taskTypes, babies, shifts, selectedBabyFilter, selectedShiftFilter, onBabyFilterChange, onShiftFilterChange, onDeleteTask, onUpdateTaskNotes, onUpdateTask, onClearAll, searchQuery, onSearchChange, lastDeletedTask, onUndoDelete }) {
  const [viewMode, setViewMode] = useState('normal') // 'normal' or 'shift'
  const [selectedShiftTime, setSelectedShiftTime] = useState(getCurrentShift()) // Start with current shift
  const [customHour, setCustomHour] = useState('')
  const [customMinute, setCustomMinute] = useState('')
  const [showCustomTime, setShowCustomTime] = useState(false)
  const [editingTaskId, setEditingTaskId] = useState(null)
  const [editForm, setEditForm] = useState({
    date: '',
    time: '',
    type: '',
    babyId: '',
    performedBy: '',
    notes: ''
  })
  const [rangeStart, setRangeStart] = useState(() => {
    const start = new Date()
    start.setDate(start.getDate() - 6)
    return start.toISOString().split('T')[0]
  })
  const [rangeEnd, setRangeEnd] = useState(() => {
    return new Date().toISOString().split('T')[0]
  })
  const formatTime = (isoString) => {
    const date = new Date(isoString)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const taskDay = new Date(date)
    taskDay.setHours(0, 0, 0, 0)
    
    // Format time as HH:MM
    const hours = date.getHours().toString().padStart(2, '0')
    const minutes = date.getMinutes().toString().padStart(2, '0')
    const timeStr = `${hours}:${minutes}`
    
    // If task is today, show only time
    if (taskDay.getTime() === today.getTime()) {
      return timeStr
    }
    
    // If task is yesterday, show "אתמול" + time
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    if (taskDay.getTime() === yesterday.getTime()) {
      return `אתמול ${timeStr}`
    }
    
    // For older dates, show full date + time
    return date.toLocaleDateString('he-IL', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric'
    }) + ` ${timeStr}`
  }

  const getDateInputValue = (isoString) => {
    const date = new Date(isoString)
    return date.toISOString().split('T')[0]
  }

  const getTimeInputValue = (isoString) => {
    const date = new Date(isoString)
    const hours = date.getHours().toString().padStart(2, '0')
    const minutes = date.getMinutes().toString().padStart(2, '0')
    return `${hours}:${minutes}`
  }

  const startEditTask = (task) => {
    setEditingTaskId(task.id)
    setEditForm({
      date: getDateInputValue(task.timestamp),
      time: getTimeInputValue(task.timestamp),
      type: task.type,
      babyId: task.babyId,
      performedBy: task.performedBy,
      notes: task.notes || ''
    })
  }

  const cancelEditTask = () => {
    setEditingTaskId(null)
    setEditForm({
      date: '',
      time: '',
      type: '',
      babyId: '',
      performedBy: '',
      notes: ''
    })
  }

  const saveEditTask = () => {
    if (!editingTaskId) return
    if (!editForm.date || !editForm.time) return

    const updatedTimestamp = new Date(`${editForm.date}T${editForm.time}:00`)
    if (Number.isNaN(updatedTimestamp.getTime())) return

    onUpdateTask(editingTaskId, {
      timestamp: updatedTimestamp.toISOString(),
      type: editForm.type,
      babyId: editForm.babyId,
      performedBy: editForm.performedBy,
      notes: editForm.notes
    })

    cancelEditTask()
  }

  const escapeCsv = (value) => {
    const safe = String(value ?? '')
    if (safe.includes('"') || safe.includes(',') || safe.includes('\n')) {
      return `"${safe.replace(/"/g, '""')}"`
    }
    return safe
  }

  const handleExportCsv = () => {
    const exportTasks = tasks.length > 0 ? tasks : allTasks
    if (!exportTasks || exportTasks.length === 0) return

    const header = ['תאריך/שעה', 'סוג משימה', 'מי', 'מי ביצע', 'הערות', 'ISO']
    const rows = exportTasks.map(task => {
      const dateLabel = new Date(task.timestamp).toLocaleString('he-IL')
      return [
        dateLabel,
        taskTypes[task.type]?.label || '',
        getBabyName(task.babyId),
        getShiftName(task.performedBy),
        task.notes || '',
        task.timestamp
      ]
    })

    const csv = [header, ...rows].map(row => row.map(escapeCsv).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `baby-tasks-${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const allTasksEmpty = allTasks.length === 0
  const noSearchResults = viewMode === 'normal' && tasks.length === 0 && allTasks.length > 0 && searchQuery.trim()

  const getTodayTasks = () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return allTasks.filter(task => {
      const taskDate = new Date(task.timestamp)
      taskDate.setHours(0, 0, 0, 0)
      return taskDate.getTime() === today.getTime()
    })
  }

  const todayTasks = getTodayTasks()
  const getLastDaysTasks = (days) => {
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    start.setDate(start.getDate() - (days - 1))
    return allTasks.filter(task => {
      const taskDate = new Date(task.timestamp)
      return taskDate.getTime() >= start.getTime()
    })
  }

  const getRangeTasks = (startStr, endStr) => {
    if (!startStr || !endStr) return []
    const start = new Date(startStr)
    const end = new Date(endStr)
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return []
    start.setHours(0, 0, 0, 0)
    end.setHours(23, 59, 59, 999)
    return allTasks.filter(task => {
      const taskDate = new Date(task.timestamp)
      return taskDate.getTime() >= start.getTime() && taskDate.getTime() <= end.getTime()
    })
  }

  const getLast7DaysDaily = () => {
    const days = []
    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date()
      date.setHours(0, 0, 0, 0)
      date.setDate(date.getDate() - i)
      const count = allTasks.filter(task => {
        const taskDate = new Date(task.timestamp)
        taskDate.setHours(0, 0, 0, 0)
        return taskDate.getTime() === date.getTime()
      }).length
      const label = date.toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit' })
      days.push({ label, count })
    }
    return days
  }

  const last7DaysTasks = getLastDaysTasks(7)
  const rangeTasks = getRangeTasks(rangeStart, rangeEnd)
  const last7Daily = getLast7DaysDaily()
  const maxDaily = Math.max(1, ...last7Daily.map(d => d.count))
  const todayByBaby = babies.map(baby => ({
    id: baby.id,
    name: baby.name,
    color: baby.color,
    count: todayTasks.filter(t => t.babyId === baby.id).length
  }))

  const todayByType = Object.entries(taskTypes).map(([typeKey, typeInfo]) => ({
    key: typeKey,
    label: typeInfo.label,
    icon: typeInfo.icon,
    count: todayTasks.filter(t => t.type === typeKey).length
  }))

  const last7ByBaby = babies.map(baby => ({
    id: baby.id,
    name: baby.name,
    color: baby.color,
    count: last7DaysTasks.filter(t => t.babyId === baby.id).length
  }))

  const last7ByType = Object.entries(taskTypes).map(([typeKey, typeInfo]) => ({
    key: typeKey,
    label: typeInfo.label,
    icon: typeInfo.icon,
    count: last7DaysTasks.filter(t => t.type === typeKey).length
  }))

  const last7ByPerformer = Object.values(shifts).map(shift => ({
    id: shift.id,
    name: shift.name,
    color: shift.color,
    icon: shift.icon,
    count: last7DaysTasks.filter(t => t.performedBy === shift.id).length
  }))

  const rangeByBaby = babies.map(baby => ({
    id: baby.id,
    name: baby.name,
    color: baby.color,
    count: rangeTasks.filter(t => t.babyId === baby.id).length
  }))

  const rangeByType = Object.entries(taskTypes).map(([typeKey, typeInfo]) => ({
    key: typeKey,
    label: typeInfo.label,
    icon: typeInfo.icon,
    count: rangeTasks.filter(t => t.type === typeKey).length
  }))

  const rangeByPerformer = Object.values(shifts).map(shift => ({
    id: shift.id,
    name: shift.name,
    color: shift.color,
    icon: shift.icon,
    count: rangeTasks.filter(t => t.performedBy === shift.id).length
  }))

  const getBabyName = (babyId) => {
    const baby = babies.find(b => b.id === babyId)
    return baby ? baby.name : 'לא ידוע'
  }

  const getBabyColor = (babyId) => {
    const baby = babies.find(b => b.id === babyId)
    return baby ? baby.color : '#ccc'
  }

  const getShiftName = (shiftId) => {
    const shift = shifts[shiftId]
    return shift ? shift.name : 'לא ידוע'
  }

  const getShiftColor = (shiftId) => {
    const shift = shifts[shiftId]
    return shift ? shift.color : '#ccc'
  }

  const getShiftIcon = (shiftId) => {
    const shift = shifts[shiftId]
    return shift ? shift.icon : '👤'
  }

  // Get shift hours - משמרות של 3 שעות
  const getShiftHours = () => {
    const shifts = []
    for (let h = 0; h < 24; h += 3) {
      const nextHour = (h + 3) % 24
      const startTime = `${h.toString().padStart(2, '0')}:00`
      const endTime = `${nextHour.toString().padStart(2, '0')}:00`
      shifts.push({
        key: startTime,
        label: `${startTime}-${endTime}`
      })
    }
    return shifts
  }

  // Check if task is in selected shift (3 hours)
  const isTaskInShift = (task, shiftTime) => {
    const taskDate = new Date(task.timestamp)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    // Check if task is today
    const taskDay = new Date(taskDate)
    taskDay.setHours(0, 0, 0, 0)
    if (taskDay.getTime() !== today.getTime()) {
      console.log('⏰ Task not today:', taskDate.toISOString(), 'vs', today.toISOString())
      return false
    }
    
    const taskHour = taskDate.getHours()
    const taskMinute = taskDate.getMinutes()
    const shiftHour = parseInt(shiftTime.split(':')[0])
    const nextShiftHour = (shiftHour + 3) % 24
    
    let inShift = false
    if (shiftHour < nextShiftHour) {
      // Normal shift (e.g., 00:00-03:00, 03:00-06:00, 18:00-21:00)
      inShift = taskHour >= shiftHour && taskHour < nextShiftHour
    } else {
      // Overnight shift (21:00-00:00)
      inShift = taskHour >= shiftHour || taskHour < nextShiftHour
    }
    
    console.log(`⏰ Task at ${taskHour}:${taskMinute.toString().padStart(2, '0')}, Shift ${shiftTime} (${shiftHour}:00-${nextShiftHour}:00), In shift: ${inShift}`)
    
    return inShift
  }

  // Get who performed tasks in the selected shift
  const getShiftPerformers = () => {
    const shiftTasks = allTasks.filter(task => isTaskInShift(task, selectedShiftTime))
    const performers = new Set()
    shiftTasks.forEach(task => {
      if (task.performedBy) {
        performers.add(task.performedBy)
      }
    })
    return Array.from(performers).map(shiftId => {
      const shift = shifts[shiftId]
      return shift ? { id: shiftId, name: shift.name, icon: shift.icon, color: shift.color } : null
    }).filter(Boolean)
  }

  // Get tasks by type for shift view
  const getShiftTasksByType = () => {
    console.log('🔍 Shift view - selectedShiftTime:', selectedShiftTime)
    console.log('🔍 Shift view - allTasks:', allTasks.length)
    console.log('🔍 Shift view - allTasks details:', allTasks.map(t => ({
      id: t.id,
      type: t.type,
      babyId: t.babyId,
      timestamp: t.timestamp,
      hour: new Date(t.timestamp).getHours()
    })))
    
    // Use allTasks (not filtered) for shift view to show all tasks regardless of filters
    const shiftTasks = allTasks.filter(task => {
      const inShift = isTaskInShift(task, selectedShiftTime)
      console.log(`🔍 Task ${task.id} (${task.type} for ${task.babyId}):`, inShift ? '✅ IN SHIFT' : '❌ NOT IN SHIFT')
      return inShift
    })
    
    console.log('🔍 Shift view - shiftTasks after filter:', shiftTasks.length)
    console.log('🔍 Shift view - shiftTasks details:', shiftTasks.map(t => ({
      id: t.id,
      type: t.type,
      babyId: t.babyId,
      timestamp: t.timestamp
    })))
    
    // Group by task type
    return Object.entries(taskTypes).map(([typeKey, typeInfo]) => {
      const typeTasks = shiftTasks.filter(task => task.type === typeKey)
      console.log(`🔍 Task type ${typeKey}: ${typeTasks.length} tasks`, typeTasks.map(t => ({ babyId: t.babyId, id: t.id })))
      return {
        type: typeKey,
        typeInfo: typeInfo,
        tasks: typeTasks
      }
    })
  }

  // Check if task type exists for baby in shift
  const hasTaskTypeForBaby = (typeTasks, babyId, taskType) => {
    return typeTasks.some(task => 
      task.babyId === babyId && task.type === taskType
    )
  }

  // Update to current shift when switching to shift view (only once when entering shift view)
  const [hasInitializedShift, setHasInitializedShift] = useState(false)
  
  useEffect(() => {
    if (viewMode === 'shift' && !hasInitializedShift) {
      const currentShift = getCurrentShift()
      console.log('🔄 Initializing shift view with current shift:', currentShift)
      setSelectedShiftTime(currentShift)
      setHasInitializedShift(true)
    } else if (viewMode === 'normal') {
      // Reset flag when leaving shift view, so next time it will initialize again
      setHasInitializedShift(false)
    }
  }, [viewMode, hasInitializedShift])

  return (
    <div className="task-list-container">
      <div className="task-list-header">
        <h2>רשימת משימות ({tasks.length})</h2>
        <div className="header-actions">
          <div className="view-mode-toggle">
            <button
              className={`view-mode-btn ${viewMode === 'normal' ? 'active' : ''}`}
              onClick={() => setViewMode('normal')}
            >
              תצוגה רגילה
            </button>
          <button
            className={`view-mode-btn ${viewMode === 'shift' ? 'active' : ''}`}
            onClick={() => setViewMode('shift')}
          >
            תצוגת משמרת
          </button>
          </div>
          <div className="search-box">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="search-input"
              placeholder="חיפוש לפי הערות / סוג / תינוק / מבצע"
            />
            {searchQuery && (
              <button
                className="search-clear-btn"
                onClick={() => onSearchChange('')}
                title="נקה חיפוש"
              >
                ×
              </button>
            )}
          </div>
          <button
            className="export-btn"
            onClick={handleExportCsv}
            disabled={allTasks.length === 0}
            title="ייצוא לקובץ CSV"
          >
            ⬇️ ייצוא CSV
          </button>
          {allTasks.length > 0 && (
            <button
              className="clear-all-btn"
              onClick={() => {
                if (window.confirm(`האם אתה בטוח שברצונך למחוק את כל ${allTasks.length} המשימות? פעולה זו לא ניתנת לביטול!`)) {
                  onClearAll()
                }
              }}
              title="מחק כל המשימות"
            >
              🗑️ מחק הכל
            </button>
          )}
        </div>
      </div>

      {lastDeletedTask && (
        <div className="undo-banner">
          <div className="undo-text">
            המשימה נמחקה: {taskTypes[lastDeletedTask.type]?.label || 'משימה'} · {getBabyName(lastDeletedTask.babyId)}
          </div>
          <button className="undo-btn" onClick={onUndoDelete}>
            בטל מחיקה
          </button>
        </div>
      )}

      {allTasks.length > 0 && (
        <div className="daily-summary">
          <div className="summary-section">
            <div className="summary-title">סיכום היום לפי תינוק</div>
            <div className="summary-items">
              {todayByBaby.map(item => (
                <span key={item.id} className="summary-chip" style={{ borderColor: item.color }}>
                  {item.name}: {item.count}
                </span>
              ))}
            </div>
          </div>
          <div className="summary-section">
            <div className="summary-title">סיכום היום לפי סוג</div>
            <div className="summary-items">
              {todayByType.map(item => (
                <span key={item.key} className="summary-chip">
                  {item.icon} {item.label}: {item.count}
                </span>
              ))}
            </div>
          </div>
          <div className="summary-section">
            <div className="summary-title">סיכום 7 ימים אחרונים (סה״כ: {last7DaysTasks.length})</div>
            <div className="summary-items">
              {last7ByBaby.map(item => (
                <span key={item.id} className="summary-chip" style={{ borderColor: item.color }}>
                  {item.name}: {item.count}
                </span>
              ))}
            </div>
            <div className="summary-items">
              {last7ByType.map(item => (
                <span key={item.key} className="summary-chip">
                  {item.icon} {item.label}: {item.count}
                </span>
              ))}
            </div>
            <div className="summary-items">
              {last7ByPerformer.map(item => (
                <span key={item.id} className="summary-chip" style={{ borderColor: item.color }}>
                  {item.icon} {item.name}: {item.count}
                </span>
              ))}
            </div>
            <div className="summary-chart">
              <div className="summary-title">גרף יומי (7 ימים אחרונים)</div>
              <div className="chart-bars">
                {last7Daily.map((day) => (
                  <div key={day.label} className="chart-bar">
                    <div
                      className="chart-bar-fill"
                      style={{ height: `${Math.round((day.count / maxDaily) * 100)}%` }}
                      title={`${day.label}: ${day.count}`}
                    />
                    <div className="chart-label">{day.label}</div>
                    <div className="chart-value">{day.count}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="summary-section">
            <div className="summary-title">סיכום לפי טווח תאריכים</div>
            <div className="summary-range">
              <label>
                מתאריך:
                <input
                  type="date"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className="range-input"
                />
              </label>
              <label>
                עד תאריך:
                <input
                  type="date"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="range-input"
                />
              </label>
              <div className="range-total">סה״כ בטווח: {rangeTasks.length}</div>
            </div>
            <div className="summary-items">
              {rangeByBaby.map(item => (
                <span key={item.id} className="summary-chip" style={{ borderColor: item.color }}>
                  {item.name}: {item.count}
                </span>
              ))}
            </div>
            <div className="summary-items">
              {rangeByType.map(item => (
                <span key={item.key} className="summary-chip">
                  {item.icon} {item.label}: {item.count}
                </span>
              ))}
            </div>
            <div className="summary-items">
              {rangeByPerformer.map(item => (
                <span key={item.id} className="summary-chip" style={{ borderColor: item.color }}>
                  {item.icon} {item.name}: {item.count}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {viewMode === 'shift' && (
        <div className="shift-time-selector">
          <label className="filter-label">בחר משמרת:</label>
          <div className="filter-buttons">
            {getShiftHours().map(shift => (
              <button
                key={shift.key}
                className={`filter-btn ${selectedShiftTime === shift.key ? 'active' : ''}`}
                onClick={() => {
                  setSelectedShiftTime(shift.key)
                  setShowCustomTime(false)
                }}
              >
                {shift.label}
              </button>
            ))}
            <button
              className={`filter-btn ${showCustomTime ? 'active' : ''}`}
              onClick={() => {
                setShowCustomTime(!showCustomTime)
                if (!showCustomTime) {
                  const now = new Date()
                  setCustomHour(now.getHours().toString().padStart(2, '0'))
                  setCustomMinute(now.getMinutes().toString().padStart(2, '0'))
                }
              }}
            >
              שעה ידנית
            </button>
          </div>
          {showCustomTime && (
            <div className="custom-time-input">
              <label>הזן שעה:</label>
              <div className="time-input-group">
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={customHour}
                  onChange={(e) => {
                    const val = e.target.value
                    if (val === '' || (parseInt(val) >= 0 && parseInt(val) <= 23)) {
                      setCustomHour(val)
                    }
                  }}
                  placeholder="שעה"
                  className="time-input"
                />
                <span>:</span>
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={customMinute}
                  onChange={(e) => {
                    const val = e.target.value
                    if (val === '' || (parseInt(val) >= 0 && parseInt(val) <= 59)) {
                      setCustomMinute(val)
                    }
                  }}
                  placeholder="דקות"
                  className="time-input"
                />
                <button
                  className="apply-time-btn"
                  onClick={() => {
                    if (customHour && customMinute) {
                      const hour = parseInt(customHour)
                      const minute = parseInt(customMinute)
                      // Find the shift that contains this time
                      const shiftHour = Math.floor(hour / 3) * 3
                      const shiftTime = `${shiftHour.toString().padStart(2, '0')}:00`
                      setSelectedShiftTime(shiftTime)
                      setShowCustomTime(false)
                    }
                  }}
                >
                  החל
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filter buttons */}
      <div className="filter-section">
        <div className="filter-group">
          <label className="filter-label">סינון לפי תינוק:</label>
          <div className="filter-buttons">
            <button
              className={`filter-btn ${selectedBabyFilter === 'all' ? 'active' : ''}`}
              onClick={() => onBabyFilterChange('all')}
            >
              הכל ({allTasks.length})
            </button>
            {babies.map(baby => {
              const babyTasksCount = allTasks.filter(t => t.babyId === baby.id).length
              return (
                <button
                  key={baby.id}
                  className={`filter-btn ${selectedBabyFilter === baby.id ? 'active' : ''}`}
                  onClick={() => onBabyFilterChange(baby.id)}
                  style={{ 
                    borderColor: baby.color,
                    backgroundColor: selectedBabyFilter === baby.id ? baby.color + '20' : 'white'
                  }}
                >
                  {baby.name} ({babyTasksCount})
                </button>
              )
            })}
          </div>
        </div>

        <div className="filter-group">
          <label className="filter-label">סינון לפי משמרת:</label>
          <div className="filter-buttons">
            <button
              className={`filter-btn ${selectedShiftFilter === 'all' ? 'active' : ''}`}
              onClick={() => onShiftFilterChange('all')}
            >
              הכל ({allTasks.length})
            </button>
            {Object.values(shifts).map(shift => {
              const shiftTasksCount = allTasks.filter(t => t.performedBy === shift.id).length
              return (
                <button
                  key={shift.id}
                  className={`filter-btn ${selectedShiftFilter === shift.id ? 'active' : ''}`}
                  onClick={() => onShiftFilterChange(shift.id)}
                  style={{ 
                    borderColor: shift.color,
                    backgroundColor: selectedShiftFilter === shift.id ? shift.color + '20' : 'white'
                  }}
                >
                  {shift.icon} {shift.name} ({shiftTasksCount})
                </button>
              )
            })}
          </div>
        </div>
      </div>
      
      {allTasksEmpty ? (
        <div className="empty-state">
          <p>אין משימות עדיין</p>
          <p className="empty-subtitle">הוסף משימה חדשה למעלה</p>
        </div>
      ) : noSearchResults ? (
        <div className="empty-state">
          <p>אין תוצאות לחיפוש</p>
          <p className="empty-subtitle">נסה לשנות את החיפוש או לנקות אותו</p>
        </div>
      ) : viewMode === 'shift' ? (
        <div className="shift-table-wrapper">
          {(() => {
            const shiftPerformers = getShiftPerformers()
            const shiftLabel = getShiftHours().find(s => s.key === selectedShiftTime)?.label || selectedShiftTime
            return (
              <div className="shift-info-header">
                <div className="shift-time-display">
                  <strong>משמרת: {shiftLabel}</strong>
                </div>
                {shiftPerformers.length > 0 && (
                  <div className="shift-performers">
                    <span>בוצע על ידי: </span>
                    {shiftPerformers.map((performer, idx) => (
                      <span key={performer.id} style={{ color: performer.color, marginRight: '8px' }}>
                        {performer.icon} {performer.name}
                        {idx < shiftPerformers.length - 1 && ', '}
                      </span>
                    ))}
                  </div>
                )}
                {shiftPerformers.length === 0 && (
                  <div className="shift-performers" style={{ color: '#999' }}>
                    אין משימות במשמרת זו
                  </div>
                )}
              </div>
            )
          })()}
          <table className="shift-table">
            <thead>
              <tr>
                <th>סוג משימה</th>
                {babies.map(baby => (
                  <th key={baby.id} style={{ color: baby.color, fontWeight: '700' }}>
                    {baby.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {getShiftTasksByType().map(({ type, typeInfo, tasks: typeTasks }) => {
                console.log(`🔍 Rendering row for ${type}, typeTasks:`, typeTasks.map(t => ({ babyId: t.babyId, id: t.id })))
                return (
                  <tr key={type}>
                    <td className="task-type-header-cell">
                      <div className="task-type-header">
                        <span className="task-type-icon">{typeInfo.icon}</span>
                        <span className="task-type-name">{typeInfo.label}</span>
                      </div>
                    </td>
                    {babies.map(baby => {
                      const babyTasks = typeTasks.filter(t => t.babyId === baby.id)
                      const hasTask = babyTasks.length > 0
                      console.log(`🔍 Checking ${type} for ${baby.name} (${baby.id}):`, hasTask, 'tasks:', babyTasks)
                      return (
                        <td key={baby.id} className="task-check-cell">
                          {hasTask ? (
                            <div className="task-check-with-delete">
                              <span className="check-mark">✓</span>
                              {babyTasks.map(task => (
                                <button
                                  key={task.id}
                                  className="delete-task-btn-small"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    if (window.confirm('האם אתה בטוח שברצונך למחוק את המשימה?')) {
                                      onDeleteTask(task.id)
                                    }
                                  }}
                                  title="מחק משימה"
                                >
                                  ×
                                </button>
                              ))}
                            </div>
                          ) : (
                            <span className="check-mark empty">✗</span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="tasks-table-wrapper">
          <table className="tasks-table">
            <thead>
              <tr>
                <th>זמן</th>
                <th>סוג משימה</th>
                <th>מי</th>
                <th>מי ביצע</th>
                <th>הערות</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => {
                const taskType = taskTypes[task.type]
                const babyName = getBabyName(task.babyId)
                const babyColor = getBabyColor(task.babyId)
                const shiftName = getShiftName(task.performedBy)
                const shiftColor = getShiftColor(task.performedBy)
                const shiftIcon = getShiftIcon(task.performedBy)
                return (
                  <tr key={task.id} className="task-row">
                    <td className="task-time-cell">
                      {editingTaskId === task.id ? (
                        <div className="edit-time-group">
                          <input
                            type="date"
                            value={editForm.date}
                            onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                            className="edit-input"
                          />
                          <input
                            type="time"
                            value={editForm.time}
                            onChange={(e) => setEditForm({ ...editForm, time: e.target.value })}
                            className="edit-input"
                          />
                        </div>
                      ) : (
                        <div className="time-display">{formatTime(task.timestamp)}</div>
                      )}
                    </td>
                    <td className="task-type-cell">
                      {editingTaskId === task.id ? (
                        <select
                          className="edit-select"
                          value={editForm.type}
                          onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}
                        >
                          {Object.entries(taskTypes).map(([typeKey, typeInfo]) => (
                            <option key={typeKey} value={typeKey}>
                              {typeInfo.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="task-type-badge" style={{ backgroundColor: taskType.color }}>
                          <span className="task-icon">{taskType.icon}</span>
                          <span className="task-label">{taskType.label}</span>
                        </div>
                      )}
                    </td>
                    <td className="task-baby-cell">
                      {editingTaskId === task.id ? (
                        <select
                          className="edit-select"
                          value={editForm.babyId}
                          onChange={(e) => setEditForm({ ...editForm, babyId: e.target.value })}
                        >
                          {babies.map(baby => (
                            <option key={baby.id} value={baby.id}>
                              {baby.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="baby-badge" style={{ backgroundColor: babyColor }}>
                          {babyName}
                        </span>
                      )}
                    </td>
                    <td className="task-shift-cell">
                      {editingTaskId === task.id ? (
                        <select
                          className="edit-select"
                          value={editForm.performedBy}
                          onChange={(e) => setEditForm({ ...editForm, performedBy: e.target.value })}
                        >
                          {Object.values(shifts).map(shift => (
                            <option key={shift.id} value={shift.id}>
                              {shift.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="shift-badge" style={{ backgroundColor: shiftColor }}>
                          {shiftIcon} {shiftName}
                        </span>
                      )}
                    </td>
                    <td className="task-notes-cell">
                      {editingTaskId === task.id ? (
                        <textarea
                          className="edit-textarea"
                          value={editForm.notes}
                          onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                          rows="2"
                        />
                      ) : (
                        <TaskNotesCell 
                          task={task}
                          onUpdateNotes={onUpdateTaskNotes}
                        />
                      )}
                    </td>
                    <td className="task-actions-cell">
                      {editingTaskId === task.id ? (
                        <div className="edit-actions">
                          <button className="edit-save-btn" onClick={saveEditTask}>שמור</button>
                          <button className="edit-cancel-btn" onClick={cancelEditTask}>ביטול</button>
                        </div>
                      ) : (
                        <div className="row-actions">
                          <button
                            onClick={() => startEditTask(task)}
                            className="edit-btn-small"
                            title="ערוך משימה"
                          >
                            ✎
                          </button>
                          <button 
                            onClick={() => onDeleteTask(task.id)} 
                            className="delete-btn-small"
                            title="מחק משימה"
                          >
                            ×
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default TaskList

