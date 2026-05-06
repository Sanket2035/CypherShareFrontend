import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config';

export const AdminDashboard: React.FC = () => {
  const [health, setHealth] = useState<any>(null);
  const [memory, setMemory] = useState<any>(null);
  const [error, setError] = useState<string>('');
  const { token, email } = useAuth();

  useEffect(() => {
    if (email !== 'admin@cyphershare.com') {
      setError("Access Denied: Master Admin privileges required.");
      return;
    }

    const fetchMetrics = async () => {
      try {
        const healthRes = await fetch(`${API_BASE_URL}/actuator/health`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (healthRes.ok) setHealth(await healthRes.json());
        else setError("Failed to fetch health data. Check permissions.");

        const memRes = await fetch(`${API_BASE_URL}/actuator/metrics/jvm.memory.used`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (memRes.ok) setMemory(await memRes.json());
      } catch (err) {
        setError("Network error fetching actuator metrics.");
      }
    };
    fetchMetrics();
  }, [token, email]);

  return (
    <div className="max-w-4xl mx-auto p-6 bg-slate-900/50 backdrop-blur-md rounded-xl border border-rose-900 shadow-2xl">
      <h2 className="text-2xl font-bold text-rose-500 mb-6 flex items-center gap-2">
        <span className="w-3 h-3 rounded-full bg-rose-500 animate-pulse"></span>
        Master Admin Terminal
      </h2>

      {error ? (
        <div className="p-4 bg-rose-900/50 border border-rose-500 text-rose-200 rounded-lg">{error}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 bg-slate-800 rounded-lg border border-slate-700">
            <h3 className="text-lg font-semibold text-slate-300 mb-4">System Health</h3>
            <div className="text-4xl font-bold text-teal-400">
              {health?.status || 'LOADING'}
            </div>
          </div>
          <div className="p-6 bg-slate-800 rounded-lg border border-slate-700">
            <h3 className="text-lg font-semibold text-slate-300 mb-4">JVM Memory Used</h3>
            <div className="text-4xl font-bold text-blue-400">
              {memory ? (memory.measurements[0].value / (1024 * 1024)).toFixed(2) + ' MB' : 'LOADING'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
