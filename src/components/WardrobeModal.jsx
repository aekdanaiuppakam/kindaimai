import React, { useEffect, useState } from 'react';
import { X, Lock, Check, Sparkles, Coins, Gift, Shirt } from 'lucide-react';
import OrangeCatSvg from './OrangeCatSvg.jsx';
import { formatBaht } from '../utils/calculator';

export default function WardrobeModal({
  open,
  mood,
  accessories,
  equippedId,
  coinSummary,
  onSelect,
  onBuyWithCoins,
  onClaimDailyCoins,
  onClose
}) {
  const [modalTab, setModalTab] = useState('shop'); // 'shop' | 'coins'

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) setModalTab('shop');
  }, [open]);

  if (!open) return null;

  const unlockedCount = accessories.filter((a) => a.unlocked).length;
  const coinBalance = coinSummary?.coinBalance || 0;
  const claimedToday = Boolean(coinSummary?.claimedToday);
  const nextDailyReward = coinSummary?.nextDailyClaimReward || 10;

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
          aria-label="ปิดร้านค้าและตู้เสื้อผ้าน้องส้ม"
        >
          <X size={18} />
        </button>

        <div className="wardrobe-preview-stage">
          <OrangeCatSvg mood={mood === 'broke' ? 'happy' : mood} accessory={equippedId} />
        </div>

        <h2 id="wardrobe-modal-title" className="auth-modal-title">
          ร้านค้า &amp; ตู้เสื้อผ้าน้องส้ม
        </h2>

        <div className="wardrobe-coin-bar">
          <span className="wardrobe-coin-pill num">
            <Coins size={14} color="#e86f3a" />
            เหรียญอุ้งเท้า: <strong>{formatBaht(coinBalance)} 🐾</strong>
          </span>

          {!claimedToday ? (
            <button
              type="button"
              className="wardrobe-claim-btn num"
              onClick={onClaimDailyCoins}
            >
              <Gift size={13} />
              รับฟรี +{nextDailyReward} 🐾
            </button>
          ) : (
            <span className="wardrobe-claimed-pill">
              <Check size={12} /> เช็กอินวันนี้แล้ว
            </span>
          )}
        </div>

        {/* Sub-tabs: Outfits Shop vs Coin Ledger */}
        <div className="segmented-control" style={{ marginBottom: 12 }} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={modalTab === 'shop'}
            className={`segment-btn ${modalTab === 'shop' ? 'active' : ''}`}
            onClick={() => setModalTab('shop')}
          >
            <Shirt size={14} />
            ชุดน้องส้ม ({unlockedCount}/{accessories.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modalTab === 'coins'}
            className={`segment-btn ${modalTab === 'coins' ? 'active' : ''}`}
            onClick={() => setModalTab('coins')}
          >
            <Coins size={14} />
            ที่มาเหรียญ
          </button>
        </div>

        {modalTab === 'shop' ? (
          <div className="wardrobe-grid wardrobe-scroll">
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
                  <div className="wardrobe-item-name">
                    {item.name}
                    {item.shopExclusive && <span className="shop-excl-tag">ร้านเหรียญ</span>}
                  </div>
                  <div className="wardrobe-item-hint">{item.unlockHint}</div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="coin-ledger-panel">
            <div className="coin-ledger-list">
              <div className="coin-ledger-row">
                <div>
                  <strong>🎁 เช็กอินเปิดเว็บรายวัน</strong>
                  <span>รับได้วันละครั้ง (+10 / +15 / +20 🐾 ตามวันติดกัน)</span>
                </div>
                <strong className="num safe">+{formatBaht(coinSummary?.dailyBonusCoins || 0)} 🐾</strong>
              </div>
              <div className="coin-ledger-row">
                <div>
                  <strong>✍️ จดรายจ่ายค่ากินประจำวัน</strong>
                  <span>จดอย่างน้อย 1 มื้อต่อวัน รับ +15 🐾/วัน</span>
                </div>
                <strong className="num safe">+{formatBaht(coinSummary?.loggingCoins || 0)} 🐾</strong>
              </div>
              <div className="coin-ledger-row">
                <div>
                  <strong>🍲 จัดมื้อพิเศษตามแผนสำเร็จ</strong>
                  <span>เก็บเงินครบแล้วกด “กินแล้ว” รับ +25 🐾/มื้อ</span>
                </div>
                <strong className="num safe">+{formatBaht(coinSummary?.treatCoins || 0)} 🐾</strong>
              </div>
              <div className="coin-ledger-row">
                <div>
                  <strong>🏆 ปลดล็อกเหรียญตราความสำเร็จ</strong>
                  <span>ทำภารกิจความสม่ำเสมอ รับ +20 ถึง +60 🐾</span>
                </div>
                <strong className="num safe">+{formatBaht(coinSummary?.achievementCoins || 0)} 🐾</strong>
              </div>
              {(coinSummary?.spentCoins || 0) > 0 && (
                <div className="coin-ledger-row spent">
                  <div>
                    <strong>🛍️ ใช้แลกชุดให้น้องส้มไปแล้ว</strong>
                    <span>ชุดที่แลกแล้วจะอยู่กับน้องส้มตลอดไป</span>
                  </div>
                  <strong className="num danger">-{formatBaht(coinSummary.spentCoins)} 🐾</strong>
                </div>
              )}
            </div>

            <div className="coin-ledger-total">
              <span>เหรียญคงเหลือพร้อมแลก</span>
              <strong className="num">{formatBaht(coinBalance)} 🐾</strong>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
