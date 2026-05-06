import React, { useState, useRef } from 'react';
import { UploaderService } from '../services/UploaderService';
import { useAuth } from '../context/AuthContext';
import JSZip from 'jszip';
import { API_BASE_URL } from '../config';

export const Dashboard: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<string>('');
  
  const [speed, setSpeed] = useState<string>('');
  const [eta, setEta] = useState<string>('');
  
  const [emailToShare, setEmailToShare] = useState('');
  const [emailStatus, setEmailStatus] = useState('');
  
  const startTimeRef = useRef<number | null>(null);
  const lastBytesRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  const { token } = useAuth();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      if (e.target.files.length === 1) {
        setFile(e.target.files[0]);
      } else {
        setStatus('Zipping files...');
        const zip = new JSZip();
        for (let i = 0; i < e.target.files.length; i++) {
          const f = e.target.files[i];
          zip.file(f.name, f);
        }
        const content = await zip.generateAsync({ type: 'blob' });
        const zippedFile = new File([content], 'cyphershare_archive.zip', { type: 'application/zip' });
        setFile(zippedFile);
        setStatus('');
      }
    }
  };

  const createSession = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/relay/session`, { method: 'POST' });
      const data = await res.json();
      setCode(data.code);
      setStatus('Session created. Waiting for receiver to connect...');
      
      if (file) {
        startTimeRef.current = Date.now();
        lastTimeRef.current = Date.now();
        lastBytesRef.current = 0;

        const uploader = new UploaderService(file, data.code);
        uploader.startUpload(
          (p, bytesTransferred, totalBytes) => {
            setProgress(p);
            
            const now = Date.now();
            const timeElapsed = (now - lastTimeRef.current) / 1000;
            if (timeElapsed > 0.5) {
              const bytesSinceLast = bytesTransferred - lastBytesRef.current;
              const currentSpeedBps = bytesSinceLast / timeElapsed;
              
              const speedMBps = (currentSpeedBps / (1024 * 1024)).toFixed(2);
              setSpeed(`${speedMBps} MB/s`);
              
              if (currentSpeedBps > 0) {
                const bytesRemaining = totalBytes - bytesTransferred;
                const secondsRemaining = Math.round(bytesRemaining / currentSpeedBps);
                
                if (secondsRemaining < 60) {
                  setEta(`${secondsRemaining}s`);
                } else {
                  const m = Math.floor(secondsRemaining / 60);
                  const s = secondsRemaining % 60;
                  setEta(`${m}m ${s}s`);
                }
              }
              
              lastTimeRef.current = now;
              lastBytesRef.current = bytesTransferred;
            }
          },
          () => {
            setStatus('Upload complete!');
            setSpeed('');
            setEta('');
          },
          (err) => setStatus('Error: ' + err)
        );
      }
    } catch (error) {
      console.error(error);
      setStatus('Failed to create session');
    }
  };

  const shareViaEmail = async () => {
    if (!emailToShare || !code) return;
    setEmailStatus('Sending...');
    try {
      const res = await fetch(`${API_BASE_URL}/api/relay/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ toEmail: emailToShare, sessionCode: code })
      });
      if (res.ok) setEmailStatus('Email sent!');
      else setEmailStatus('Failed to send email.');
    } catch (e) {
      setEmailStatus('Error sending email.');
    }
  };

  const handleUpgrade = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/payment/checkout`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        window.location.href = data.url;
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-8 bg-slate-800 rounded-xl shadow-2xl border border-slate-700 backdrop-blur-md bg-opacity-80 mt-10 relative">
      
      {token && (
        <button 
          onClick={handleUpgrade}
          className="absolute top-4 right-4 bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-300 hover:to-orange-400 text-slate-900 text-xs font-bold py-1 px-3 rounded-full shadow-lg"
        >
          Upgrade to Business
        </button>
      )}

      <h2 className="text-3xl font-bold mb-6 text-teal-400">Send Files</h2>
      <div className="mb-6 p-10 border-2 border-dashed border-slate-600 rounded-lg text-center hover:border-teal-500 transition cursor-pointer">
        <input type="file" multiple onChange={handleFileChange} className="hidden" id="fileInput" />
        <label htmlFor="fileInput" className="cursor-pointer text-slate-300">
          {file ? file.name : 'Click to select or drag and drop files here'}
        </label>
      </div>

      <button 
        onClick={createSession}
        disabled={!file}
        className="w-full py-3 bg-teal-500 hover:bg-teal-600 disabled:bg-slate-700 text-white font-bold rounded-lg transition shadow-[0_0_15px_rgba(20,184,166,0.5)]"
      >
        Generate Code & Send
      </button>

      {code && (
        <div className="mt-8 text-center animate-pulse">
          <p className="text-slate-400">Share this code with the receiver:</p>
          <p className="text-5xl font-mono font-bold text-white tracking-widest mt-2">{code}</p>
          
          <div className="mt-6 p-4 bg-slate-900 rounded-lg border border-slate-700 animate-none">
            <h4 className="text-sm font-semibold text-slate-400 mb-2 text-left">Share Code via Email</h4>
            <div className="flex gap-2">
              <input 
                type="email" 
                placeholder="receiver@example.com" 
                value={emailToShare}
                onChange={(e) => setEmailToShare(e.target.value)}
                className="flex-1 bg-slate-800 text-slate-200 px-3 py-2 rounded focus:outline-none focus:ring-1 focus:ring-teal-500 text-sm"
              />
              <button 
                onClick={shareViaEmail}
                className="bg-teal-600 hover:bg-teal-500 text-white px-4 py-2 rounded text-sm transition"
              >
                Send
              </button>
            </div>
            {emailStatus && <p className="text-xs text-teal-400 mt-2 text-left">{emailStatus}</p>}
          </div>
        </div>
      )}

      {status && (
        <div className="mt-6">
          <div className="flex justify-between text-sm text-slate-300 mb-2">
            <span>{status}</span>
            {progress > 0 && progress < 100 && (
              <span className="flex gap-4">
                {speed && <span className="text-teal-400">{speed}</span>}
                {eta && <span className="text-blue-400">ETA: {eta}</span>}
              </span>
            )}
          </div>
          {progress > 0 && (
            <div className="w-full bg-slate-700 rounded-full h-2.5 overflow-hidden">
              <div className="bg-gradient-to-r from-teal-500 to-blue-500 h-2.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
