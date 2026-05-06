import React, { useState } from 'react';
import { ReceiverService } from '../services/ReceiverService';

export const Receiver: React.FC = () => {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState(0);

  const startReceiving = () => {
    setStatus('Connecting to sender...');
    const receiver = new ReceiverService(code);
    receiver.startReceiving(
      (p) => setProgress(p),
      (blob, filename) => {
        setStatus('Download complete!');
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      },
      (err) => setStatus('Error: ' + err)
    );
  };

  return (
    <div className="max-w-md mx-auto p-8 bg-slate-800 rounded-xl shadow-2xl border border-slate-700 backdrop-blur-md bg-opacity-80 mt-10">
      <h2 className="text-3xl font-bold mb-6 text-teal-400">Receive a File</h2>
      
      <div className="mb-6">
        <label className="block text-slate-400 mb-2 font-semibold">Enter 6-Digit Code</label>
        <input 
          type="text" 
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="000000"
          className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white font-mono text-center text-3xl tracking-widest focus:outline-none focus:border-teal-500 transition"
          maxLength={6}
        />
      </div>

      <button 
        onClick={startReceiving}
        disabled={code.length !== 6}
        className="w-full py-3 bg-teal-500 hover:bg-teal-600 disabled:bg-slate-700 text-white font-bold rounded-lg transition"
      >
        Connect & Download
      </button>

      {status && (
        <div className="mt-6 text-center">
          <p className="text-slate-300">{status}</p>
          {progress === -1 && <p className="text-teal-400 mt-2 animate-bounce">Receiving chunks...</p>}
        </div>
      )}
    </div>
  );
};
