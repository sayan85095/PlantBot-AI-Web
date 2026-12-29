import React, { useEffect, useState, useMemo } from 'react';
import { TrendingUp, ArrowRight, Sprout } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import api from '../services/api';

const RecoveryTrackerCard = () => {
  const [scans, setScans] = useState([]);
  const [selectedCrop, setSelectedCrop] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/predictions');
        const list = Array.isArray(res.data) ? res.data : [];
        setScans(list);
        if (list.length > 0) {
          const counts = {};
          list.forEach((s) => {
            counts[s.plant] = (counts[s.plant] || 0) + 1;
          });
          const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || list[0].plant;
          setSelectedCrop(best);
        }
      } catch {
        setScans([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const crops = useMemo(() => [...new Set(scans.map((s) => s.plant))], [scans]);

  const cropScans = useMemo(() => {
    return scans
      .filter((s) => s.plant === selectedCrop)
      .slice()
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  }, [scans, selectedCrop]);

  const before = cropScans[0];
  const latest = cropScans[cropScans.length - 1];

  // Health score: Healthy = 100, Diseased = inverse scaled by confidence
  const healthScore = (scan) => {
    if (!scan) return 0;
    if (scan.status === 'Healthy') return Math.round(Math.min(100, Math.max(85, scan.confidence)));
    return Math.round(Math.max(10, 100 - scan.confidence * 0.7));
  };

  const chartData = cropScans.map((s, idx) => ({
    label: `Scan ${idx + 1}`,
    health: healthScore(s),
    date: s.created_at ? new Date(s.created_at).toLocaleDateString() : '',
  }));

  const delta = before && latest ? healthScore(latest) - healthScore(before) : 0;

  return (
    <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Plant Recovery Tracker</h3>
            <p className="text-[11px] text-slate-500">Compare Week 1 vs Latest Scan progress</p>
          </div>
        </div>

        {crops.length > 0 && (
          <select
            value={selectedCrop}
            onChange={(e) => setSelectedCrop(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
          >
            {crops.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <p className="text-xs text-slate-400 py-4 text-center">Loading your crop scan history...</p>
      ) : cropScans.length < 2 ? (
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-center space-y-1">
          <Sprout className="w-6 h-6 text-emerald-500 mx-auto" />
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Scan the same crop at least twice to track recovery!
          </p>
          <p className="text-[11px] text-slate-500">
            Upload a Week 1 photo and a follow-up photo to see before vs after health progress.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
              <span className="text-[10px] font-bold uppercase text-slate-400">Before (First Scan)</span>
              <p className="text-sm font-black mt-0.5 truncate">{before.disease}</p>
              <p className="text-xs font-bold text-slate-500 mt-1">Health Score: {healthScore(before)}%</p>
            </div>
            <div className="flex flex-col items-center justify-center text-center py-1">
              <ArrowRight className="w-5 h-5 text-emerald-500 hidden sm:block" />
              <span
                className={`px-3 py-1 rounded-full text-xs font-black mt-1 ${
                  delta > 0
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    : delta < 0
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                }`}
              >
                {delta > 0 ? `+${delta}% Improved` : delta < 0 ? `${delta}% Declined` : 'Stable'}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70">
              <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">After (Latest Scan)</span>
              <p className="text-sm font-black mt-0.5 truncate">{latest.disease}</p>
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 mt-1">Health Score: {healthScore(latest)}%</p>
            </div>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }} />
                <Line type="monotone" dataKey="health" stroke="#10b981" strokeWidth={3} dot={{ r: 4, fill: '#10b981' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecoveryTrackerCard;
