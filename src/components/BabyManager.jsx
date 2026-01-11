import { useState } from 'react'
import './BabyManager.css'

function BabyManager({ babies, onUpdateBabyName }) {
  const [editingBaby, setEditingBaby] = useState(null)
  const [editName, setEditName] = useState('')

  const startEdit = (baby) => {
    setEditingBaby(baby.id)
    setEditName(baby.name)
  }

  const saveEdit = (babyId) => {
    if (editName.trim()) {
      onUpdateBabyName(babyId, editName.trim())
    }
    setEditingBaby(null)
    setEditName('')
  }

  const cancelEdit = () => {
    setEditingBaby(null)
    setEditName('')
  }

  return (
    <div className="baby-manager">
      <h2>התינוקות שלנו</h2>
      <div className="babies-list">
        {babies.map(baby => (
          <div key={baby.id} className="baby-card" style={{ borderColor: baby.color }}>
            {editingBaby === baby.id ? (
              <div className="baby-edit">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') saveEdit(baby.id)
                    if (e.key === 'Escape') cancelEdit()
                  }}
                  className="baby-name-input"
                  autoFocus
                />
                <div className="baby-edit-actions">
                  <button onClick={() => saveEdit(baby.id)} className="save-btn">✓</button>
                  <button onClick={cancelEdit} className="cancel-btn">✕</button>
                </div>
              </div>
            ) : (
              <div className="baby-display">
                <span className="baby-name" style={{ color: baby.color }}>
                  {baby.name}
                </span>
                <button 
                  onClick={() => startEdit(baby)} 
                  className="edit-baby-btn"
                  title="ערוך שם"
                >
                  ✏️
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default BabyManager


