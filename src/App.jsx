import React, { useState, useEffect } from 'react';
import { Lightbulb, Target, Menu, X } from 'lucide-react';
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import IdeaSystem from './components/IdeaSystem';
import GoalsDashboard from './components/GoalsDashboard';

const App = () => {
  const [userRole, setUserRole] = useState('employee'); // 'employee' or 'direction'
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [activeTab, setActiveTab] = useState('ideas');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setIsAuthenticated(true);
        setUserRole('direction');
      } else {
        setIsAuthenticated(false);
        setUserRole('employee');
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
      setUserRole('direction');
      setIsAuthenticated(true);
      setShowLogin(false);
    } catch (error) {
      setAuthError('Credenciales incorrectas. Por favor, intente de nuevo.');
      console.error('Login error:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsAuthenticated(false);
      setUserRole('employee');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (showLogin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-primary p-4">
        <div className="bg-white p-8 rounded-2xl shadow-2xl w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold text-brand-primary">Acceso Dirección</h2>
            <p className="text-slate-500">Ingrese sus credenciales para gestionar la estrategia</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            {authError && (
              <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl text-center font-medium">
                {authError}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Correo Electrónico</label>
              <input 
                type="email" 
                required 
                className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-secondary outline-none" 
                placeholder="admin@daimonia.com" 
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
              <input 
                type="password" 
                required 
                className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-secondary outline-none" 
                placeholder="••••••••" 
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="w-full bg-brand-primary text-white p-3 rounded-xl font-bold hover:bg-slate-800 transition-colors shadow-lg">
              Entrar al Panel de Gestión
            </button>
            <button
              type="button"
              onClick={() => setShowLogin(false)}
              className="w-full text-slate-500 text-sm hover:text-brand-primary transition-colors"
            >
              Cancelar y volver como Empleado
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-brand-bg font-sans text-brand-text">
      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        ${isSidebarOpen ? 'w-52' : 'w-16'}
        transition-all duration-300 bg-brand-primary text-white flex flex-col h-screen sticky top-0 z-50
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        fixed lg:relative
      `}>
        <div className="p-4 flex items-center gap-3 overflow-hidden">
          <div className="w-8 h-8 bg-brand-secondary rounded-lg shrink-0 flex items-center justify-center font-bold text-lg">D</div>
          {isSidebarOpen && <span className="text-lg font-bold tracking-tight">DAIMONIA</span>}
        </div>

        <nav className="flex-1 px-3 space-y-2 mt-4">
          <button
            onClick={() => {
              setActiveTab('ideas');
              setIsMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-3 p-2.5 rounded-xl transition-all ${activeTab === 'ideas' ? 'bg-brand-secondary text-white shadow-lg shadow-cyan-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <Lightbulb size={20} />
            {isSidebarOpen && <span className="font-medium text-sm">Banco de Ideas</span>}
          </button>
          <button
            onClick={() => {
              setActiveTab('goals');
              setIsMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-3 p-2.5 rounded-xl transition-all ${activeTab === 'goals' ? 'bg-brand-secondary text-white shadow-lg shadow-cyan-900/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <Target size={20} />
            {isSidebarOpen && <span className="font-medium text-sm">Objetivos Estratégicos</span>}
          </button>
        </nav>

        <div className="p-3 border-t border-slate-700 space-y-2">
          <button
            onClick={() => {
              if (userRole === 'direction') handleLogout();
              else setShowLogin(true);
            }}
            className="w-full flex items-center justify-center gap-2 p-2 rounded-lg hover:bg-slate-800 transition-colors text-xs font-medium"
          >
            {userRole === 'direction' ? 'Cerrar Sesión' : 'Acceso Dirección'}
          </button>
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="hidden lg:flex w-full items-center justify-center p-2 rounded-lg hover:bg-slate-800 transition-colors"
          >
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Top Header REMOVED */}

        {/* Page Content */}
        <div className="flex-1 overflow-auto">
          {activeTab === 'ideas' ? (
            <IdeaSystem userRole={userRole} />
          ) : (
            <GoalsDashboard userRole={userRole} />
          )}
        </div>
      </main>
    </div>
  );
};
export default App;
