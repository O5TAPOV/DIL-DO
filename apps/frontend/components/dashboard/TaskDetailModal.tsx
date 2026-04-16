'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, AlignLeft, CheckCircle2, Trash2, Link as LinkIcon, Edit3, Save } from 'lucide-react';
import type { Task } from '@/app/dashboard/page';

interface TaskDetailModalProps {
  task: Task;
  onClose: () => void;

  onUpdate: (taskId: string, data: any) => void;
  onDelete: (taskId: string) => void;
  onToggleComplete: (taskId: string, status: boolean) => void;
}

export const TaskDetailModal = ({ task, onClose, onUpdate, onDelete, onToggleComplete }: TaskDetailModalProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(task.title);
  const [editedDesc, setEditedDesc] = useState(task.description || '');
  const [editedDate, setEditedDate] = useState(task.dueDate || '');

  const handleSave = () => {
    onUpdate(task.id, {
      title: editedTitle,
      description: editedDesc,
      dueDate: editedDate
    });
    setIsEditing(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
      />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-lg bg-[#111] border border-white/10 rounded-[40px] overflow-hidden shadow-2xl"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-600 to-blue-600" />
        
        <div className="p-8">
          <div className="flex justify-between items-start mb-8">
             <div className="flex-1">
                {isEditing ? (
                  <input
                    value={editedTitle}
                    onChange={(e) => setEditedTitle(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xl font-bold text-white focus:outline-none focus:border-purple-500"
                  />
                ) : (
                  <h2 className="text-2xl font-bold text-white leading-tight">{task.title}</h2>
                )}
                <div className="flex items-center gap-2 mt-2 text-gray-500">
                  <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 bg-purple-500/10 border border-purple-500/10 rounded-lg text-purple-400">
                    Custom Task
                  </span>
                </div>
             </div>
             <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full transition-colors">
               <X className="w-6 h-6 text-gray-500" />
             </button>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-500">
                <AlignLeft className="w-3 h-3" /> Опис
              </label>
              {isEditing ? (
                <textarea
                  value={editedDesc}
                  onChange={(e) => setEditedDesc(e.target.value)}
                  rows={4}
                  placeholder="Додайте опис завдання..."
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-sm text-gray-300 focus:outline-none focus:border-purple-500 resize-none"
                />
              ) : (
                <div className="bg-white/5 border border-white/5 rounded-2xl p-4 text-sm text-gray-400 min-h-[100px] whitespace-pre-wrap">
                  {task.description || 'Опис відсутній'}
                </div>
              )}
            </div>

            <div className="flex gap-4">
              <div className="flex-1 space-y-2">
                <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-500">
                  <Calendar className="w-3 h-3" /> Дедлайн
                </label>
                {isEditing ? (
                  <input
                    type="date"
                    value={editedDate}
                    onChange={(e) => setEditedDate(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
                  />
                ) : (
                  <div className="flex items-center gap-2 text-gray-300 font-bold px-1">
                    {task.dueDate || 'Без дедлайну'}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-8 md:mt-10 flex flex-col sm:flex-row gap-3">
            <button
               onClick={() => onToggleComplete(task.id, true)}
               className="flex-1 flex items-center justify-center gap-2 h-14 bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 rounded-2xl text-green-500 font-bold transition-all active:scale-95"
            >
              <CheckCircle2 className="w-5 h-5 md:w-6 md:h-6" /> 
              <span>Виконано</span>
            </button>
            
            <button
               onClick={() => isEditing ? handleSave() : setIsEditing(true)}
               className="flex-1 flex items-center justify-center gap-2 h-14 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl text-white font-bold transition-all active:scale-95"
            >
              {isEditing ? <Save className="w-5 h-5 md:w-6 md:h-6" /> : <Edit3 className="w-5 h-5 md:w-6 md:h-6" />}
              <span>{isEditing ? 'Зберегти' : 'Редагувати'}</span>
            </button>

            <button
               onClick={() => {
                 if(confirm('Видалити це завдання?')) onDelete(task.id);
               }}
               className="h-14 sm:w-14 flex items-center justify-center bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-2xl text-red-500 transition-all active:scale-95"
            >
              <Trash2 className="w-5 h-5 md:w-6 md:h-6" />
              <span className="sm:hidden font-bold ml-2">Видалити</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
