import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL } from '../config';

interface TransferAudit {
  sessionCode: string;
  startedAt: number;
  completedAt: number;
  fileSize: number;
  receiverIp: string;
}

export const AuditDashboard: React.FC = () => {
  const [audits, setAudits] = useState<TransferAudit[]>([]);
  const [loading, setLoading] = useState(true);
  const { token } = useAuth();

  useEffect(() => {
    const fetchAudits = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/relay/audits`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (res.ok) {
          const data = await res.json();
          setAudits(data);
        }
      } catch (err) {
        console.error("Failed to fetch audits", err);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchAudits();
  }, [token]);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-slate-900/50 backdrop-blur-md rounded-xl border border-slate-700 shadow-2xl">
      <h2 className="text-2xl font-bold text-white mb-6">Transfer History</h2>
      
      {loading ? (
        <div className="text-slate-400 animate-pulse">Loading your secure transfer logs...</div>
      ) : audits.length === 0 ? (
        <div className="text-slate-400">No transfers found in your history.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="text-xs uppercase bg-slate-800 text-slate-400">
              <tr>
                <th className="px-6 py-3 rounded-tl-lg">Session Code</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Size</th>
                <th className="px-6 py-3 rounded-tr-lg">Receiver IP</th>
              </tr>
            </thead>
            <tbody>
              {audits.map((audit, idx) => (
                <tr key={idx} className="border-b border-slate-700 hover:bg-slate-800/50 transition">
                  <td className="px-6 py-4 font-mono text-teal-400">{audit.sessionCode}</td>
                  <td className="px-6 py-4">{new Date(audit.startedAt).toLocaleString()}</td>
                  <td className="px-6 py-4">
                    {audit.completedAt ? (
                      <span className="text-green-400 flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-green-400"></span> Completed</span>
                    ) : (
                      <span className="text-yellow-400 flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-yellow-400"></span> Incomplete</span>
                    )}
                  </td>
                  <td className="px-6 py-4">{formatSize(audit.fileSize)}</td>
                  <td className="px-6 py-4 font-mono">{audit.receiverIp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
