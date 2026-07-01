import React, { useState, useEffect } from 'react';
import { Target, ChevronRight, Layers, Plus, TrendingUp, Users, ArrowUpCircle } from 'lucide-react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';

const GoalsDashboard = ({ userRole }) => {
  const [goals, setGoals] = useState([]);
  const [newGoal, setNewGoal] = useState({ title: '', area: 'General', target: '', deadline: '', priority: 'Medium' });

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'goals'), (snapshot) => {
      const goalsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setGoals(goalsData);
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newGoal.title || !newGoal.target) return;

    const goalData = {
      ...newGoal,
      progress: 0,
      owner: 'Dirección General',
      dateCreated: new Date().toLocaleDateString(),
      createdAt: serverTimestamp(),
    };

    try {
      await addDoc(collection(db, 'goals'), goalData);
      setNewGoal({ title: '', area: 'General', target: '', deadline: '', priority: 'Medium' });
    } catch (error) {
      console.error('Error adding goal: ', error);
    }
  };

  const updateProgress = async (id, progress) => {
    try {
      const goalRef = doc(db, 'goals', id);
      await updateDoc(goalRef, {
        progress: Math.min(100, Math.max(0, progress))
      });
    } catch (error) {
      console.error('Error updating progress: ', error);
    }
  };

  return (
    <div className="p-6 space-y-8">
      {/* Goal Setting (Management) - Only for Direction */}
      {userRole === 'direction' && (
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-2 mb-4">
            <Target className="text-brand-secondary" />
            <h2 className="text-2xl font-bold text-brand-primary">Definición de Objetivos Estratégicos</h2>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2 space-y-2">
              <label className="block text-sm font-medium text-slate-600">Objetivo Estratégico</label>
              <input
                type="text"
                className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-secondary outline-none"
                value={newGoal.title}
                onChange={e => setNewGoal({...newGoal, title: e.target.value})}
                placeholder="Ej: Incrementar la cuota de mercado en un 15%"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-600">Área Responsable</label>
              <select
                className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-secondary outline-none"
                value={newGoal.area}
                onChange={e => setNewGoal({...newGoal, area: e.target.value})}
              >
                <option>General</option>
                <option>Operaciones</option>
                <option>Ventas</option>
                <option>Recursos Humanos</option>
                <option>Tecnología</option>
                <option>Finanzas</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-600">Meta (KPI)</label>
              <input
                type="text"
                className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-secondary outline-none"
                value={newGoal.target}
                onChange={e => setNewGoal({...newGoal, target: e.target.value})}
                placeholder="Ej: 15% de crecimiento"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-600">Fecha Límite</label>
              <input
                type="date"
                className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-secondary outline-none"
                value={newGoal.deadline}
                onChange={e => setNewGoal({...newGoal, deadline: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-600">Prioridad</label>
              <select
                className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-secondary outline-none"
                value={newGoal.priority}
                onChange={e => setNewGoal({...newGoal, priority: e.target.value})}
              >
                <option>Alta</option>
                <option>Media</option>
                <option>Baja</option>
              </select>
            </div>
            <div className="md:col-span-2 flex items-end">
              <button type="submit" className="w-full flex items-center justify-center gap-2 bg-brand-primary text-white px-6 py-2 rounded-lg hover:bg-slate-800 transition-colors font-medium">
                <Plus size={18} /> Publicar Objetivo
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Goals Cascade View */}
      <section className="space-y-6">
        <div className="flex items-center gap-2">
          <Layers className="text-brand-secondary" />
          <h2 className="text-2xl font-bold text-brand-primary">Despliegue de Estrategia</h2>
        </div>

        <div className="space-y-8">
          {/* General Direction Level */}
          <div className="relative pl-8 border-l-4 border-brand-primary space-y-6">
            <div className="absolute -left-[14px] top-0 w-6 h-6 bg-brand-primary rounded-full flex items-center justify-center text-white">
              <TrendingUp size={14} />
            </div>
            <div className="flex items-center gap-2 text-lg font-bold text-brand-primary uppercase tracking-wide">
              Dirección General
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {goals.filter(g => g.area === 'General').map(goal => (
                <GoalCard key={goal.id} goal={goal} updateProgress={updateProgress} userRole={userRole} />
              ))}
            </div>

            {/* Areas Level */}
            <div className="pl-8 border-l-2 border-slate-300 space-y-8 mt-12">
              {['Operaciones', 'Ventas', 'Recursos Humanos', 'Tecnología', 'Finanzas'].map(area => {
                const areaGoals = goals.filter(g => g.area === area);
                if (areaGoals.length === 0) return null;
                return (
                  <div key={area} className="space-y-4">
                    <div className="flex items-center gap-2 text-md font-semibold text-slate-600">
                      <Users size={18} className="text-brand-secondary" />
                      {area}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {areaGoals.map(goal => (
                        <GoalCard key={goal.id} goal={goal} updateProgress={updateProgress} userRole={userRole} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

const GoalCard = ({ goal, updateProgress, userRole }) => {
  const handleAddProgress = () => {
    const contribution = prompt('¿Cuánto progreso deseas sumar a este objetivo? (Ej: 5 para 5%)');
    if (contribution !== null && !isNaN(contribution)) {
      updateProgress(goal.id, goal.progress + parseFloat(contribution));
    }
  };

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 hover:border-brand-secondary transition-colors group">
      <div className="flex justify-between items-start mb-2">
        <h4 className="font-bold text-brand-primary text-sm leading-tight">{goal.title}</h4>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
          goal.priority === 'Alta' ? 'bg-red-100 text-red-600' :
          goal.priority === 'Media' ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-600'
        }`}>
          {goal.priority}
        </span>
      </div>
      <div className="text-xs text-slate-500 mb-3 flex items-center gap-1">
        <Target size={12} /> Meta: {goal.target}
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-xs font-medium">
          <span className="text-slate-400">Progreso</span>
          <span className="text-brand-primary">{goal.progress}%</span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
          <div
            className="bg-brand-secondary h-full transition-all duration-500"
            style={{ width: `${goal.progress}%` }}
          />
        </div>
        <div className="flex gap-2 mt-3">
          {userRole === 'employee' ? (
            <button
              onClick={handleAddProgress}
              className="flex-1 flex items-center justify-center gap-1 text-[10px] bg-brand-secondary text-white py-1.5 rounded-lg hover:bg-brand-primary transition-colors font-bold uppercase tracking-wider shadow-sm"
            >
              <ArrowUpCircle size={12} /> Sumar Progreso
            </button>
          ) : (
            <div className="flex gap-2 w-full">
              <button onClick={() => updateProgress(goal.id, goal.progress - 10)} className="flex-1 text-[10px] bg-slate-100 px-2 py-1.5 rounded hover:bg-slate-200 font-bold">-10%</button>
              <button onClick={() => updateProgress(goal.id, goal.progress + 10)} className="flex-1 text-[10px] bg-slate-100 px-2 py-1.5 rounded hover:bg-slate-200 font-bold">+10%</button>
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 pt-3 border-t border-slate-50 flex justify-between items-center">
        <span className="text-[10px] text-slate-400">Límite: {goal.deadline || 'N/A'}</span>
        <ChevronRight size={14} className="text-slate-300" />
      </div>
    </div>
  );
};

export default GoalsDashboard;
