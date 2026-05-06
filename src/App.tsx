import { useState, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { Receiver } from './components/Receiver';
import { Login } from './components/Login';
import { Register } from './components/Register';
import { AuditDashboard } from './components/AuditDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { useAuth } from './context/AuthContext';

function App() {
  const [view, setView] = useState<'home' | 'send' | 'receive' | 'login' | 'register' | 'history' | 'admin'>('home');
  const { isAuthenticated, login, logout, email } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const emailParam = params.get('email');
    const tier = params.get('tier');

    if (token && emailParam && tier) {
      login(token, emailParam, tier);
      window.history.replaceState({}, document.title, window.location.pathname);
      setView('send');
    }
  }, [login]);

  useEffect(() => {
    if (isAuthenticated && (view === 'login' || view === 'register')) {
      setView('send');
    }
  }, [isAuthenticated, view]);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans">
      <header className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="text-2xl font-bold text-teal-400 flex items-center gap-2 cursor-pointer" onClick={() => setView('home')}>
          <div className="w-8 h-8 rounded-lg bg-teal-500 rotate-45 flex items-center justify-center">
            <div className="w-4 h-4 rounded-sm bg-slate-900 -rotate-45"></div>
          </div>
          CypherShare
        </div>
        <nav>
          <ul className="flex space-x-6 font-semibold">
            <li><button onClick={() => setView('send')} className={`hover:text-teal-300 transition ${view === 'send' ? 'text-teal-400' : 'text-slate-300'}`}>Send</button></li>
            <li><button onClick={() => setView('receive')} className={`hover:text-teal-300 transition ${view === 'receive' ? 'text-teal-400' : 'text-slate-300'}`}>Receive</button></li>
            {isAuthenticated && (
              <li><button onClick={() => setView('history')} className={`hover:text-teal-300 transition ${view === 'history' ? 'text-teal-400' : 'text-slate-300'}`}>History</button></li>
            )}
            {email === 'admin@cyphershare.com' && (
              <li><button onClick={() => setView('admin')} className={`hover:text-rose-400 transition ${view === 'admin' ? 'text-rose-500' : 'text-slate-300'}`}>Admin</button></li>
            )}
            {isAuthenticated ? (
              <>
                <li className="text-slate-400 flex items-center text-sm">[{email}]</li>
                <li><button onClick={() => { logout(); setView('home'); }} className="hover:text-red-400 transition text-slate-300">Logout</button></li>
              </>
            ) : (
              <>
                <li><button onClick={() => setView('login')} className={`hover:text-teal-300 transition ${view === 'login' ? 'text-teal-400' : 'text-slate-300'}`}>Login</button></li>
                <li><button onClick={() => setView('register')} className="px-4 py-1 bg-teal-500 hover:bg-teal-400 text-slate-900 rounded-md transition">Sign Up</button></li>
              </>
            )}
          </ul>
        </nav>
      </header>

      <main className="container mx-auto p-6">
        {view === 'home' && (
          <div className="text-center mt-20 animate-fade-in-up">
            <h1 className="text-6xl font-extrabold mb-6 tracking-tight bg-gradient-to-r from-teal-400 to-blue-500 bg-clip-text text-transparent">
              Enterprise Zero-Knowledge Sharing
            </h1>
            <p className="text-xl text-slate-400 mb-12 max-w-2xl mx-auto leading-relaxed">
              Secure, chunked file sharing with end-to-end encryption. The backend never sees your data or your keys.
            </p>
            <div className="flex justify-center gap-6">
              <button onClick={() => setView('send')} className="px-8 py-4 bg-teal-500 hover:bg-teal-400 text-slate-900 rounded-lg font-bold shadow-lg shadow-teal-500/20 transition transform hover:-translate-y-1">
                Start Sending
              </button>
              <button onClick={() => setView('receive')} className="px-8 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg font-bold shadow-lg transition transform hover:-translate-y-1">
                Receive a File
              </button>
            </div>
          </div>
        )}

        {view === 'send' && (isAuthenticated ? <Dashboard /> : <Login />)}
        {view === 'receive' && <Receiver />}
        {view === 'history' && (isAuthenticated ? <AuditDashboard /> : <Login />)}
        {view === 'admin' && (email === 'admin@cyphershare.com' ? <AdminDashboard /> : <Login />)}
        {view === 'login' && <Login />}
        {view === 'register' && <Register />}
      </main>
    </div>
  );
}

export default App;
