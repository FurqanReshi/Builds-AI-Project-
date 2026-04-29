import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Tag, 
  Clock, 
  AlertCircle, 
  Layout, 
  Search,
  Settings2,
  X,
  Edit2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  DndContext, 
  DragOverlay, 
  closestCorners, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
  defaultDropAnimationSideEffects,
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  sortableKeyboardCoordinates, 
  verticalListSortingStrategy 
} from '@dnd-kit/sortable';
import { format } from 'date-fns';

import { Task, Status, Priority, COLUMNS } from './types';
import { cn, generateId } from './lib/utils';

// --- Components ---

interface TaskCardProps {
  task: Task;
  onEdit?: (task: Task) => void;
  onDelete?: (id: string) => void;
  isDragging?: boolean;
}

const TaskCard = React.forwardRef<HTMLDivElement, TaskCardProps>(({ task, onEdit, onDelete, isDragging, ...props }, ref) => {
  const priorityColors = {
    low: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    medium: 'bg-amber-50 text-amber-700 border-amber-100',
    high: 'bg-rose-50 text-rose-700 border-rose-100',
  };

  return (
    <div
      ref={ref}
      {...props}
      className={cn(
        "glass-card p-4 transition-all cursor-grab active:cursor-grabbing hover:border-brand-primary group",
        isDragging && "opacity-50 ring-2 ring-brand-primary"
      )}
    >
      <div className="flex justify-between items-start mb-2">
        <span className={cn(
          "text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border",
          priorityColors[task.priority]
        )}>
          {task.priority}
        </span>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button 
            onClick={(e) => { e.stopPropagation(); onEdit?.(task); }}
            className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-brand-primary"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); onDelete?.(task.id); }}
            className="p-1 hover:bg-rose-50 rounded text-gray-400 hover:text-rose-600"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <h4 className="text-sm font-medium mb-1 line-clamp-2">{task.title}</h4>
      <p className="text-xs text-brand-secondary line-clamp-3 mb-3">{task.description}</p>
      
      <div className="flex flex-wrap gap-1 mb-3">
        {task.tags.map(tag => (
          <span key={tag} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
            #{tag}
          </span>
        ))}
      </div>

      <div className="flex items-center text-[10px] text-gray-400 gap-1 mt-auto font-mono">
        <Clock className="w-3 h-3" />
        {format(task.updatedAt, 'MMM d, h:mm a')}
      </div>
    </div>
  );
});

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const SortableTaskCard = ({ task, onEdit, onDelete }: TaskCardProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, data: { type: 'Task', task } });

  const style = {
    transition,
    transform: CSS.Translate.toString(transform),
  };

  return (
    <TaskCard
      ref={setNodeRef}
      style={style}
      task={task}
      onEdit={onEdit}
      onDelete={onDelete}
      isDragging={isDragging}
      {...attributes}
      {...listeners}
    />
  );
};

// --- Modal Component ---

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (task: Partial<Task>) => void;
  initialTask?: Task | null;
}

