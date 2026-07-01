import React, { useState, useRef, useEffect } from 'react';
import { Lightbulb, Send, CheckCircle, XCircle, MessageSquare, Filter, User, Building2, Edit3, Plus, X } from 'lucide-react';
import Draggable from 'react-draggable';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';

const POSTIT_COLORS = [
  'bg-yellow-200', 'bg-blue-200', 'bg-green-200', 'bg-pink-200', 'bg-orange-200', 'bg-purple-200'
];

const IdeaItem = ({ idea, index, userRole, startEditing, updateIdeaStatus, updateIdeaPosition, editingId, editForm, setEditForm, saveEdit }) => {
  const nodeRef = useRef(null);

  return (
    <Draggable
      nodeRef={nodeRef}
      position={idea.position || {x: 0, y: 0}}
      onStop={(e, data) => updateIdeaPosition(idea.id, { x: data.x, y: data.y })}
      bounds="parent"
      cancel=".no-drag"
    >
      <div
        ref={nodeRef}
        className={`absolute p-6 rounded-sm shadow-xl transition-shadow duration-300 cursor-move ${idea.color || POSTIT_COLORS[0]} ${index % 2 === 0 ? 'rotate-1' : '-rotate-1'} hover:shadow-2xl active:scale-95 flex flex-col`}
        style={{
          width: '280px',
          minHeight: '240px',
          zIndex: idea.status === 'Approved' ? 10 : 1
        }}
      >
        <div className="absolute top-3 right-3">
          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full shadow-sm ${
            idea.status === 'Approved' ? 'bg-green-500 text-white' :
            idea.status === 'Rejected' ? 'bg-red-500 text-white' :
            idea.status === 'In Review' ? 'bg-amber-500 text-white' : 'bg-slate-400 text-white'
          }`}>
            {idea.status === 'Approved' ? 'Aprobada' :
             idea.status === 'Rejected' ? 'Rechazada' :
             idea.status === 'In Review' ? 'En Revisión' : 'Pendiente'}
          </span>
        </div>

        {editingId === idea.id ? (
          <div className="flex flex-col h-full space-y-3">
            <input
              className="w-full p-1 bg-transparent border-none outline-none font-bold text-xl text-slate-800"
              value={editForm.title}
              onChange={e => setEditForm({...editForm, title: e.target.value})}
              autoFocus
            />
            <textarea
              className="w-full p-1 bg-transparent border-none outline-none text-sm leading-relaxed text-slate-700 flex-1 resize-none"
              value={editForm.description}
              onChange={e => setEditForm({...editForm, description: e.target.value})}
              style={{ minHeight: '100px' }}
            />
            <div className="flex gap-2 justify-end pt-3 border-t border-slate-300/50">
              <button
                onClick={() => startEditing(null)}
                className="no-drag text-xs text-slate-600 underline hover:text-slate-800"
              >
                Cancelar
              </button>
              <button
                onClick={saveEdit}
                className="no-drag text-xs bg-brand-primary text-white px-3 py-1.5 rounded-lg font-bold shadow-sm hover:bg-slate-800 transition-colors"
              >
                Guardar
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-3">
              <h3 className="text-xl font-bold text-slate-800 leading-tight mb-1">{idea.title}</h3>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-600 opacity-75">
                <User size={12} /> {idea.author} • {idea.area}
              </div>
            </div>
            <p className="text-slate-700 text-sm mb-4 line-clamp-4 font-medium italic flex-1">"{idea.description}"</p>

            {idea.feedback && (
              <div className="bg-white/40 p-2 rounded border-l-4 border-slate-500 mb-4">
                <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 mb-1">
                  <MessageSquare size={10} /> FEEDBACK DIRECCIÓN:
                </div>
                <p className="text-xs text-slate-600 italic">{idea.feedback}</p>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-300/50">
              <span className="text-[10px] font-bold text-slate-500">{idea.date}</span>
              <div className="flex gap-1">
                {userRole === 'employee' && (
                  <button
                    onClick={() => startEditing(idea)}
                    className="no-drag p-1.5 text-slate-600 hover:text-brand-primary transition-colors" title="Editar mi idea"
                  >
                    <Edit3 size={16} />
                  </button>
                )}
                {userRole === 'direction' && (
                  <>
                    <button
                      onClick={() => {
                        const feedback = prompt('Agregar comentario de revisión:');
                        if (feedback !== null) {
                          updateIdeaStatus(idea.id, 'In Review', feedback);
                        }
                      }}
                      className="no-drag p-1.5 text-slate-600 hover:text-amber-600 transition-colors" title="Revisar / Comentar"
                    >
                      <MessageSquare size={16} />
                    </button>
                    <button
                      onClick={() => {
                        const feedback = prompt('Ingrese retroalimentación de aprobación:');
                        if (feedback !== null) {
                          updateIdeaStatus(idea.id, 'Approved', feedback);
                        }
                      }}
                      className="no-drag p-1.5 text-slate-600 hover:text-green-600 transition-colors" title="Aprobar"
                    >
                      <CheckCircle size={16} />
                    </button>
                    <button
                      onClick={() => {
                        const feedback = prompt('Motivo del rechazo:');
                        if (feedback !== null) {
                          updateIdeaStatus(idea.id, 'Rejected', feedback);
                        }
                      }}
                      className="no-drag p-1.5 text-slate-600 hover:text-red-600 transition-colors" title="Rechazar"
                    >
                      <XCircle size={16} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </Draggable>
  );
};
const IdeaSystem = ({ userRole }) => {
  const [ideas, setIdeas] = useState([]);
  const [newIdea, setNewIdea] = useState({ title: '', description: '', area: 'General', author: '', strategy: '' });
  const [filter, setFilter] = useState('All');
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'ideas'), (snapshot) => {
      const ideasData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setIdeas(ideasData);
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newIdea.title || !newIdea.description || !newIdea.author) return;

    const ideaData = {
      ...newIdea,
      status: 'Pending',
      feedback: '',
      date: new Date().toLocaleDateString(),
      color: POSTIT_COLORS[Math.floor(Math.random() * POSTIT_COLORS.length)],
      position: {
        x: Math.random() * (window.innerWidth > 1000 ? 1000 : window.innerWidth) - 100,
        y: Math.random() * 600 - 50
      },
      createdAt: serverTimestamp()
    };

    try {
      await addDoc(collection(db, 'ideas'), ideaData);
      setNewIdea({ title: '', description: '', area: 'General', author: '', strategy: '' });
      setIsModalOpen(false);
    } catch (error) {
      console.error('Error adding idea: ', error);
    }
  };

  const updateIdeaStatus = async (id, status, feedback = '') => {
    try {
      const ideaRef = doc(db, 'ideas', id);
      await updateDoc(ideaRef, { 
        status, 
        ...(feedback && { feedback }) 
      });
    } catch (error) {
      console.error('Error updating status: ', error);
    }
  };

  const updateIdeaPosition = async (id, position) => {
    try {
      const ideaRef = doc(db, 'ideas', id);
      await updateDoc(ideaRef, { position });
    } catch (error) {
      console.error('Error updating position: ', error);
    }
  };

  const startEditing = (idea) => {
    if (!idea) {
      setEditingId(null);
      return;
    }
    setEditingId(idea.id);
    setEditForm(idea);
  };

  const saveEdit = async () => {
    try {
      const ideaRef = doc(db, 'ideas', editingId);
      await updateDoc(ideaRef, {
        title: editForm.title,
        description: editForm.description
      });
      setEditingId(null);
    } catch (error) {
      console.error('Error saving edit: ', error);
    }
  };

  const filteredIdeas = filter === 'All' ? ideas : ideas.filter(i => i.status === filter);

  return (
    <div className="p-4 md:p-6 space-y-8 bg-slate-50 min-h-screen relative">
      {/* Floating Action Button to Add Idea */}
      <button
        onClick={() => setIsModalOpen(true)}
        className="fixed bottom-8 right-8 z-40 p-4 bg-brand-primary text-white rounded-full shadow-2xl hover:scale-110 active:scale-95 transition-all group"
        title="Agregar nueva idea"
      >
        <Plus size={32} className="group-hover:rotate-90 transition-transform duration-300" />
      </button>

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-brand-secondary rounded-lg text-white">
                  <Lightbulb size={20} />
                </div>
                <h2 className="text-xl font-bold text-brand-primary">Sugerir Mejora Estratégica</h2>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                <X size={20} className="text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
                  <User size={14} /> Tu Nombre
                </label>
                <input
                  type="text"
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-secondary outline-none transition-all"
                  value={newIdea.author}
                  onChange={e => setNewIdea({...newIdea, author: e.target.value})}
                  placeholder="Ej: Juan Pérez"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
                  <Building2 size={14} /> Departamento
                </label>
                <select
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-secondary outline-none"
                  value={newIdea.area}
                  onChange={e => setNewIdea({...newIdea, area: e.target.value})}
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
                <label className="block text-sm font-medium text-slate-600">Título de la Idea</label>
                <input
                  type="text"
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-secondary outline-none transition-all"
                  value={newIdea.title}
                  onChange={e => setNewIdea({...newIdea, title: e.target.value})}
                  placeholder="Ej: Optimización de rutas"
                  required
                />
              </div>
              <div className="md:col-span-3 space-y-2">
                <label className="block text-sm font-medium text-slate-600">Descripción de la Propuesta</label>
                <textarea
                  className="w-full p-2.5 border border-slate-300 rounded-xl h-24 focus:ring-2 focus:ring-brand-secondary outline-none transition-all"
                  value={newIdea.description}
                  onChange={e => setNewIdea({...newIdea, description: e.target.value})}
                  placeholder="Explica detalladamente cómo esta idea ayuda a la empresa..."
                  required
                />
              </div>
              <div className="md:col-span-3 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-3 text-slate-500 font-bold hover:text-slate-700 transition-colors"
                >
                  Cancelar
                </button>
                <button type="submit" className="flex items-center gap-2 bg-brand-primary text-white px-8 py-3 rounded-xl hover:bg-slate-800 transition-all font-bold shadow-lg hover:scale-105 active:scale-95">
                  <Send size={18} /> Pegar Idea en el Tablero
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Idea Board */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Filter className="text-brand-secondary" />
            <h2 className="text-2xl font-bold text-brand-primary">Tablero de Co-Creación</h2>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {['All', 'Pending', 'In Review', 'Approved', 'Rejected'].map(s => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all whitespace-nowrap ${filter === s ? 'bg-brand-secondary text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}
              >
                {s === 'All' ? 'Todas' : s === 'Pending' ? 'Pendientes' : s === 'In Review' ? 'En Revisión' : s === 'Approved' ? 'Aprobadas' : 'Rechazadas'}
              </button>
            ))}
          </div>
        </div>

        <div className="relative min-h-[70vh] w-full">
          {filteredIdeas.map((idea, index) => (
            <IdeaItem
              key={idea.id}
              idea={idea}
              index={index}
              userRole={userRole}
              startEditing={startEditing}
              updateIdeaStatus={updateIdeaStatus}
              updateIdeaPosition={updateIdeaPosition}
              editingId={editingId}
              editForm={editForm}
              setEditForm={setEditForm}
              saveEdit={saveEdit}
            />
          ))}
          {filteredIdeas.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center text-slate-400 italic">
              El tablero está vacío. ¡Sé el primero en proponer una idea brillante!
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default IdeaSystem;
