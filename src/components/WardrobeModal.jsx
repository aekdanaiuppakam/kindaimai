import React, { useEffect } from 'react';
import { X, Lock, Check, Sparkles, Coins } from 'lucide-react';
import OrangeCatSvg from './OrangeCatSvg.jsx';
import { formatBaht } from '../utils/calculator';

export default function WardrobeModal({
  open,
  mood,
  accessories,
  equippedId,
  coinBalance = 0,
  onSelect,
  onBuyWithCoins,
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
        <p className="auth-modal-subtitle" style={{ marginBottom: 10 }}>
          ปลดล็อกฟรีตามภารกิจ หรือใช้เหรียญอุ้งเท้าจากการจดสม่ำเสมอ ({unlockedCount}/{accessories.length})
        </p>

        <div className="wardrobe-coin-bar">
          <span className="wardrobe-coin-pill num">
            <Coins size={14} color="#e86f3a" />
            เหรียญอุ้งเท้าคงเหลือ: <strong>{formatBaht(coinBalance)} 🐾</strong>
          </span>
        </div>

        <div className="wardrobe-grid">
          {accessories.map((item) => {
            const isEquipped = equippedId === item.id;
            const canBuy = !item.unlocked && item.coinCost > 0 && coinBalance >= item.coinCost;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!item.unlocked && !canBuy}
                className={`wardrobe-item ${isEquipped ? 'equipped' : ''} ${
                  !item.unlocked && !canBuy ? 'locked' : ''
                } ${canBuy ? 'buyable' : ''}`}
                onClick={() => {
                  if (item.unlocked) {
                    onSelect(item.id);
                  } else if (canBuy && onBuyWithCoins) {
                    onBuyWithCoins(item.id);
                  }
                }}
              >
                <div className="wardrobe-item-top">
                  <span className="wardrobe-emoji">{item.emoji}</span>
                  {isEquipped ? (
                    <span className="wardrobe-badge equipped">
                      <Check size={11} /> ใส่อยู่
                    </span>
                  ) : item.unlocked ? (
                    <span className="wardrobe-badge ready">
                      <Sparkles size={11} /> ใส่เลย
                    </span>
                  ) : canBuy ? (
                    <span className="wardrobe-badge buyable num">
                      แลก {item.coinCost} 🐾
                    </span>
                  ) : (
                    <span className="wardrobe-badge locked num">
                      <Lock size={11} /> {item.coinCost} 🐾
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