const TaskModal = ({ isOpen, onClose, onSave, initialTask }: TaskModalProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [tagsInput, setTagsInput] = useState('');

  useEffect(() => {
    if (initialTask) {
      setTitle(initialTask.title);
      setDescription(initialTask.description);
      setPriority(initialTask.priority);
      setTagsInput(initialTask.tags.join(', '));
    } else {
      setTitle('');
      setDescription('');
      setPriority('medium');
      setTagsInput('');
    }
  }, [initialTask, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const tags = tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag !== '');
    onSave({
      title,
      description,
      priority,
      tags,
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-semibold">
              {initialTask ? 'Edit Task' : 'Create Task'}
            </h3>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg text-gray-400">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                Title
              </label>
              <input 
                autoFocus
                type="text" 
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Task title..."
                className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-brand-primary outline-none transition-all"
              />
            </div>
            
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                Description
              </label>
              <textarea 
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="What needs to be done?"
                rows={3}
                className="w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-brand-primary outline-none transition-all resize-none"
              />
            </div>

            <div className="flex gap-4">
              <div className="flex-1">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                  Priority
                </label>
                <div className="flex gap-2">
                  {(['low', 'medium', 'high'] as Priority[]).map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={cn(
                        "flex-1 py-1.5 rounded-lg text-xs font-medium border capitalize transition-all",
                        priority === p 
                          ? "bg-brand-primary text-white border-brand-primary" 
                          : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                      )}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                Tags
              </label>
              <div className="relative">
                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <input 
                  type="text" 
                  value={tagsInput}
                  onChange={e => setTagsInput(e.target.value)}
                  placeholder="UI, logic, auth (comma separated)"
                  className="w-full pl-9 pr-4 py-2 border rounded-xl focus:ring-2 focus:ring-brand-primary outline-none transition-all"
                />
              </div>
            </div>

            <div className="pt-4 flex gap-3">
              <button 
                type="button" 
                onClick={onClose}
                className="flex-1 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-xl"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-brand-primary hover:bg-black rounded-xl transition-colors"
              >
                {initialTask ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Sensors for DND
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Persistence
  useEffect(() => {
    const savedTasks = localStorage.getItem('zen_tasks');
    if (savedTasks) {
      try {
        setTasks(JSON.parse(savedTasks));
      } catch (e) {
        console.error('Failed to parse saved tasks', e);
      }
    } else {
      // Sample tasks for first-time users
      const welcomeTasks: Task[] = [
        {
          id: 'welcome-1',
          title: 'Welcome to ZenTracker!',
          description: 'This is a local-first issue tracker. Try dragging this task to "In Progress".',
          priority: 'high',
          tags: ['tutorial', 'zen'],
          status: 'todo',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
        {
          id: 'welcome-2',
          title: 'Organize your work',
          description: 'Create new tasks using the button above. You can add priorities and tags.',
          priority: 'medium',
          tags: ['productivity'],
          status: 'todo',
          createdAt: Date.now() - 1000,
          updatedAt: Date.now() - 1000,
        },
        {
          id: 'welcome-3',
          title: 'Local Persistence',
          description: 'All your data is saved in your browser\'s local storage. No servers involved.',
          priority: 'low',
          tags: ['privacy'],
          status: 'done',
          createdAt: Date.now() - 2000,
          updatedAt: Date.now() - 2000,
        }
      ];
      setTasks(welcomeTasks);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('zen_tasks', JSON.stringify(tasks));
  }, [tasks]);

  // Handlers
  const handleCreateTask = () => {
    setEditingTask(null);
    setIsModalOpen(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const handleDeleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  const handleSaveTask = (taskData: Partial<Task>) => {
    if (editingTask) {
      setTasks(prev => prev.map(t => 
        t.id === editingTask.id 
          ? { ...t, ...taskData, updatedAt: Date.now() } as Task
          : t
      ));
    } else {
      const newTask: Task = {
        id: generateId(),
        status: 'todo',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        title: taskData.title || '',
        description: taskData.description || '',
        priority: taskData.priority || 'medium',
        tags: taskData.tags || [],
      };
      setTasks(prev => [...prev, newTask]);
    }
  };

  // DND Handlers
  const onDragStart = (event: DragStartEvent) => {
    if (event.active.data.current?.type === 'Task') {
      setActiveTask(event.active.data.current.task);
    }
  };

  const onDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const isActiveATask = active.data.current?.type === 'Task';
    const isOverATask = over.data.current?.type === 'Task';

    if (!isActiveATask) return;

    // Im dropping a task over another task
    if (isActiveATask && isOverATask) {
      setTasks(prev => {
        const activeIndex = prev.findIndex(t => t.id === activeId);
        const overIndex = prev.findIndex(t => t.id === overId);

        if (prev[activeIndex].status !== prev[overIndex].status) {
          const updatedTasks = [...prev];
          updatedTasks[activeIndex].status = prev[overIndex].status;
          updatedTasks[activeIndex].updatedAt = Date.now();
          return arrayMove(updatedTasks, activeIndex, overIndex);
        }

        return arrayMove(prev, activeIndex, overIndex);
      });
    }

    // Im dropping a task over a column
    const isOverAColumn = over.data.current?.type === 'Column';
    if (isActiveATask && isOverAColumn) {
      setTasks(prev => {
        const activeIndex = prev.findIndex(t => t.id === activeId);
        const updatedTasks = [...prev];
        updatedTasks[activeIndex].status = overId as Status;
        updatedTasks[activeIndex].updatedAt = Date.now();
        return arrayMove(updatedTasks, activeIndex, activeIndex);
      });
    }
  };

  const onDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
  };

  // Filter tasks
  const filteredTasks = tasks.filter(task => 
    task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    task.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    task.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-brand-border px-6 py-4">
        <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center text-white">
              <Layout className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">ZenTracker</h1>
              <p className="text-xs text-brand-secondary">Personal Issue Workspace</p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-1 md:max-w-md">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Search issues, tags..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-brand-border rounded-xl focus:bg-white focus:ring-2 focus:ring-brand-primary/10 outline-none transition-all text-sm"
              />
            </div>
            <button 
              onClick={handleCreateTask}
              className="flex items-center gap-2 px-4 py-2 bg-brand-primary text-white rounded-xl text-sm font-medium hover:bg-black transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>New Task</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Board */}
      <main className="p-6 max-w-[1600px] mx-auto overflow-x-auto">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnd={onDragEnd}
        >
          <div className="flex gap-6 min-w-max md:min-w-0 md:grid md:grid-cols-3 h-[calc(100vh-160px)]">
            {COLUMNS.map(column => {
              const columnTasks = filteredTasks.filter(t => t.status === column.id);
              
              return (
                <div key={column.id} className="w-[320px] md:w-full flex flex-col">
                  <div className="flex items-center justify-between mb-4 px-2">
                    <div className="flex items-center gap-2">
                      <h2 className="font-semibold text-sm uppercase tracking-widest text-brand-secondary">
                        {column.title}
                      </h2>
                      <span className="px-2 py-0.5 bg-gray-200 text-gray-600 text-[10px] rounded-full font-bold">
                        {columnTasks.length}
                      </span>
                    </div>
                  </div>

                  <SortableContext 
                    id={column.id}
                    items={columnTasks.map(t => t.id)} 
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="flex-1 bg-gray-100/50 rounded-2xl p-3 overflow-y-auto border border-dashed border-gray-200">
                      <div className="space-y-3">
                        {columnTasks.map(task => (
                          <SortableTaskCard 
                            key={task.id} 
                            task={task} 
                            onEdit={handleEditTask}
                            onDelete={handleDeleteTask}
                          />
                        ))}
                        {columnTasks.length === 0 && (
                          <div className="h-full flex flex-col items-center justify-center opacity-40 py-20 grayscale">
                            <AlertCircle className="w-8 h-8 mb-2" />
                            <p className="text-xs font-medium">No tasks yet</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </SortableContext>
                </div>
              );
            })}
          </div>

          <DragOverlay dropAnimation={{
            sideEffects: defaultDropAnimationSideEffects({
              styles: {
                active: {
                  opacity: '0.4',
                },
              },
            }),
          }}>
            {activeTask ? (
              <div className="w-[320px] md:w-full">
                <TaskCard task={activeTask} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 p-4 pointer-events-none">
        <div className="max-w-[1600px] mx-auto flex justify-between items-end">
          <div className="bg-white/90 backdrop-blur border border-brand-border p-2 rounded-xl pointer-events-auto shadow-lg flex items-center gap-4 px-4 text-[10px] text-brand-secondary font-mono">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Local Storage Sync
            </span>
            <span>Tasks: {tasks.length}</span>
          </div>
        </div>
      </footer>

      {/* Task Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <TaskModal 
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onSave={handleSaveTask}
            initialTask={editingTask}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
