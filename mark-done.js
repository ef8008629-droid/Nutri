const FIREBASE_URL = process.env.FIREBASE_URL || 'https://dash-41735-default-rtdb.firebaseio.com';

function toArr(v) {
  return Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []);
}

module.exports = async (req, res) => {
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const { itemType, itemId, meal, date } = body;
    if (!itemType || !itemId || !date) {
      return res.status(400).json({ ok: false, error: 'Datos incompletos' });
    }

    const stateRes = await fetch(`${FIREBASE_URL}/todo_state.json`);
    const state = await stateRes.json();
    if (!state) return res.status(404).json({ ok: false, error: 'Estado no encontrado' });

    state.agendaItems = toArr(state.agendaItems);
    state.habits = toArr(state.habits);

    if (itemType === 'agenda') {
      const it = state.agendaItems.find(x => x.id === itemId);
      if (it) it.done = true;
    } else if (itemType === 'habit') {
      const h = state.habits.find(x => x.id === itemId);
      if (h) {
        h.history = h.history || {};
        h.history[date] = true;
      }
    } else if (itemType === 'meal') {
      const h = state.habits.find(x => x.id === itemId);
      if (h) {
        h.meals = h.meals || {};
        h.meals[date] = h.meals[date] || { lunch: false, dinner: false };
        if (meal === 'lunch' || meal === 'both') h.meals[date].lunch = true;
        if (meal === 'dinner' || meal === 'both') h.meals[date].dinner = true;
      }
    }

    state._updatedAt = Date.now();
    await fetch(`${FIREBASE_URL}/todo_state.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state)
    });

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
};
