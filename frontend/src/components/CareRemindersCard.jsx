import React, { useEffect, useState } from 'react';
import { BellRing, Plus, CheckCircle2, Trash2, Mail, CalendarClock } from 'lucide-react';
import api from '../services/api';

const CareRemindersCard = () => {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [plant, setPlant] = useState('Tomato');
  const [title, setTitle] = useState('Copper Fungicide Spray');
  const [intervalDays, setIntervalDays] = useState(3);
  const [saving, setSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const loadReminders = async () => {
    try {
      const res = await api.get('/reminders');
      setReminders(Array.isArray(res.data) ? res.data : []);
    } catch {
      setReminders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReminders();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!plant.trim() || !title.trim()) return;
    setSaving(true);
    setFeedbackMsg('');
    try {
      await api.post('/reminders', {
        plant: plant.trim(),
        title: title.trim(),
        interval_days: Number(intervalDays) || 3,
        send_confirmation_email: true,
      });
      setFeedbackMsg('Reminder created & email queued via Gmail API!');
      await loadReminders();
    } catch (err) {
      setFeedbackMsg(err.response?.data?.detail || 'Could not create reminder.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      await api.put(`/reminders/${id}/toggle`);
      loadReminders();
    } catch {}
  };

  const handleSendEmailNow = async (id) => {
    setFeedbackMsg('');
    try {
      const res = await api.post(`/reminders/${id}/send-email`);
      setFeedbackMsg(res.data.detail || 'Reminder email sent!');
    } catch (err) {
      setFeedbackMsg(err.response?.data?.detail || 'Email send failed.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/reminders/${id}`);
      loadReminders();
    } catch {}
  };

  return (
    <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <BellRing className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">Spray & Watering Reminders</h3>
          <p className="text-[11px] text-slate-500">Schedule crop care with automatic Gmail API email alerts</p>
        </div>
      </div>

      <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <input
          type="text"
          value={plant}
          onChange={(e) => setPlant(e.target.value)}
          placeholder="Crop (e.g. Tomato)"
          className="sm:col-span-3 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          required
        />
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Task (e.g. Neem oil spray)"
          className="sm:col-span-5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          required
        />
        <select
          value={intervalDays}
          onChange={(e) => setIntervalDays(Number(e.target.value))}
          className="sm:col-span-2 px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
        >
          <option value={1}>Every 1d</option>
          <option value={3}>Every 3d</option>
          <option value={5}>Every 5d</option>
          <option value={7}>Every 7d</option>
          <option value={14}>Every 14d</option>
        </select>
        <button
          type="submit"
          disabled={saving}
          className="sm:col-span-2 flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </form>

      {feedbackMsg && (
        <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{feedbackMsg}</p>
      )}

      {loading ? (
        <p className="text-xs text-slate-400">Loading reminders...</p>
      ) : reminders.length === 0 ? (
        <p className="text-xs text-slate-400 py-2">No care reminders yet. Add your first spray or watering alert above!</p>
      ) : (
        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {reminders.map((r) => (
            <div
              key={r.id}
              className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${
                r.is_completed
                  ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 opacity-70'
                  : 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200/70 dark:border-amber-800/50'
              }`}
            >
              <button
                type="button"
                onClick={() => handleToggle(r.id)}
                className="flex items-start gap-2.5 text-left cursor-pointer"
              >
                <CheckCircle2 className={`w-4 h-4 mt-0.5 shrink-0 ${r.is_completed ? 'text-emerald-500' : 'text-slate-400'}`} />
                <div>
                  <p className={`text-xs font-extrabold ${r.is_completed ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                    {r.title} <span className="text-emerald-600 dark:text-emerald-400">({r.plant})</span>
                  </p>
                  <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                    <CalendarClock className="w-3 h-3" />
                    Every {r.interval_days}d • Next: {new Date(r.next_due_at).toLocaleDateString()}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSendEmailNow(r.id)}
                  title="Send reminder email now"
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(r.id)}
                  title="Delete reminder"
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CareRemindersCard;
