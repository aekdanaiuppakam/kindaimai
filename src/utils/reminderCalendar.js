/**
 * Generates and downloads a recurring daily .ics calendar reminder
 * so iPhone (iOS Calendar) and Android users get a 100% reliable OS-native
 * notification at their chosen time even when the web app is closed.
 */
export function buildDailyReminderIcs(timeStr = '20:00', appUrl = 'https://kindaimai-three.vercel.app/') {
  const [rawH, rawM] = String(timeStr || '20:00').split(':').map(Number);
  const hh = Number.isFinite(rawH) ? Math.min(23, Math.max(0, rawH)) : 20;
  const mm = Number.isFinite(rawM) ? Math.min(59, Math.max(0, rawM)) : 0;

  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0);
  if (start.getTime() < now.getTime()) {
    start.setDate(start.getDate() + 1);
  }
  const end = new Date(start.getTime() + 10 * 60 * 1000);

  const pad = (n) => String(n).padStart(2, '0');
  const formatLocal = (dt) =>
    `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
  const formatUtc = (dt) =>
    `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T${pad(dt.getUTCHours())}${pad(dt.getUTCMinutes())}${pad(dt.getUTCSeconds())}Z`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KinDaiMai//Daily Food Budget Reminder//TH',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:kindaimai-daily-reminder-${pad(hh)}${pad(mm)}@kindaimai.app`,
    `DTSTAMP:${formatUtc(now)}`,
    `DTSTART:${formatLocal(start)}`,
    `DTEND:${formatLocal(end)}`,
    'RRULE:FREQ=DAILY',
    'SUMMARY:🐱 จดค่ากินวันนี้กับน้องส้ม (กินได้มั้ย?)',
    `DESCRIPTION:แวะมาจดค่ากินวันนี้และเช็กงบคงเหลือกับน้องส้มได้ที่ ${appUrl}`,
    `URL:${appUrl}`,
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    'DESCRIPTION:เหมียว~ ถึงเวลาจดค่ากินวันนี้กับน้องส้มแล้วนะ!',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ];

  return `${lines.join('\r\n')}\r\n`;
}

export function downloadDailyReminderIcs(timeStr = '20:00') {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://kindaimai-three.vercel.app/';
  const ics = buildDailyReminderIcs(timeStr, origin);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kindaimai-reminder-${String(timeStr).replace(':', '')}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
