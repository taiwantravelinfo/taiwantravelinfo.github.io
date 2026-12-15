/**
 * ActivityEventFlutter/lib/domain/event_status.dart rules for the activities page.
 * Offset-free dates use Asia/Taipei (UTC+08:00), independent of the visitor's zone.
 * Load before the activities page renderer; no DOM or data mutations are required.
 */
const EventTimeline = (() => {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const GRACE_PERIOD_MS = 7 * DAY_MS;
  const PRIORITY = Object.freeze({ ongoing: 0, upcoming: 1, ended: 2, unknown: 3 });
  // User-specified navy / matcha / vermilion palette; unknown uses neutral ink.
  const COLORS = Object.freeze({ upcoming: '#24344A', ongoing: '#647653', ended: '#C84938', unknown: '#52616B' });
  const LABELS = {
    'zh-TW': ['尚未開始', '進行中', '已結束', '時間未知'],
    en: ['Not started', 'Ongoing', 'Ended', 'Time unknown'],
    ja: ['未開始', '開催中', '終了', '時間不明'],
    ko: ['시작 전', '진행 중', '종료', '시간 미정'],
    th: ['ยังไม่เริ่ม', 'กำลังดำเนินการ', 'สิ้นสุดแล้ว', 'ไม่ทราบเวลา'],
    vi: ['Chưa bắt đầu', 'Đang diễn ra', 'Đã kết thúc', 'Không rõ thời gian'],
    ms: ['Belum Bermula', 'Sedang Berlangsung', 'Tamat', 'Masa tidak diketahui'],
    fil: ['Hindi pa Nagsisimula', 'Isinasagawa', 'Natapos na', 'Hindi alam ang oras'],
    hi: ['अभी शुरू नहीं हुआ', 'जारी है', 'समाप्त हो गया', 'समय अज्ञात'],
    id: ['Belum Dimulai', 'Sedang Berlangsung', 'Telah Berakhir', 'Waktu tidak diketahui'],
    es: ['Aún no comenzado', 'En curso', 'Finalizado', 'Hora desconocida'],
    de: ['Noch nicht begonnen', 'Läuft', 'Beendet', 'Zeit unbekannt']
  };

  function language() {
    return typeof getWebLang === 'function' ? getWebLang() : 'zh-TW';
  }

  function label(status, lang = language()) {
    const values = LABELS[lang === 'zh' ? 'zh-TW' : lang] || LABELS.en;
    return values[{ upcoming: 0, ongoing: 1, ended: 2, unknown: 3 }[status] ?? 3];
  }

  function clockTime(now) {
    const value = now == null ? Date.now() : new Date(now).getTime();
    if (!Number.isFinite(value)) throw new RangeError('Invalid event clock');
    return value;
  }

  function utcDate(year, month, day, hour, minute, second, millisecond = 0) {
    const result = new Date(0);
    result.setUTCFullYear(year, month - 1, day);
    result.setUTCHours(hour, minute, second, millisecond);
    if (result.getUTCFullYear() !== year || result.getUTCMonth() !== month - 1 || result.getUTCDate() !== day
      || result.getUTCHours() !== hour || result.getUTCMinutes() !== minute || result.getUTCSeconds() !== second) return null;
    return result;
  }

  function parseEventDate(raw, { isEnd = false } = {}) {
    if (typeof raw !== 'string' || !raw.trim()) return null;
    const value = raw.trim().replace(/　/g, ' ').replace(/年|月/g, '/').replace(/日/g, '')
      .replace(/：/g, ':').replace(/[~～至到]/g, ' ').replace(/\s+/g, ' ').trim();
    const dateOnly = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(value);
    if (dateOnly) {
      const [, year, month, day] = dateOnly;
      const parsed = utcDate(Number(year), Number(month), Number(day), isEnd ? 23 : 0, isEnd ? 59 : 0, isEnd ? 59 : 0);
      return parsed ? new Date(parsed.getTime() - 8 * 60 * 60 * 1000) : null;
    }

    const match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})[Tt ](\d{1,2}):(\d{1,2})(?::(\d{1,2})(?:\.(\d{1,9}))?)?(?: ?([Zz]|([+-])(\d{2}):?(\d{2})))?$/.exec(value);
    if (!match) return null;
    const [, year, month, day, hour, minute, seconds, fraction, zone, sign, zoneHour, zoneMinute] = match;
    const parsed = utcDate(Number(year), Number(month), Number(day), Number(hour), Number(minute), Number(seconds || 0), Number((fraction || '').padEnd(3, '0').slice(0, 3)));
    if (!parsed) return null;
    let offsetMinutes = 8 * 60;
    if (zone) {
      if (/^z$/i.test(zone)) offsetMinutes = 0;
      else {
        if (Number(zoneHour) > 23 || Number(zoneMinute) > 59) return null;
        offsetMinutes = (Number(zoneHour) * 60 + Number(zoneMinute)) * (sign === '+' ? 1 : -1);
      }
    }
    return new Date(parsed.getTime() - offsetMinutes * 60 * 1000);
  }

  function parseEventDateRange(rawStart, rawEnd) {
    const start = parseEventDate(rawStart);
    const end = parseEventDate(rawEnd, { isEnd: true });
    return !start || !end || end < start ? null : { start, end };
  }

  function statusOf(event, { now, lang = language() } = {}) {
    const current = clockTime(now);
    const range = parseEventDateRange(event?.StartDateTime ?? event?.start, event?.EndDateTime ?? event?.end);
    const status = !range ? 'unknown' : current < range.start.getTime() ? 'upcoming'
      : current < range.end.getTime() ? 'ongoing' : 'ended';
    return {
      status, start: range?.start || null, end: range?.end || null,
      label: label(status, lang), color: COLORS[status], backgroundColor: COLORS[status], foregroundColor: '#FFFFFF', priority: PRIORITY[status],
      // Exactly seven days after the end is still visible, matching the App.
      visible: !range || range.end.getTime() >= current - GRACE_PERIOD_MS
    };
  }

  function filterVisibleEvents(events, { now } = {}) {
    const current = clockTime(now);
    return Array.from(events).filter(event => statusOf(event, { now: current }).visible);
  }

  function sortEventsByStatus(events, { now } = {}) {
    const current = clockTime(now);
    return Array.from(events, (event, index) => ({ event, index, priority: statusOf(event, { now: current }).priority }))
      .sort((a, b) => a.priority - b.priority || a.index - b.index).map(item => item.event);
  }

  function prepareEvents(events, { now } = {}) {
    const current = clockTime(now);
    return sortEventsByStatus(filterVisibleEvents(events, { now: current }), { now: current });
  }

  return Object.freeze({ GRACE_PERIOD_MS, COLORS, label, parseEventDate, parseEventDateRange, statusOf,
    filterVisibleEvents, sortEventsByStatus, prepareEvents });
})();
