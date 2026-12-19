import React, { useMemo, useState } from 'react';
import { History, Pencil, Trash2, Check, X } from 'lucide-react';
import {
  addDaysISO,
  formatBaht,
  formatThaiDateISO,
  getTodayISO,
  isValidISODate
} from '../utils/calculator';

export default function ExpenseHistoryPanel({
  dailyLogs,
  onEditLog,
  onDeleteLog
}) {
  const [editingId, setEditingId] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const [editNote, setEditNote] = useState('');
  const [showAll, setShowAll] = useState(false);

  const todayISO = getTodayISO();
  const yesterdayISO = addDaysISO(todayISO, -1);

  const visibleLogs = showAll ? dailyLogs : dailyLogs.slice(0, 15);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const log of visibleLogs) {
      const key = isValidISODate(log.loggedDateISO) ? log.loggedDateISO : 'other';
      if (!map.has(key)) {
        let label = 'ก่อนหน้านี้';
        if (key === todayISO) label = 'วันนี้';
        else if (key === yesterdayISO) label = 'เมื่อวาน';
        else if (isValidISODate(key)) label = formatThaiDateISO(key);
        map.set(key, { key, label, items: [], spentSum: 0, topUpSum: 0 });
      }
      const grp = map.get(key);
      grp.items.push(log);
      if (log.isTopUp) grp.topUpSum += Number(log.amount) || 0;
      else grp.spentSum += Number(log.amount) || 0;
    }
    return Array.from(map.values());
  }, [visibleLogs, todayISO, yesterdayISO]);

  const startEdit = (log) => {
    setEditingId(log.id);
    setEditAmount(String(log.amount));
    setEditNote(log.note || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditAmount('');
    setEditNote('');
  };

  const saveEdit = (log) => {
    const parsed = Number(editAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    onEditLog(log.id, {
      amount: parsed,
      note: editNote.trim() || (log.isTopUp ? 'เติมงบเพิ่ม' : 'รายจ่ายค่ากิน')
    });
    cancelEdit();
  };

  return (
    <section className="card">
      <div className="card-header" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="card-title">
            <History size={17} color="#e86f3a" />
            ประวัติรายจ่าย ({dailyLogs.length})
          </h2>
          <p className="card-subtitle">
            กดดินสอเพื่อแก้ไขยอดหรือหมายเหตุ หรือกดถังขยะเพื่อลบและคืนยอดทันที
          </p>
        </div>
      </div>

      {dailyLogs.length === 0 ? (
        <div className="empty-state">
          ยังไม่มีรายการบันทึก — ลองกรอกค่าอาหารมื้อแรกของวันนี้ได้เลย!
        </div>
      ) : (
        <div className="history-groups">
          {grouped.map((group) => (
            <div key={group.key} className="history-day-group">
              <div className="history-day-header">
                <span className="history-day-label">{group.label}</span>
                <span className="history-day-total num">
                  {group.spentSum > 0 && `จ่ายรวม ${formatBaht(group.spentSum)} ฿`}
                  {group.spentSum > 0 && group.topUpSum > 0 && ' • '}
                  {group.topUpSum > 0 && (
                    <span className="log-diff-pos">+{formatBaht(group.topUpSum)} ฿</span>
                  )}
                </span>
              </div>

              <div className="list-stack">
                {group.items.map((log) => {
                  const isEditing = editingId === log.id;
                  if (isEditing) {
                    return (
                      <div key={log.id} className="log-edit-card">
                        <div className="log-edit-inputs">
                          <input
                            type="number"
                            inputMode="decimal"
                            min="1"
                            step="any"
                            aria-label="แก้ไขจำนวนเงิน"
                            className="text-input num"
                            style={{ padding: '7px 10px', fontSize: '0.9rem' }}
                            value={editAmount}
                            onChange={(e) => setEditAmount(e.target.value)}
                          />
                          <input
                            type="text"
                            aria-label="แก้ไขหมายเหตุ"
                            className="text-input"
                            style={{ padding: '7px 10px', fontSize: '0.86rem', fontWeight: 500 }}
                            placeholder="หมายเหตุ"
                            value={editNote}
                            onChange={(e) => setEditNote(e.target.value)}
                          />
                        </div>
                        <div className="log-edit-actions">
                          <button
                            type="button"
                            className="btn-eat"
                            onClick={() => saveEdit(log)}
                          >
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Check size={13} /> บันทึก
                            </span>
                          </button>
                          <button
                            type="button"
                            className="btn-switch-mode"
                            onClick={cancelEdit}
                          >
                            <X size={13} /> ยกเลิก
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={log.id} className="log-item">
                      <div style={{ minWidth: 0 }}>
                        <div className="log-item-title">
                          {log.note}
                          {log.isTopUp && <span className="mini-tag">เติมงบ</span>}
                          {log.isTreat && (
                            <span className="mini-tag tag-mission">มื้อพิเศษ</span>
                          )}
                        </div>
                        <div className="log-item-time">{log.timeLabel}</div>
                      </div>

                      <div className="log-item-right">
                        <span
                          className={`log-item-amount num ${
                            log.isTopUp ? 'log-diff-pos' : ''
                          }`}
                        >
                          {log.isTopUp ? '+' : '-'}
                          {formatBaht(log.amount)} ฿
                        </span>

                        <button
                          type="button"
                          className="btn-ghost-edit"
                          title="แก้ไขรายการนี้"
                          aria-label={`แก้ไข ${log.note}`}
                          onClick={() => startEdit(log)}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost-danger"
                          title="ลบรายการนี้และคืนยอด"
                          aria-label={`ลบ ${log.note}`}
                          onClick={() => onDeleteLog(log.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {dailyLogs.length > 15 && (
        <button
          type="button"
          className="text-link-btn"
          onClick={() => setShowAll((prev) => !prev)}
        >
          {showAll ? 'ย่อรายการ' : `ดูทั้งหมด (${dailyLogs.length} รายการ)`}
        </button>
      )}
    </section>
  );
}
