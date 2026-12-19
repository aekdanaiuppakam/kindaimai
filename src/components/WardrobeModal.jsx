import React, { useEffect } from 'react';
import { X, Lock, Check, Sparkles } from 'lucide-react';
import OrangeCatSvg from './OrangeCatSvg.jsx';

export default function WardrobeModal({
  open,
  mood,
  accessories,
  equippedId,
  onSelect,
  onClose
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const unlockedCount = accessories.filter((a) => a.unlocked).length;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wardrobe-modal-title"
      onClick={onClose}
    >
      <div className="modal-card wardrobe-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="ปิดตู้เสื้อผ้าน้องส้ม"
        >
          <X size={18} />
        </button>

        <div className="wardrobe-preview-stage">
          <OrangeCatSvg mood={mood === 'broke' ? 'happy' : mood} accessory={equippedId} />
        </div>

        <h2 id="wardrobe-modal-title" className="auth-modal-title">
          ตู้เสื้อผ้าน้องส้ม
        </h2>
        <p className="auth-modal-subtitle" style={{ marginBottom: 14 }}>
          ปลดล็อกของแต่งตัวได้จากการคุมงบและจัดมื้อพิเศษสำเร็จ ({unlockedCount}/{accessories.length})
        </p>

        <div className="wardrobe-grid">
          {accessories.map((item) => {
            const isEquipped = equippedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.unlocked}
                className={`wardrobe-item ${isEquipped ? 'equipped' : ''} ${
                  !item.unlocked ? 'locked' : ''
                }`}
                onClick={() => onSelect(item.id)}
              >
                <div className="wardrobe-item-top">
                  <span className="wardrobe-emoji">{item.emoji}</span>
                  {isEquipped ? (
                    <span className="wardrobe-badge equipped">
                      <Check size={11} /> ใส่อยู่
                    </span>
                  ) : !item.unlocked ? (
                    <span className="wardrobe-badge locked">
                      <Lock size={11} /> ล็อกอยู่
                    </span>
                  ) : (
                    <span className="wardrobe-badge ready">
                      <Sparkles size={11} /> ใส่เลย
                    </span>
                  )}
                </div>
                <div className="wardrobe-item-name">{item.name}</div>
                <div className="wardrobe-item-hint">{item.unlockHint}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
