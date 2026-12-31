const webpush = require('web-push');

const FIREBASE_URL = process.env.FIREBASE_URL || 'https://dash-41735-default-rtdb.firebaseio.com';
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || 'BBR_RmatcsjgExBZBNsFKfymAMZiFZMlJY9JlgjGE-O5gIaW89msfZExiOte3sKAZilDGAh1LJZjhZ3H6qit9Jk';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || '';
const VAPID_EMAIL = process.env.VAPID_EMAIL || 'mailto:todo@example.com';

function toArr(v) {
  return Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
}

function getArgentinaNow() {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/San_Juan',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map(p => [p.type, p.value]));
  const dateStr = `${parts.year}-${parts.month}-${parts.day}`;
  const hh = Number(parts.hour === '24' ? '0' : parts.hour);
  const mm = Number(parts.minute);
  return { dateStr, totalMinutes: hh * 60 + mm };
}

function timeToMinutes(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

module.exports = async (req, res) => {
  try {
    if (!VAPID_PRIVATE_KEY) {
      return res.status(500).json({ ok: false, error: 'Falta variable VAPID_PRIVATE_KEY en Vercel' });
    }

    webpush.setVapidDetails(VAPID_EMAIL, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

    const [stateRes, subsRes, logRes] = await Promise.all([
      fetch(`${FIREBASE_URL}/todo_state.json`),
      fetch(`${FIREBASE_URL}/push_subscriptions.json`),
      fetch(`${FIREBASE_URL}/notified_log.json`)
    ]);

    const state = await stateRes.json();
    const subsObj = (await subsRes.json()) || {};
    const notifiedLog = (await logRes.json()) || {};

    const subs = Object.entries(subsObj);
    if (!state || subs.length === 0) {
      return res.status(200).json({ ok: true, sent: 0, note: 'Sin estado o sin suscripciones aún' });
    }

    const { dateStr, totalMinutes } = getArgentinaNow();
    const dueNotifications = [];

    // 1. Check today's Agenda items (time + 30 min)
    for (const item of toArr(state.agendaItems)) {
      if (item.date !== dateStr || item.done) continue;
      const startMin = timeToMinutes(item.start);
      if (startMin === null) continue;
      const key = `agenda_${item.id}_${dateStr}`;
      if (notifiedLog[key]) continue;
      if (totalMinutes >= startMin + 30 && totalMinutes <= startMin + 180) {
        dueNotifications.push({
          key,
          payload: {
            title: 'TODO · Recordatorio',
            body: `¿Completaste "${item.title}"? (estaba a las ${item.start})`,
            itemType: 'agenda',
            itemId: item.id,
            date: dateStr
          }
        });
      }
    }

    // 2. Check today's Habits (reminderTime + 30 min)
    for (const h of toArr(state.habits)) {
      const remMin = timeToMinutes(h.reminderTime);
      if (remMin === null) continue;
      const isDone = h.type === 'meals'
        ? Boolean(h.meals && h.meals[dateStr] && h.meals[dateStr].lunch && h.meals[dateStr].dinner)
        : Boolean(h.history && h.history[dateStr]);
      if (isDone) continue;
      const key = `habit_${h.id}_${dateStr}`;
      if (notifiedLog[key]) continue;
      if (totalMinutes >= remMin + 30 && totalMinutes <= remMin + 180) {
        dueNotifications.push({
          key,
          payload: {
            title: 'TODO · Hábito',
            body: `¿${h.title}? (horario ${h.reminderTime})`,
            itemType: h.type === 'meals' ? 'meal' : 'habit',
            itemId: h.id,
            meal: 'both',
            date: dateStr
          }
        });
      }
    }

    let sent = 0;
    for (const n of dueNotifications) {
      for (const [subKey, subscription] of subs) {
        try {
          await webpush.sendNotification(subscription, JSON.stringify(n.payload));
          sent++;
        } catch (err) {
          if (err.statusCode === 404 || err.statusCode === 410) {
            await fetch(`${FIREBASE_URL}/push_subscriptions/${subKey}.json`, { method: 'DELETE' });
          }
        }
      }
      notifiedLog[n.key] = Date.now();
    }

    if (dueNotifications.length > 0) {
      await fetch(`${FIREBASE_URL}/notified_log.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(notifiedLog)
      });
    }

    return res.status(200).json({ ok: true, dateStr, totalMinutes, checked: dueNotifications.length, sent });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
};
