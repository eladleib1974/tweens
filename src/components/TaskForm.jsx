import { useState } from 'react'
import './TaskForm.css'

function TaskForm({ taskTypes, babies, shifts, onAddTask }) {
  const [selectedType, setSelectedType] = useState('feeding')
  const [selectedBaby, setSelectedBaby] = useState(babies[0]?.id || '')
  const [selectedShift, setSelectedShift] = useState('elad')
  const [notes, setNotes] = useState('')
  const [timeMode, setTimeMode] = useState('now') // 'now' or 'custom'
  const [customDate, setCustomDate] = useState('')
  const [customHour, setCustomHour] = useState('')
  const [customMinute, setCustomMinute] = useState('')

  const getTimestamp = () => {
    if (timeMode === 'now') {
      return null // Use current time
    }
    
    // Custom time mode
    // Check if fields are filled (allow 0 as valid value)
    const hasDate = customDate && customDate.trim() !== ''
    const hasHour = customHour !== '' && customHour !== null && customHour !== undefined
    const hasMinute = customMinute !== '' && customMinute !== null && customMinute !== undefined
    
    if (!hasDate || !hasHour || !hasMinute) {
      console.log('⏰ Custom time fields incomplete:', { customDate, customHour, customMinute, hasDate, hasHour, hasMinute })
      return null // Fallback to current time if incomplete
    }
    
    try {
      const date = new Date(customDate)
      if (isNaN(date.getTime())) {
        console.error('⏰ Invalid date:', customDate)
        return null
      }
      
      const hour = parseInt(customHour)
      const minute = parseInt(customMinute)
      
      if (isNaN(hour) || hour < 0 || hour > 23) {
        console.error('⏰ Invalid hour:', customHour)
        return null
      }
      
      if (isNaN(minute) || minute < 0 || minute > 59) {
        console.error('⏰ Invalid minute:', customMinute)
        return null
      }
      
      date.setHours(hour, minute, 0, 0)
      const timestamp = date.toISOString()
      console.log('⏰ Custom timestamp created:', timestamp, 'from date:', customDate, 'time:', `${hour}:${minute.toString().padStart(2, '0')}`)
      return timestamp
    } catch (error) {
      console.error('⏰ Error creating custom timestamp:', error)
      return null
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (selectedType && selectedBaby && selectedShift) {
      const timestamp = getTimestamp()
      console.log('📝 Form submit:', { selectedType, selectedBaby, selectedShift, timeMode, timestamp: timestamp || 'current time' })
      onAddTask(selectedType, selectedBaby, selectedShift, notes, timestamp)
      setNotes('')
    }
  }

  const handleQuickAdd = (type) => {
    console.log('➕ Quick add called with:', { type, selectedBaby, selectedShift, timeMode, customDate, customHour, customMinute })
    if (selectedBaby && selectedShift) {
      const timestamp = getTimestamp()
      console.log('➕ Quick add task:', { type, baby: selectedBaby, shift: selectedShift, timeMode, timestamp: timestamp || 'current time' })
      onAddTask(type, selectedBaby, selectedShift, '', timestamp)
    } else {
      console.warn('⚠️ Cannot add task - missing baby or shift:', { selectedBaby, selectedShift })
    }
  }

  return (
    <div className="task-form-container">
      <h2>הוסף משימה</h2>
      
      {/* Shift selection */}
      <div className="form-group shift-selection">
        <label htmlFor="shift-select">מי ביצע?</label>
        <div className="shift-buttons">
          {Object.values(shifts).map(shift => (
            <button
              key={shift.id}
              type="button"
              className={`shift-select-btn ${selectedShift === shift.id ? 'active' : ''}`}
              onClick={() => setSelectedShift(shift.id)}
              style={{ 
                borderColor: shift.color,
                backgroundColor: selectedShift === shift.id ? shift.color + '20' : 'white'
              }}
            >
              <span className="shift-icon">{shift.icon}</span>
              <span className="shift-name">{shift.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Baby selection */}
      <div className="form-group baby-selection">
        <label htmlFor="baby-select">למי המשימה?</label>
        <div className="baby-buttons">
          {babies.map(baby => (
            <button
              key={baby.id}
              type="button"
              className={`baby-select-btn ${selectedBaby === baby.id ? 'active' : ''}`}
              onClick={() => setSelectedBaby(baby.id)}
              style={{ 
                borderColor: baby.color,
                backgroundColor: selectedBaby === baby.id ? baby.color + '20' : 'white'
              }}
            >
              {baby.name}
            </button>
          ))}
        </div>
      </div>

      {/* Time selection */}
      <div className="form-group time-selection">
        <label>שעה:</label>
        <div className="time-mode-buttons">
          <button
            type="button"
            className={`time-mode-btn ${timeMode === 'now' ? 'active' : ''}`}
            onClick={() => {
              setTimeMode('now')
            }}
          >
            זמן אמיתי (עכשיו)
          </button>
          <button
            type="button"
            className={`time-mode-btn ${timeMode === 'custom' ? 'active' : ''}`}
            onClick={() => {
              setTimeMode('custom')
              if (!customDate) {
                const now = new Date()
                setCustomDate(now.toISOString().split('T')[0])
                setCustomHour(now.getHours().toString().padStart(2, '0'))
                setCustomMinute(now.getMinutes().toString().padStart(2, '0'))
              }
            }}
          >
            שעה ידנית
          </button>
        </div>
        {timeMode === 'custom' && (
          <div className="custom-time-input-group">
            <div className="time-input-row">
              <label>תאריך:</label>
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className="form-input"
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
            <div className="time-input-row">
              <label>שעה:</label>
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
                placeholder="00"
                className="form-input time-input-small"
              />
              <span>:</span>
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
                placeholder="00"
                className="form-input time-input-small"
              />
              <span className="time-format-hint">(דקות:שעה)</span>
            </div>
          </div>
        )}
      </div>

      {/* Quick action buttons */}
      <div className="quick-actions">
        {Object.entries(taskTypes).map(([key, { label, icon }]) => (
          <button
            key={key}
            type="button"
            className="quick-action-btn"
            onClick={() => handleQuickAdd(key)}
            title={label}
            disabled={!selectedBaby || !selectedShift}
          >
            <span className="icon">{icon}</span>
            <span className="label">{label}</span>
          </button>
        ))}
      </div>

      {/* Detailed form */}
      <form onSubmit={handleSubmit} className="task-form">
        <div className="form-group">
          <label htmlFor="task-type">סוג משימה:</label>
          <select
            id="task-type"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="form-select"
          >
            {Object.entries(taskTypes).map(([key, { label, icon }]) => (
              <option key={key} value={key}>
                {icon} {label}
              </option>
            ))}
          </select>
        </div>


        <div className="form-group">
          <label htmlFor="notes">הערות (אופציונלי):</label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="הוסף הערות..."
            className="form-textarea"
            rows="3"
          />
        </div>

        <button type="submit" className="submit-btn">
          הוסף משימה
        </button>
      </form>
    </div>
  )
}

export default TaskForm

