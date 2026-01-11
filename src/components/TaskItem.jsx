import { useState, useEffect } from 'react'
import './TaskItem.css'

function TaskItem({ task, taskType, babyName, babyColor, shiftName, shiftColor, shiftIcon, timeAgo, onDelete, onUpdateNotes }) {
  const [isEditingNotes, setIsEditingNotes] = useState(false)
  const [editNotes, setEditNotes] = useState(task.notes || '')

  // Update editNotes when task.notes changes externally
  useEffect(() => {
    if (!isEditingNotes) {
      setEditNotes(task.notes || '')
    }
  }, [task.notes, isEditingNotes])

  const formatFullTime = (isoString) => {
    const date = new Date(isoString)
    return date.toLocaleString('he-IL', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleSaveNotes = () => {
    onUpdateNotes(task.id, editNotes)
    setIsEditingNotes(false)
  }

  const handleCancelEdit = () => {
    setEditNotes(task.notes || '')
    setIsEditingNotes(false)
  }

  const handleTaskClick = (e) => {
    // Don't open edit if clicking on buttons or links
    if (e.target.tagName === 'BUTTON' || e.target.closest('button')) {
      return
    }
    if (!isEditingNotes) {
      setIsEditingNotes(true)
    }
  }

  return (
    <div className="task-item" style={{ borderRightColor: taskType.color }}>
      <div 
        className="task-item-content" 
        onClick={handleTaskClick} 
        style={{ cursor: isEditingNotes ? 'default' : 'pointer' }}
      >
        <div className="task-icon" style={{ backgroundColor: taskType.color }}>
          {taskType.icon}
        </div>
        <div className="task-details">
          <div className="task-header">
            <h3 className="task-type">{taskType.label}</h3>
            <div className="badges">
              <span className="shift-badge" style={{ backgroundColor: shiftColor }}>
                {shiftIcon} {shiftName}
              </span>
            </div>
          </div>
          <p className="task-time">{timeAgo}</p>
          <p className="task-full-time">{formatFullTime(task.timestamp)}</p>
          
          {isEditingNotes ? (
            <div className="task-notes-edit">
              <textarea
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="task-notes-textarea"
                placeholder="הוסף הערות..."
                rows="3"
                autoFocus
              />
              <div className="task-notes-actions">
                <button onClick={handleSaveNotes} className="save-notes-btn">
                  שמור
                </button>
                <button onClick={handleCancelEdit} className="cancel-notes-btn">
                  ביטול
                </button>
              </div>
            </div>
          ) : (
            <div className="task-notes-section">
              {task.notes && task.notes.trim() ? (
                <div className="task-notes-container">
                  <span className="task-notes-label">הערות:</span>
                  <p className="task-notes">{task.notes}</p>
                </div>
              ) : (
                <div className="add-notes-hint">
                  לחץ כדי להוסיף הערה
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="task-actions">
        <button 
          onClick={(e) => {
            e.stopPropagation()
            onDelete()
          }} 
          className="delete-btn"
          title="מחק משימה"
        >
          ×
        </button>
      </div>
    </div>
  )
}

export default TaskItem

