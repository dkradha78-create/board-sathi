import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  MessageSquare, 
  PlusCircle, 
  User, 
  Home, 
  LayoutGrid, 
  Zap, 
  Trophy,
  ChevronRight,
  Send,
  Loader2,
  AlertCircle,
  Menu,
  X,
  Calendar,
  Target,
  FileText,
  Upload,
  LogOut,
  Clock,
  TrendingUp,
  Trash2,
  GraduationCap,
  RotateCcw
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { User as UserType, Subject, Question, ChatMessage, Chapter, Resource, Target as TargetType, WeeklyProgress } from './types';

// --- Sidebar Component ---

const Sidebar = ({ isOpen, onClose, setActiveTab, user, onLogout }: { 
  isOpen: boolean, 
  onClose: () => void, 
  setActiveTab: (tab: string) => void,
  user: UserType | null,
  onLogout: () => void
}) => {
  const menuItems = [
    { id: 'dashboard', icon: Home, label: 'Dashboard' },
    { id: 'subjects', icon: BookOpen, label: 'Subjects' },
    { id: 'targets', icon: Target, label: 'Targets' },
    { id: 'mcq-quiz', icon: Trophy, label: 'MCQ Quiz System' },
    { id: 'questions', icon: LayoutGrid, label: 'Question Bank' },
    { id: 'ai', icon: MessageSquare, label: 'AI Tutor' },
    { id: 'profile', icon: User, label: 'Profile' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60]"
          />
          <motion.div 
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            className="fixed top-0 left-0 bottom-0 w-72 bg-white z-[70] shadow-2xl p-6 flex flex-col"
          >
            <div className="flex justify-between items-center mb-10">
              <div className="flex items-center space-x-2">
                <div className="bg-indigo-600 p-2 rounded-xl text-white">
                  <GraduationCap size={24} />
                </div>
                <h2 className="text-2xl font-black text-indigo-600 tracking-tighter">BoardSaathi</h2>
              </div>
              <button onClick={onClose} className="p-2 bg-gray-50 rounded-xl text-gray-400"><X size={20} /></button>
            </div>

            <div className="flex-1 space-y-2">
              {menuItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => { setActiveTab(item.id); onClose(); }}
                  className="w-full flex items-center space-x-4 p-4 rounded-2xl hover:bg-indigo-50 text-gray-600 hover:text-indigo-600 transition-all group"
                >
                  <item.icon size={22} className="group-hover:scale-110 transition-transform" />
                  <span className="font-bold">{item.label}</span>
                </button>
              ))}
            </div>

            <div className="pt-6 border-t border-gray-100">
              <div className="flex items-center space-x-3 mb-6 p-2">
                <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 font-bold">
                  {user?.name[0]}
                </div>
                <div>
                  <p className="font-bold text-gray-900 text-sm">{user?.name}</p>
                  <p className="text-[10px] text-gray-400 font-bold uppercase">XP: {user?.xp}</p>
                </div>
              </div>
              <button 
                onClick={onLogout}
                className="w-full flex items-center space-x-4 p-4 rounded-2xl text-red-500 hover:bg-red-50 transition-colors font-bold"
              >
                <LogOut size={22} />
                <span>Logout</span>
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// --- Components ---

const Navbar = ({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (tab: string) => void }) => {
  const tabs = [
    { id: 'dashboard', icon: Home, label: 'Home' },
    { id: 'subjects', icon: BookOpen, label: 'Subjects' },
    { id: 'ai', icon: MessageSquare, label: 'AI Help' },
    { id: 'questions', icon: LayoutGrid, label: 'Bank' },
    { id: 'profile', icon: User, label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-2 flex justify-around items-center z-50 shadow-lg">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`flex flex-col items-center p-2 transition-colors ${
            activeTab === tab.id ? 'text-indigo-600' : 'text-gray-400'
          }`}
        >
          <tab.icon size={24} strokeWidth={activeTab === tab.id ? 2.5 : 2} />
          <span className="text-[10px] mt-1 font-medium">{tab.label}</span>
          {activeTab === tab.id && (
            <motion.div 
              layoutId="nav-indicator"
              className="w-1 h-1 bg-indigo-600 rounded-full mt-0.5"
            />
          )}
        </button>
      ))}
    </nav>
  );
};

const Dashboard = ({ setActiveTab, user, onOpenSidebar, onOpenCalendar }: { setActiveTab: (tab: string) => void, user: UserType | null, onOpenSidebar: () => void, onOpenCalendar: () => void }) => {
  const [recentQuestions, setRecentQuestions] = useState<Question[]>([]);
  const [todayTargets, setTodayTargets] = useState<TargetType[]>([]);
  const [weeklyProgress, setWeeklyProgress] = useState<WeeklyProgress | null>(null);
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    fetch('/api/questions')
      .then(res => res.ok ? res.json() : [])
      .then(data => setRecentQuestions(Array.isArray(data) ? data.slice(0, 3) : []))
      .catch(() => setRecentQuestions([]));

    fetch('/api/targets')
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        if (Array.isArray(data)) {
          const today = new Date().toISOString().split('T')[0];
          setTodayTargets(data.filter((t: any) => t.target_date === today));
        } else {
          setTodayTargets([]);
        }
      })
      .catch(() => setTodayTargets([]));

    fetch('/api/weekly-progress')
      .then(res => res.ok ? res.json() : null)
      .then(data => setWeeklyProgress(data))
      .catch(() => setWeeklyProgress(null));

    const timer = setInterval(() => {
      const now = new Date();
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);
      const diff = endOfDay.getTime() - now.getTime();
      const h = Math.floor(diff / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      setTimeLeft(`${h}h ${m}m remaining`);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const incompleteTargets = todayTargets.filter(t => !t.is_completed);
  const completedPercentage = todayTargets.length > 0 
    ? Math.round((todayTargets.filter(t => t.is_completed).length / todayTargets.length) * 100) 
    : 0;

  return (
    <div className="p-6 pb-24 space-y-8">
      <header className="flex justify-between items-center">
        <button onClick={onOpenSidebar} className="p-2 bg-white rounded-xl shadow-sm border border-gray-100 text-gray-600">
          <Menu size={24} />
        </button>
        <div className="flex items-center space-x-2">
          <div className="bg-indigo-600 p-1.5 rounded-lg text-white">
            <GraduationCap size={18} />
          </div>
          <div className="text-left">
            <h1 className="text-lg font-bold text-gray-900 leading-none">BoardSaathi</h1>
            <p className="text-[8px] text-gray-400 font-bold uppercase tracking-widest">Academic Year 2026-27</p>
          </div>
        </div>
        <button onClick={onOpenCalendar} className="p-2 bg-white rounded-xl shadow-sm border border-gray-100 text-indigo-600">
          <Calendar size={24} />
        </button>
      </header>

      {/* Motivation Widget */}
      <section className="bg-gradient-to-br from-yellow-400 via-yellow-500 to-amber-600 p-6 rounded-[2.5rem] text-white shadow-xl shadow-yellow-100 relative overflow-hidden">
        <div className="absolute -right-4 -top-4 opacity-20 transform rotate-12">
          <Trophy size={120} />
        </div>
        <div className="relative z-10 flex items-center space-x-4">
          <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-md">
            <Trophy className="text-white" size={32} />
          </div>
          <div>
            <h3 className="text-xl font-black tracking-tight">Winner Spirit! 🏆</h3>
            <p className="text-xs font-bold opacity-90 uppercase tracking-wider">{user?.name} is on fire!</p>
          </div>
        </div>
        <div className="mt-4 bg-white/10 rounded-2xl p-3 backdrop-blur-sm border border-white/10">
          <div className="flex justify-between items-center mb-1">
            <span className="text-[10px] font-black uppercase tracking-widest">Daily Progress</span>
            <span className="text-[10px] font-black">{completedPercentage}%</span>
          </div>
          <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${completedPercentage}%` }}
              className="h-full bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex justify-between items-end">
          <div>
            <h2 className="text-2xl font-black text-gray-900">Hi, {user?.name?.split(' ')[0] || 'Student'}! 👋</h2>
            <p className="text-gray-500 text-sm">You have {incompleteTargets.length} targets left for today.</p>
          </div>
          <div className="bg-indigo-600 text-white px-4 py-2 rounded-2xl shadow-lg shadow-indigo-100 text-center">
            <p className="text-xl font-black leading-none">{user?.xp || 0}</p>
            <p className="text-[8px] font-bold uppercase tracking-tighter">XP Points</p>
          </div>
        </div>

        {incompleteTargets.length > 0 && (
          <div className="bg-red-50 border border-red-100 p-4 rounded-3xl flex items-center space-x-3">
            <div className="bg-red-500 text-white p-2 rounded-xl">
              <AlertCircle size={20} />
            </div>
            <div>
              <p className="text-red-600 font-bold text-sm">Punishment Mark! ⚠️</p>
              <p className="text-red-400 text-xs">Complete your targets to regain XP and remove this mark.</p>
            </div>
          </div>
        )}
      </section>

      {/* 100% Target Widget */}
      <section className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm flex items-center justify-between">
        <div className="space-y-1">
          <h3 className="font-black text-lg text-gray-900">Daily Goal</h3>
          <p className="text-xs text-gray-400 font-bold uppercase">Target 100% Completion</p>
        </div>
        <div className="relative w-16 h-16 flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90">
            <circle cx="32" cy="32" r="28" fill="transparent" stroke="#f3f4f6" strokeWidth="6" />
            <motion.circle 
              cx="32" cy="32" r="28" fill="transparent" stroke="#4f46e5" strokeWidth="6"
              strokeDasharray={175.9}
              initial={{ strokeDashoffset: 175.9 }}
              animate={{ strokeDashoffset: 175.9 - (175.9 * completedPercentage) / 100 }}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute text-[10px] font-black text-indigo-600">{completedPercentage}%</span>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4">
        <motion.button 
          whileTap={{ scale: 0.95 }}
          onClick={() => setActiveTab('subjects')}
          className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm flex flex-col items-center text-center space-y-3"
        >
          <div className="bg-blue-50 p-4 rounded-2xl">
            <BookOpen className="text-blue-600" size={28} />
          </div>
          <span className="font-bold text-gray-800">Subjects</span>
        </motion.button>

        <motion.button 
          whileTap={{ scale: 0.95 }}
          onClick={() => setActiveTab('ai')}
          className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm flex flex-col items-center text-center space-y-3"
        >
          <div className="bg-purple-50 p-4 rounded-2xl">
            <Zap className="text-purple-600" size={28} />
          </div>
          <span className="font-bold text-gray-800">AI Tutor</span>
        </motion.button>
      </div>

      <section className="bg-indigo-600 rounded-[2.5rem] p-8 text-white relative overflow-hidden shadow-2xl shadow-indigo-200">
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-2xl font-black">Today's Target 🎯</h2>
            <div className="bg-indigo-500/50 px-3 py-1 rounded-full text-[10px] font-bold flex items-center space-x-1">
              <Clock size={12} />
              <span>{timeLeft}</span>
            </div>
          </div>
          <div className="space-y-3 mb-6">
            {todayTargets.length > 0 ? todayTargets.map(t => (
              <div key={t.id} className="flex items-center space-x-3">
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${t.is_completed ? 'bg-white border-white' : 'border-indigo-300'}`}>
                  {t.is_completed && <ChevronRight size={14} className="text-indigo-600" />}
                </div>
                <span className={`text-sm font-medium ${t.is_completed ? 'line-through opacity-60' : ''}`}>{t.description}</span>
              </div>
            )) : (
              <p className="text-indigo-100 text-sm italic">No targets set for today. Plan your day!</p>
            )}
          </div>
          <button 
            onClick={() => setActiveTab('targets')}
            className="bg-white text-indigo-600 px-8 py-3 rounded-2xl font-black text-sm shadow-xl"
          >
            Manage Targets
          </button>
        </div>
        <div className="absolute -right-8 -bottom-8 opacity-10">
          <Target size={200} />
        </div>
      </section>

      <section className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-black text-lg text-gray-900">Weekly Progress</h3>
          <div className="text-indigo-600 text-xs font-bold bg-indigo-50 px-3 py-1 rounded-full">
            {weeklyProgress?.questions_uploaded || 0}/10 Questions
          </div>
        </div>
        <div className="w-full h-3 bg-gray-50 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(((weeklyProgress?.questions_uploaded || 0) / 10) * 100, 100)}%` }}
            className="h-full bg-indigo-600 rounded-full"
          />
        </div>
        <p className="text-[10px] text-gray-400 mt-3 font-bold uppercase text-center">Upload 10 questions this week to unlock the test!</p>
      </section>

      <AIAnalysis />
    </div>
  );
};

// --- TargetSection Component ---

const TargetSection = ({ user, onUpdate }: { user: UserType, onUpdate: () => void }) => {
  const [targets, setTargets] = useState<TargetType[]>([]);
  const [newTarget, setNewTarget] = useState({ description: '', target_date: new Date().toISOString().split('T')[0], type: 'daily' as const });
  const [showAdd, setShowAdd] = useState(false);

  const fetchTargets = () => {
    fetch('/api/targets').then(res => res.json()).then(setTargets);
  };

  useEffect(() => {
    fetchTargets();
  }, []);

  const handleAdd = async () => {
    if (!newTarget.description) return;
    await fetch('/api/targets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTarget)
    });
    setNewTarget({ ...newTarget, description: '' });
    setShowAdd(false);
    fetchTargets();
  };

  const toggleTarget = async (id: number, current: boolean) => {
    await fetch(`/api/targets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_completed: !current ? 1 : 0 })
    });
    fetchTargets();
    onUpdate();
  };

  const handleDeleteTarget = async (id: number) => {
    await fetch(`/api/targets/${id}`, { method: 'DELETE' });
    fetchTargets();
    onUpdate();
  };

  return (
    <div className="p-6 pb-24 space-y-6">
      <header className="flex justify-between items-center">
        <h1 className="text-2xl font-black text-gray-900">Targets 🎯</h1>
        <button onClick={() => setShowAdd(true)} className="bg-indigo-600 text-white p-2 rounded-xl shadow-lg shadow-indigo-100">
          <PlusCircle size={24} />
        </button>
      </header>

      <AnimatePresence>
        {showAdd && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-xl space-y-4"
          >
            <h3 className="font-bold text-lg">Set New Target</h3>
            <input 
              placeholder="What's your goal?"
              className="w-full bg-gray-50 p-4 rounded-2xl outline-none border border-transparent focus:border-indigo-100"
              value={newTarget.description}
              onChange={e => setNewTarget({...newTarget, description: e.target.value})}
            />
            <div className="grid grid-cols-2 gap-4">
              <input 
                type="date"
                className="bg-gray-50 p-4 rounded-2xl outline-none text-sm"
                value={newTarget.target_date}
                onChange={e => setNewTarget({...newTarget, target_date: e.target.value})}
              />
              <select 
                className="bg-gray-50 p-4 rounded-2xl outline-none text-sm"
                value={newTarget.type}
                onChange={e => setNewTarget({...newTarget, type: e.target.value as any})}
              >
                <option value="daily">Daily</option>
                <option value="calendar">Calendar</option>
              </select>
            </div>
            <div className="flex space-x-3">
              <button onClick={() => setShowAdd(false)} className="flex-1 bg-gray-100 py-4 rounded-2xl font-bold">Cancel</button>
              <button onClick={handleAdd} className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold">Set Target</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-4">
        {targets.map(target => (
          <div key={target.id} className="bg-white p-5 rounded-3xl border border-gray-100 flex items-center justify-between group">
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => toggleTarget(target.id, target.is_completed)}
                className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${target.is_completed ? 'bg-green-500 border-green-500' : 'border-gray-200'}`}
              >
                {target.is_completed && <ChevronRight size={16} className="text-white" />}
              </button>
              <div>
                <p className={`font-bold text-gray-800 ${target.is_completed ? 'line-through text-gray-400' : ''}`}>{target.description}</p>
                <p className="text-[10px] text-gray-400 font-bold uppercase">{new Date(target.target_date).toLocaleDateString()}</p>
              </div>
            </div>
            <button 
              onClick={() => handleDeleteTarget(target.id)}
              className="p-2 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const SubjectsList = ({ onSelect }: { onSelect: (s: Subject) => void }) => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newSubject, setNewSubject] = useState({ name: '', code: '' });

  const fetchSubjects = () => {
    fetch('/api/subjects').then(res => res.json()).then(setSubjects);
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  const handleAddSubject = async () => {
    if (!newSubject.name) return;
    await fetch('/api/subjects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newSubject)
    });
    setNewSubject({ name: '', code: '' });
    setShowAdd(false);
    fetchSubjects();
  };

  return (
    <div className="p-6 pb-24 space-y-6">
      <header className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Core Subjects 💯</h1>
        <button 
          onClick={() => setShowAdd(true)}
          className="bg-indigo-600 text-white p-2 rounded-xl shadow-lg shadow-indigo-100"
        >
          <PlusCircle size={24} />
        </button>
      </header>

      <AnimatePresence>
        {showAdd && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-xl space-y-4"
          >
            <h3 className="font-bold text-lg">Add New Subject</h3>
            <input 
              placeholder="Subject Name (e.g. Physics)"
              className="w-full bg-gray-50 p-4 rounded-2xl outline-none"
              value={newSubject.name}
              onChange={e => setNewSubject({...newSubject, name: e.target.value})}
            />
            <input 
              placeholder="Subject Code (e.g. PHY-101)"
              className="w-full bg-gray-50 p-4 rounded-2xl outline-none"
              value={newSubject.code}
              onChange={e => setNewSubject({...newSubject, code: e.target.value})}
            />
            <div className="flex space-x-3">
              <button onClick={() => setShowAdd(false)} className="flex-1 bg-gray-100 py-4 rounded-2xl font-bold">Cancel</button>
              <button onClick={handleAddSubject} className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold">Add</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 gap-4">
        {subjects.map((subject) => (
          <motion.button
            key={subject.id}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect(subject)}
            className="w-full bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between group hover:border-indigo-100 transition-all"
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 font-bold">
                {subject.name[0]}
              </div>
              <div className="text-left">
                <p className="font-bold text-gray-800">{subject.name}</p>
                <p className="text-xs text-gray-400">Code: {subject.code}</p>
              </div>
            </div>
            <ChevronRight className="text-gray-300 group-hover:text-indigo-600 transition-colors" />
          </motion.button>
        ))}
      </div>
    </div>
  );
};

const SubjectDetail = ({ subject, onBack, onSelectChapter }: { subject: Subject, onBack: () => void, onSelectChapter: (c: Chapter) => void }) => {
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [showAddSyllabus, setShowAddSyllabus] = useState(false);
  const [newChapter, setNewChapter] = useState({ name: '', weightage: 0 });

  const fetchChapters = () => {
    fetch(`/api/subjects/${subject.id}/chapters`)
      .then(res => res.ok ? res.json() : [])
      .then(data => setChapters(Array.isArray(data) ? data : []))
      .catch(() => setChapters([]));
  };

  useEffect(() => {
    fetchChapters();
  }, [subject.id]);

  const handleAddChapter = async () => {
    if (!newChapter.name) return;
    await fetch(`/api/subjects/${subject.id}/chapters`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newChapter.name,
        order_index: chapters.length + 1,
        weightage: newChapter.weightage
      })
    });
    setNewChapter({ name: '', weightage: 0 });
    setShowAddSyllabus(false);
    fetchChapters();
  };

  return (
    <div className="p-6 pb-24 space-y-6">
      <div className="flex justify-between items-center">
        <button onClick={onBack} className="p-2 bg-white rounded-xl shadow-sm border border-gray-100 text-indigo-600">
          <ChevronRight className="rotate-180" size={20} />
        </button>
        <button 
          onClick={() => setShowAddSyllabus(true)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-1"
        >
          <PlusCircle size={14} />
          <span>Add Chapter</span>
        </button>
      </div>
      
      <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm text-center">
        <div className="w-16 h-16 bg-indigo-50 rounded-3xl flex items-center justify-center text-indigo-600 font-black text-2xl mx-auto mb-4">
          {subject.name[0]}
        </div>
        <h1 className="text-2xl font-black text-gray-900">{subject.name}</h1>
        <p className="text-xs text-gray-400 font-bold uppercase mt-1">Syllabus 2026-27</p>
      </div>
      
      <AnimatePresence>
        {showAddSyllabus && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-xl space-y-4"
          >
            <h3 className="font-bold text-lg">New Chapter</h3>
            <input 
              placeholder="Chapter Name"
              className="w-full bg-gray-50 p-4 rounded-2xl outline-none"
              value={newChapter.name}
              onChange={e => setNewChapter({...newChapter, name: e.target.value})}
            />
            <input 
              type="number"
              placeholder="Exam Weightage (Marks)"
              className="w-full bg-gray-50 p-4 rounded-2xl outline-none"
              value={newChapter.weightage || ''}
              onChange={e => setNewChapter({...newChapter, weightage: parseInt(e.target.value)})}
            />
            <div className="flex space-x-3">
              <button onClick={() => setShowAddSyllabus(false)} className="flex-1 bg-gray-100 py-4 rounded-2xl font-bold">Cancel</button>
              <button onClick={handleAddChapter} className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold">Save</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-3">
        {chapters.map((chapter, i) => (
          <div key={chapter.id} className="relative group">
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelectChapter(chapter)}
              className="w-full bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between"
            >
              <div className="flex items-center space-x-4">
                <span className="text-indigo-600 font-black text-lg opacity-20">{i + 1}</span>
                <div className="text-left">
                  <p className="font-bold text-gray-800 group-hover:text-indigo-600 transition-colors">{chapter.name}</p>
                  <p className="text-[10px] text-gray-400 font-bold uppercase">Weightage: {chapter.weightage} Marks</p>
                </div>
              </div>
              <div className="bg-indigo-50 p-2 rounded-xl text-indigo-600">
                <ChevronRight size={18} />
              </div>
            </motion.button>
            <button 
              onClick={async (e) => {
                e.stopPropagation();
                if (confirm('Delete this chapter?')) {
                  await fetch(`/api/chapters/${chapter.id}`, { method: 'DELETE' });
                  fetchChapters();
                }
              }}
              className="absolute -top-2 -right-2 bg-red-500 text-white p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-10"
            >
              <Trash2 size={12} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- ChapterDetail Component ---

const ChapterDetail = ({ chapter, onBack, onUpdate }: { chapter: Chapter, onBack: () => void, onUpdate: () => void }) => {
  const [resources, setResources] = useState<Resource[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newRes, setNewRes] = useState({ title: '', content: '', type: 'note' as const });

  const fetchResources = () => {
    fetch(`/api/chapters/${chapter.id}/resources`)
      .then(res => res.ok ? res.json() : [])
      .then(data => setResources(Array.isArray(data) ? data : []))
      .catch(() => setResources([]));
  };

  useEffect(() => {
    fetchResources();
  }, [chapter.id]);

  const handleAdd = async () => {
    if (!newRes.title) return;
    await fetch(`/api/chapters/${chapter.id}/resources`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRes)
    });
    setNewRes({ title: '', content: '', type: 'note' });
    setShowAdd(false);
    fetchResources();
    onUpdate();
  };

  const handleDeleteResource = async (id: number) => {
    if (!confirm("Are you sure you want to delete this resource?")) return;
    await fetch(`/api/chapters/${chapter.id}/resources/${id}`, { method: 'DELETE' });
    fetchResources();
    onUpdate();
  };

  return (
    <div className="p-6 pb-24 space-y-6">
      <header className="flex justify-between items-center">
        <button onClick={onBack} className="p-2 bg-white rounded-xl shadow-sm border border-gray-100 text-indigo-600">
          <ChevronRight className="rotate-180" size={20} />
        </button>
        <h2 className="text-lg font-black text-gray-900 truncate max-w-[200px]">{chapter.name}</h2>
        <div className="w-10" />
      </header>

      <div className="bg-indigo-600 p-8 rounded-[2.5rem] text-white shadow-xl shadow-indigo-100">
        <p className="text-[10px] font-bold uppercase tracking-widest opacity-60 mb-1">Exam Weightage</p>
        <h3 className="text-4xl font-black">{chapter.weightage} Marks</h3>
        <p className="text-xs mt-4 opacity-80 leading-relaxed">This chapter is crucial for your boards. Focus on the key concepts and practice numericals.</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <button 
          onClick={() => { setNewRes({...newRes, type: 'note'}); setShowAdd(true); }}
          className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col items-center space-y-2"
        >
          <div className="bg-orange-50 p-3 rounded-2xl text-orange-600"><FileText size={24} /></div>
          <span className="font-bold text-sm">Add Notes</span>
        </button>
        <button 
          onClick={() => { setNewRes({...newRes, type: 'resource'}); setShowAdd(true); }}
          className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col items-center space-y-2"
        >
          <div className="bg-green-50 p-3 rounded-2xl text-green-600"><Upload size={24} /></div>
          <span className="font-bold text-sm">Add Resource</span>
        </button>
      </div>

      <AnimatePresence>
        {showAdd && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-2xl space-y-4"
          >
            <h3 className="font-bold text-lg">New {newRes.type === 'note' ? 'Note' : 'Resource'}</h3>
            <input 
              placeholder="Title"
              className="w-full bg-gray-50 p-4 rounded-2xl outline-none"
              value={newRes.title}
              onChange={e => setNewRes({...newRes, title: e.target.value})}
            />
            <textarea 
              placeholder="Content or Link"
              className="w-full bg-gray-50 p-4 rounded-2xl outline-none h-32"
              value={newRes.content}
              onChange={e => setNewRes({...newRes, content: e.target.value})}
            />
            <div className="flex space-x-3">
              <button onClick={() => setShowAdd(false)} className="flex-1 bg-gray-100 py-4 rounded-2xl font-bold">Cancel</button>
              <button onClick={handleAdd} className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold">Save</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-4">
        <h3 className="font-black text-lg">Your Resources</h3>
        {resources.map(res => (
          <div key={res.id} className="bg-white p-5 rounded-3xl border border-gray-100 flex items-center justify-between group">
            <div className="flex items-center space-x-4">
              <div className={`p-3 rounded-2xl ${res.type === 'note' ? 'bg-orange-50 text-orange-600' : 'bg-green-50 text-green-600'}`}>
                {res.type === 'note' ? <FileText size={20} /> : <Upload size={20} />}
              </div>
              <div>
                <p className="font-bold text-gray-800">{res.title}</p>
                <p className="text-[10px] text-gray-400 font-bold uppercase">{new Date(res.created_at).toLocaleDateString()}</p>
              </div>
            </div>
            <button 
              onClick={() => handleDeleteResource(res.id)}
              className="p-2 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X size={16} />
            </button>
          </div>
        ))}
        {resources.length === 0 && (
          <p className="text-center text-gray-400 text-sm italic py-8">No resources added yet. Start building your library! 📚</p>
        )}
      </div>
    </div>
  );
};

// --- WeeklyPractice Component ---

// --- Quiz Components ---

const QuizCreator = ({ subjects, onComplete, onCancel }: { subjects: Subject[], onComplete: () => void, onCancel: () => void }) => {
  const [questions, setQuestions] = useState<{ text: string, options: string[], correct: string, subject_id: number }[]>([]);
  const [currentQ, setCurrentQ] = useState({ text: '', options: ['', '', '', ''], correct: '', subject_id: subjects[0]?.id || 1 });
  const [loading, setLoading] = useState(false);

  const handleAddQuestion = () => {
    if (!currentQ.text || currentQ.options.some(o => !o) || !currentQ.correct) {
      alert("Please fill all fields and select a correct answer.");
      return;
    }
    setQuestions([...questions, currentQ]);
    setCurrentQ({ text: '', options: ['', '', '', ''], correct: '', subject_id: subjects[0]?.id || 1 });
  };

  const handleFinish = async () => {
    if (questions.length < 10) {
      alert("Please add 10 questions for the quiz.");
      return;
    }
    setLoading(true);
    for (const q of questions) {
      await fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: q.text,
          is_mcq: true,
          options: q.options,
          correct_answer: q.correct,
          subject_id: q.subject_id,
          difficulty: 'Medium'
        })
      });
    }
    setLoading(false);
    onComplete();
  };

  return (
    <div className="p-6 space-y-6 bg-white min-h-screen">
      <header className="flex justify-between items-center">
        <h2 className="text-xl font-black">Make MCQ Quiz 📝</h2>
        <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-xs font-bold">{questions.length}/10 Questions</span>
      </header>

      {questions.length < 10 ? (
        <div className="space-y-4 bg-gray-50 p-6 rounded-[2.5rem]">
          <h3 className="font-bold">Question {questions.length + 1}</h3>
          <textarea 
            placeholder="Enter question text..."
            className="w-full p-4 rounded-2xl border-none outline-none text-sm h-24"
            value={currentQ.text}
            onChange={e => setCurrentQ({...currentQ, text: e.target.value})}
          />
          <div className="grid grid-cols-1 gap-3">
            {currentQ.options.map((opt, i) => (
              <div key={i} className="flex items-center space-x-2">
                <input 
                  type="radio" 
                  name="correct" 
                  checked={currentQ.correct === opt && opt !== ''} 
                  onChange={() => setCurrentQ({...currentQ, correct: opt})}
                />
                <input 
                  placeholder={`Option ${i + 1}`}
                  className="flex-1 p-3 rounded-xl border-none outline-none text-sm"
                  value={opt}
                  onChange={e => {
                    const newOpts = [...currentQ.options];
                    newOpts[i] = e.target.value;
                    setCurrentQ({...currentQ, options: newOpts});
                  }}
                />
              </div>
            ))}
          </div>
          <select 
            className="w-full p-4 rounded-2xl border-none outline-none text-sm"
            value={currentQ.subject_id}
            onChange={e => setCurrentQ({...currentQ, subject_id: parseInt(e.target.value)})}
          >
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <button onClick={handleAddQuestion} className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold">Add Question</button>
        </div>
      ) : (
        <div className="text-center space-y-4">
          <Trophy size={64} className="mx-auto text-yellow-500" />
          <h3 className="text-2xl font-black">All Set!</h3>
          <p className="text-gray-500">You've added 10 questions. Ready to save the quiz?</p>
          <button onClick={handleFinish} disabled={loading} className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold">
            {loading ? <Loader2 className="animate-spin mx-auto" /> : "Save Quiz"}
          </button>
        </div>
      )}
      <button onClick={onCancel} className="w-full text-gray-400 font-bold py-2">Cancel</button>
    </div>
  );
};

const QuizPlayer = ({ onComplete }: { onComplete: (score: number, answers: any[]) => void }) => {
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [timeLeft, setTimeLeft] = useState(1200); // 20 minutes
  const [userAnswers, setUserAnswers] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/quiz-questions')
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setQuestions(data);
      });
  }, []);

  useEffect(() => {
    if (timeLeft <= 0) {
      onComplete(score, userAnswers);
      return;
    }
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const handleSelect = (opt: string) => {
    if (showFeedback) return;
    setSelectedOpt(opt);
    setShowFeedback(true);
    const isCorrect = opt === questions[currentIdx].correct_answer;
    if (isCorrect) setScore(prev => prev + 1);
    setUserAnswers([...userAnswers, { ...questions[currentIdx], user_answer: opt, is_correct: isCorrect }]);
  };

  const handleNext = () => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx(currentIdx + 1);
      setSelectedOpt(null);
      setShowFeedback(false);
    } else {
      onComplete(score, userAnswers);
    }
  };

  if (questions.length === 0) return <div className="p-6 text-center"><Loader2 className="animate-spin mx-auto" /></div>;

  const q = questions[currentIdx];
  const options = JSON.parse(q.options);

  return (
    <div className="p-6 space-y-6 bg-white min-h-screen">
      <header className="flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <Clock className="text-indigo-600" size={20} />
          <span className="font-black text-xl">{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</span>
        </div>
        <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-xs font-bold">Q {currentIdx + 1}/10</span>
      </header>

      <div className="space-y-6">
        <h3 className="text-lg font-bold text-gray-800 leading-relaxed">{q.text}</h3>
        <div className="grid grid-cols-1 gap-3">
          {options.map((opt: string, i: number) => {
            let color = "bg-gray-50 border-gray-100";
            if (showFeedback) {
              if (opt === q.correct_answer) color = "bg-green-100 border-green-200 text-green-700";
              else if (opt === selectedOpt) color = "bg-red-100 border-red-200 text-red-700";
            } else if (selectedOpt === opt) {
              color = "bg-indigo-50 border-indigo-200 text-indigo-700";
            }

            return (
              <button 
                key={i}
                onClick={() => handleSelect(opt)}
                disabled={showFeedback}
                className={`w-full p-5 rounded-3xl border text-left font-bold transition-all ${color}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      {showFeedback && (
        <motion.button 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={handleNext}
          className="w-full bg-indigo-600 text-white py-5 rounded-[2rem] font-black shadow-xl"
        >
          {currentIdx === questions.length - 1 ? "Submit Quiz" : "Next Question"}
        </motion.button>
      )}
    </div>
  );
};

const MCQQuizSystem = ({ user, onUpdate }: { user: UserType, onUpdate: () => void }) => {
  const [progress, setProgress] = useState<WeeklyProgress | null>(null);
  const [loading, setLoading] = useState(false);
  const [quizMode, setQuizMode] = useState<'none' | 'create' | 'play' | 'result'>('none');
  const [showManualAdd, setShowManualAdd] = useState(false);
  const [manualQuestion, setManualQuestion] = useState({ text: '', subject_id: 1, difficulty: 'Medium' as const });
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [quizResult, setQuizResult] = useState<{ score: number, answers: any[] } | null>(null);

  const [pastQuizzes, setPastQuizzes] = useState<any[]>([]);

  const fetchProgress = () => {
    fetch('/api/weekly-progress')
      .then(res => res.ok ? res.json() : null)
      .then(data => setProgress(data))
      .catch(() => setProgress(null));
    
    fetch('/api/past-quizzes')
      .then(res => res.ok ? res.json() : [])
      .then(data => setPastQuizzes(data))
      .catch(() => setPastQuizzes([]));
  };

  useEffect(() => {
    fetchProgress();
    fetch('/api/subjects')
      .then(res => res.ok ? res.json() : [])
      .then(data => setSubjects(Array.isArray(data) ? data : []))
      .catch(() => setSubjects([]));
  }, []);

  const handleUpload = async () => {
    setLoading(true);
    setTimeout(async () => {
      await fetch('/api/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: "Uploaded Question (Image Analysis)",
          difficulty: 'Medium',
          subject_id: 1,
          solution: "Solution will be generated after AI analysis."
        })
      });
      fetchProgress();
      onUpdate();
      setLoading(false);
    }, 2000);
  };

  const handleManualAdd = async () => {
    if (!manualQuestion.text) return;
    setLoading(true);
    await fetch('/api/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(manualQuestion)
    });
    setManualQuestion({ text: '', subject_id: 1, difficulty: 'Medium' });
    setShowManualAdd(false);
    fetchProgress();
    onUpdate();
    setLoading(false);
  };

  const handleQuizComplete = async (score: number, answers: any[]) => {
    await fetch('/api/weekly-progress/quiz', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score })
    });
    setQuizResult({ score, answers });
    setQuizMode('result');
    fetchProgress();
    onUpdate();
  };

  const handleDeleteQuiz = async (id: number) => {
    if (!confirm("Are you sure you want to delete this quiz record?")) return;
    await fetch(`/api/past-quizzes/${id}`, { method: 'DELETE' });
    fetchProgress();
  };

  if (quizMode === 'create') return <QuizCreator subjects={subjects} onComplete={() => { setQuizMode('none'); fetchProgress(); }} onCancel={() => setQuizMode('none')} />;
  if (quizMode === 'play') return <QuizPlayer onComplete={handleQuizComplete} />;

  const now = new Date();
  const weekNum = Math.ceil(now.getDate() / 7);
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  return (
    <div className="p-6 pb-24 space-y-6">
      <header className="flex justify-between items-center">
        <h1 className="text-2xl font-black text-gray-900">MCQ Quiz System 🏆</h1>
        <div className="text-right">
          <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest">{monthNames[now.getMonth()]} {now.getFullYear()}</p>
          <p className="text-[10px] text-gray-400 font-bold uppercase">Week {weekNum}</p>
        </div>
      </header>
      
      {quizMode === 'result' && quizResult && (
        <div className="space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-xl text-center space-y-4">
            <Trophy size={64} className="mx-auto text-yellow-500" />
            <h2 className="text-3xl font-black">Quiz Report</h2>
            <p className="text-4xl font-black text-indigo-600">{quizResult.score}<span className="text-gray-200">/10</span></p>
            <button onClick={() => setQuizMode('none')} className="w-full bg-gray-100 py-4 rounded-2xl font-bold">Back to Quizzes</button>
          </div>
          <div className="space-y-4 h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            <h3 className="font-bold">Review Answers</h3>
            {quizResult.answers.map((ans, i) => (
              <div key={i} className="bg-white p-5 rounded-3xl border border-gray-100 space-y-2">
                <p className="font-bold text-sm">{i + 1}. {ans.text}</p>
                <div className="flex items-center space-x-2 text-xs">
                  <span className={ans.is_correct ? 'text-green-600 font-bold' : 'text-red-600 font-bold'}>
                    Your Answer: {ans.user_answer}
                  </span>
                  {!ans.is_correct && (
                    <span className="text-green-600 font-bold">
                      Correct: {ans.correct_answer}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {quizMode === 'none' && (
        <>
          <div className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-black text-xl">Quiz Status</h3>
                <p className="text-xs text-gray-400 font-bold uppercase">Questions Added: {progress?.quiz_questions_added || 0}/10</p>
              </div>
              <Trophy className="text-indigo-600" size={32} />
            </div>

            <div className="grid grid-cols-1 gap-3">
              {progress?.quiz_questions_added < 10 ? (
                <button 
                  onClick={() => setQuizMode('create')}
                  className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black shadow-lg"
                >
                  Create New Quiz
                </button>
              ) : !progress?.quiz_completed ? (
                <button 
                  onClick={() => setQuizMode('play')}
                  className="w-full bg-green-600 text-white py-4 rounded-2xl font-black shadow-lg"
                >
                  Start Quiz 🎁
                </button>
              ) : (
                <div className="text-center p-4 bg-green-50 rounded-2xl">
                  <p className="text-green-600 font-bold">Quiz Completed! Score: {progress.quiz_score}/10</p>
                  <button onClick={() => setQuizMode('create')} className="text-xs text-indigo-600 font-bold mt-2 underline">Create Another Quiz</button>
                </div>
              )}
            </div>
          </div>

          {pastQuizzes.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-black text-lg px-2">Past Quizzes 📜</h3>
              <div className="space-y-3">
                {pastQuizzes.map((quiz, i) => (
                  <div key={i} className="bg-white p-5 rounded-3xl border border-gray-100 flex items-center justify-between shadow-sm group relative">
                    <div>
                      <p className="font-bold text-gray-800">Week {quiz.week_number}, {monthNames[new Date(quiz.week_start).getMonth()]}</p>
                      <p className="text-[10px] text-gray-400 font-bold uppercase">Score: {quiz.quiz_score}/10</p>
                    </div>
                    <div className="bg-indigo-50 p-3 rounded-2xl text-indigo-600">
                      <Trophy size={20} />
                    </div>
                    <button 
                      onClick={() => handleDeleteQuiz(quiz.id)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <AnimatePresence>
        {showManualAdd && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-2xl space-y-4"
          >
            <h3 className="font-bold text-lg">Manual Question Add</h3>
            <textarea 
              placeholder="Type your question here..."
              className="w-full bg-gray-50 p-4 rounded-2xl outline-none h-32 text-sm"
              value={manualQuestion.text}
              onChange={e => setManualQuestion({...manualQuestion, text: e.target.value})}
            />
            <div className="grid grid-cols-2 gap-4">
              <select 
                className="bg-gray-50 p-4 rounded-2xl outline-none text-sm"
                value={manualQuestion.subject_id}
                onChange={e => setManualQuestion({...manualQuestion, subject_id: parseInt(e.target.value)})}
              >
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select 
                className="bg-gray-50 p-4 rounded-2xl outline-none text-sm"
                value={manualQuestion.difficulty}
                onChange={e => setManualQuestion({...manualQuestion, difficulty: e.target.value as any})}
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div className="flex space-x-3">
              <button onClick={() => setShowManualAdd(false)} className="flex-1 bg-gray-100 py-4 rounded-2xl font-bold">Cancel</button>
              <button onClick={handleManualAdd} className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold">Add</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- AIAnalysis Component ---

const AIAnalysis = () => {
  const [analysis, setAnalysis] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/ai-analysis')
      .then(res => res.ok ? res.json() : [])
      .then(data => setAnalysis(Array.isArray(data) ? data : []))
      .catch(() => setAnalysis([]));
  }, []);

  const subjects = Array.from(new Set(analysis.map(a => a.subject)));

  return (
    <section className="space-y-4">
      <h3 className="font-black text-lg text-gray-900">AI Subject Analysis 🤖</h3>
      <div className="space-y-3">
        {subjects.map(subject => {
          const subAnalysis = analysis.filter(a => a.subject === subject);
          const totalResources = subAnalysis.reduce((acc, curr) => acc + curr.resource_count, 0);
          const status = totalResources > 10 ? 'Strong' : totalResources > 5 ? 'Medium' : 'Weak';
          const color = status === 'Strong' ? 'text-green-600 bg-green-50' : status === 'Medium' ? 'text-orange-600 bg-orange-50' : 'text-red-600 bg-red-50';

          return (
            <div key={subject} className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center font-black text-gray-400">
                  {subject[0]}
                </div>
                <div>
                  <p className="font-bold text-gray-800">{subject}</p>
                  <p className="text-[10px] text-gray-400 font-bold uppercase">{totalResources} Resources Added</p>
                </div>
              </div>
              <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${color}`}>
                {status}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

const AIAssistant = ({ user, onUpdate }: { user: UserType, onUpdate: () => void }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/chat')
      .then(res => res.ok ? res.json() : [])
      .then(data => setMessages(Array.isArray(data) ? data : []))
      .catch(() => setMessages([]));
  }, []);

  const handleSend = async () => {
    if (!input.trim()) return;
    if (user.xp < 2) {
      setError('Not enough XP! Solve questions or add notes to earn XP.');
      return;
    }
    
    setError('');
    const userMsg = { role: 'user' as const, content: input };
    setMessages(prev => [...prev, { ...userMsg, id: Date.now(), created_at: new Date().toISOString() }]);
    setInput('');
    setLoading(true);

    try {
      // Save user message and deduct XP
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userMsg)
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error);
        setLoading(false);
        return;
      }

      onUpdate(); // Refresh XP

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: input,
        config: {
          systemInstruction: "You are a helpful academic assistant for CBSE Class 10 students. Provide clear, summarized, and student-friendly explanations. Use bullet points for clarity. Focus on the 2026-27 curriculum.",
        }
      });

      const aiContent = response.text || "I'm sorry, I couldn't process that.";
      
      await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'model', content: aiContent })
      });

      setMessages(prev => [...prev, { role: 'model', content: aiContent, id: Date.now() + 1, created_at: new Date().toISOString() }]);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      <header className="p-6 bg-white border-b border-gray-100 flex justify-between items-center">
        <h1 className="text-xl font-bold text-gray-900 flex items-center space-x-2">
          <Zap className="text-indigo-600" size={20} />
          <span>AI Tutor 🤖</span>
        </h1>
        <div className="bg-indigo-50 px-3 py-1 rounded-full text-[10px] font-black text-indigo-600 uppercase">
          Cost: 2 XP / Chat
        </div>
      </header>
      
      <div className="flex-1 overflow-y-auto p-6 space-y-4 pb-32">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-4 rounded-2xl shadow-sm ${
              msg.role === 'user' 
                ? 'bg-indigo-600 text-white rounded-tr-none' 
                : 'bg-white text-gray-800 rounded-tl-none border border-gray-100'
            }`}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-gray-100 flex items-center space-x-2">
              <Loader2 className="animate-spin text-indigo-600" size={16} />
              <span className="text-xs text-gray-400">AI is thinking...</span>
            </div>
          </div>
        )}
        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-xs font-bold text-center">
            {error}
          </div>
        )}
      </div>

      <div className="fixed bottom-20 left-0 right-0 p-4 bg-transparent">
        <div className="max-w-4xl mx-auto flex items-center space-x-2 bg-white p-2 rounded-2xl shadow-xl border border-gray-100">
          <input 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask a doubt..."
            className="flex-1 bg-transparent px-4 py-2 text-sm focus:outline-none"
          />
          <button 
            onClick={handleSend}
            disabled={loading}
            className="bg-indigo-600 text-white p-2 rounded-xl disabled:opacity-50"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

const QuestionBank = ({ tackleHardOnly = false, onUpdate }: { tackleHardOnly?: boolean, onUpdate: () => void }) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [viewingSolution, setViewingSolution] = useState<number | null>(null);
  const [aiLoading, setAiLoading] = useState<number | null>(null);
  
  // Form state
  const [newQ, setNewQ] = useState({
    text: '',
    difficulty: 'Medium' as const,
    subject_id: 1,
    solution: ''
  });

  const fetchQuestions = () => {
    const url = tackleHardOnly ? '/api/tackle-hard' : '/api/questions';
    fetch(url)
      .then(res => res.ok ? res.json() : [])
      .then(data => setQuestions(Array.isArray(data) ? data : []))
      .catch(() => setQuestions([]));
  };

  useEffect(() => {
    fetchQuestions();
    fetch('/api/subjects')
      .then(res => res.ok ? res.json() : [])
      .then(data => setSubjects(Array.isArray(data) ? data : []))
      .catch(() => setSubjects([]));
  }, [tackleHardOnly]);

  const handleAdd = async () => {
    if (!newQ.text) return;
    await fetch('/api/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newQ)
    });
    setNewQ({ text: '', difficulty: 'Medium', subject_id: 1, solution: '' });
    setShowAdd(false);
    fetchQuestions();
    onUpdate();
  };

  const handleDeleteQuestion = async (id: number) => {
    if (!confirm("Are you sure you want to delete this question?")) return;
    await fetch(`/api/questions/${id}`, { method: 'DELETE' });
    fetchQuestions();
    onUpdate();
  };

  const askAI = async (q: Question) => {
    setAiLoading(q.id);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Provide a detailed solution for this CBSE Class 10 question: ${q.text}`,
        config: {
          systemInstruction: "You are a helpful academic assistant. Provide clear, step-by-step solutions for Class 10 students.",
        }
      });
      const solution = response.text || "Could not generate solution.";
      
      // Update question with solution in DB
      await fetch(`/api/questions/${q.id}/solution`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ solution })
      });
      
      fetchQuestions();
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(null);
    }
  };

  return (
    <div className="p-6 pb-24 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">
          {tackleHardOnly ? 'Tackle the Hard 🚀' : 'Question Bank 🎯'}
        </h1>
        {!tackleHardOnly && (
          <button 
            onClick={() => setShowAdd(true)}
            className="bg-indigo-600 text-white p-2 rounded-xl"
          >
            <PlusCircle size={24} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {showAdd && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xl space-y-4"
          >
            <h3 className="font-bold">Add New Question</h3>
            <textarea 
              placeholder="Type your question here..."
              className="w-full bg-gray-50 p-4 rounded-2xl text-sm focus:outline-none border border-transparent focus:border-indigo-100 h-32"
              value={newQ.text}
              onChange={e => setNewQ({...newQ, text: e.target.value})}
            />
            <textarea 
              placeholder="Solution (Optional)"
              className="w-full bg-gray-50 p-4 rounded-2xl text-sm focus:outline-none border border-transparent focus:border-indigo-100 h-24"
              value={newQ.solution}
              onChange={e => setNewQ({...newQ, solution: e.target.value})}
            />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-400 block mb-1">Subject</label>
                <select 
                  className="w-full bg-gray-50 p-3 rounded-xl text-sm outline-none"
                  value={newQ.subject_id}
                  onChange={e => setNewQ({...newQ, subject_id: parseInt(e.target.value)})}
                >
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">Difficulty</label>
                <select 
                  className="w-full bg-gray-50 p-3 rounded-xl text-sm outline-none"
                  value={newQ.difficulty}
                  onChange={e => setNewQ({...newQ, difficulty: e.target.value as any})}
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>
            <div className="flex space-x-3">
              <button 
                onClick={() => setShowAdd(false)}
                className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-2xl font-bold"
              >
                Cancel
              </button>
              <button 
                onClick={handleAdd}
                className="flex-1 bg-indigo-600 text-white py-3 rounded-2xl font-bold"
              >
                Save
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-4">
        {questions.map((q) => (
          <div key={q.id} className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-3 group relative">
            <div className="flex justify-between items-start">
              <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider ${
                q.difficulty === 'Hard' ? 'bg-red-50 text-red-600' :
                q.difficulty === 'Medium' ? 'bg-orange-50 text-orange-600' :
                'bg-green-50 text-green-600'
              }`}>
                {q.difficulty}
              </span>
              <div className="flex items-center space-x-2">
                <span className="text-[10px] text-gray-400 font-medium">{q.subject_name}</span>
                <button 
                  onClick={() => handleDeleteQuestion(q.id)}
                  className="text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
            <p className="text-gray-800 font-medium text-sm leading-relaxed">{q.text}</p>
            
            {viewingSolution === q.id && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="bg-indigo-50 p-4 rounded-2xl text-sm text-indigo-900 mt-2"
              >
                <p className="font-bold mb-1">Solution:</p>
                <p className="whitespace-pre-wrap">{q.solution || "No solution provided."}</p>
              </motion.div>
            )}

            <div className="pt-2 flex justify-end space-x-3">
              {(!q.solution || q.solution === "Solution will be generated after AI analysis.") && (
                <button 
                  onClick={() => askAI(q)}
                  disabled={aiLoading === q.id}
                  className="text-purple-600 text-xs font-bold flex items-center space-x-1"
                >
                  {aiLoading === q.id ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                  <span>Ask AI</span>
                </button>
              )}
              <button 
                onClick={() => setViewingSolution(viewingSolution === q.id ? null : q.id)}
                className="text-indigo-600 text-xs font-bold flex items-center space-x-1"
              >
                <span>{viewingSolution === q.id ? 'Hide Solution' : 'View Solution'}</span>
                <ChevronRight size={14} className={viewingSolution === q.id ? 'rotate-90' : ''} />
              </button>
            </div>
          </div>
        ))}
        {questions.length === 0 && (
          <div className="text-center py-12">
            <AlertCircle className="mx-auto text-gray-300 mb-2" size={48} />
            <p className="text-gray-400">No questions found. Start adding some! 🎯</p>
          </div>
        )}
      </div>
    </div>
  );
};

const Profile = ({ user, onUpdate, setActiveTab }: { user: UserType | null, onUpdate: () => void, setActiveTab: (tab: string) => void }) => {
  const [stats, setStats] = useState({ solved: 0, hard: 0, interactions: 0 });
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', grade: '', academic_year: '' });
  const [restartConfirm, setRestartConfirm] = useState(0); // 0: none, 1: first, 2: second

  useEffect(() => {
    fetch('/api/profile/stats')
      .then(res => res.ok ? res.json() : { solved: 0, hard: 0, interactions: 0, xp: 0 })
      .then(data => setStats(data.error ? { solved: 0, hard: 0, interactions: 0, xp: 0 } : data))
      .catch(() => setStats({ solved: 0, hard: 0, interactions: 0, xp: 0 }));
    if (user) {
      setEditForm({ name: user.name, grade: user.grade, academic_year: user.academic_year });
    }
  }, [user]);

  const handleSave = async () => {
    await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editForm)
    });
    setIsEditing(false);
    onUpdate();
  };

  const handleRestart = async () => {
    if (restartConfirm < 2) {
      setRestartConfirm(restartConfirm + 1);
      return;
    }
    
    await fetch('/api/restart', { method: 'POST' });
    setRestartConfirm(0);
    onUpdate();
    setActiveTab('dashboard');
  };

  return (
    <div className="p-6 pb-24 space-y-8">
      <div className="flex flex-col items-center text-center">
        <div className="w-24 h-24 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 mb-4 relative">
          <User size={48} />
          <button 
            onClick={() => setIsEditing(true)}
            className="absolute bottom-0 right-0 bg-white p-2 rounded-full shadow-md border border-gray-100 text-indigo-600"
          >
            <PlusCircle size={16} />
          </button>
        </div>
        
        {isEditing ? (
          <div className="w-full space-y-3 bg-white p-4 rounded-3xl border border-gray-100 shadow-sm">
            <input 
              className="w-full bg-gray-50 p-3 rounded-xl text-sm outline-none"
              value={editForm.name}
              onChange={e => setEditForm({...editForm, name: e.target.value})}
              placeholder="Name"
            />
            <input 
              className="w-full bg-gray-50 p-3 rounded-xl text-sm outline-none"
              value={editForm.grade}
              onChange={e => setEditForm({...editForm, grade: e.target.value})}
              placeholder="Grade"
            />
            <input 
              className="w-full bg-gray-50 p-3 rounded-xl text-sm outline-none"
              value={editForm.academic_year}
              onChange={e => setEditForm({...editForm, academic_year: e.target.value})}
              placeholder="Academic Year"
            />
            <div className="flex space-x-2">
              <button onClick={() => setIsEditing(false)} className="flex-1 bg-gray-100 py-2 rounded-xl text-sm font-bold">Cancel</button>
              <button onClick={handleSave} className="flex-1 bg-indigo-600 text-white py-2 rounded-xl text-sm font-bold">Save</button>
            </div>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-gray-900">{user?.name}</h1>
            <p className="text-gray-500 text-sm">Class {user?.grade} • {user?.academic_year}</p>
          </>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4">
        <button 
          onClick={() => setActiveTab('questions')}
          className="bg-white p-4 rounded-2xl border border-gray-100 text-center hover:border-indigo-100 transition-all"
        >
          <p className="text-xl font-bold text-indigo-600">{stats.solved}</p>
          <p className="text-[10px] text-gray-400 uppercase font-bold">Solved</p>
        </button>
        <button 
          onClick={() => setActiveTab('tackle-hard')}
          className="bg-white p-4 rounded-2xl border border-gray-100 text-center hover:border-orange-100 transition-all"
        >
          <p className="text-xl font-bold text-orange-600">{stats.hard}</p>
          <p className="text-[10px] text-gray-400 uppercase font-bold">Hard</p>
        </button>
        <button 
          onClick={() => setActiveTab('ai')}
          className="bg-white p-4 rounded-2xl border border-gray-100 text-center hover:border-green-100 transition-all"
        >
          <p className="text-xl font-bold text-green-600">{stats.interactions}</p>
          <p className="text-[10px] text-gray-400 uppercase font-bold">AI Help</p>
        </button>
      </div>

      <div className="space-y-2">
        <h3 className="font-bold text-gray-900 mb-4">Settings</h3>
        {[
          { icon: User, label: 'Edit Profile', onClick: () => setIsEditing(true) },
          { icon: Zap, label: 'AI Preferences' },
          { icon: BookOpen, label: 'Download Resources' },
          { icon: AlertCircle, label: 'Help & Support' },
        ].map((item, i) => (
          <button 
            key={i} 
            onClick={item.onClick}
            className="w-full bg-white p-4 rounded-2xl border border-gray-100 flex items-center justify-between"
          >
            <div className="flex items-center space-x-3">
              <item.icon size={20} className="text-gray-400" />
              <span className="font-medium text-gray-700">{item.label}</span>
            </div>
            <ChevronRight size={18} className="text-gray-300" />
          </button>
        ))}
      </div>

      <div className="pt-8 border-t border-red-50">
        <h3 className="font-bold text-red-600 mb-4 px-2 flex items-center space-x-2">
          <AlertCircle size={18} />
          <span>Danger Zone</span>
        </h3>
        <div 
          onClick={handleRestart}
          className={`w-full p-5 rounded-3xl border flex items-center justify-between transition-all cursor-pointer ${
            restartConfirm === 0 ? 'bg-white border-red-100 text-red-500 hover:bg-red-50' :
            restartConfirm === 1 ? 'bg-red-50 border-red-200 text-red-600 animate-pulse' :
            'bg-red-600 border-red-600 text-white shadow-lg shadow-red-200'
          }`}
        >
          <div className="flex items-center space-x-3">
            <RotateCcw size={20} className={restartConfirm > 0 ? 'animate-spin' : ''} />
            <span className="font-black uppercase tracking-widest text-xs">
              {restartConfirm === 0 ? 'Restart App Data' :
               restartConfirm === 1 ? 'Are you absolutely sure?' :
               'Final Click to Reset!'}
            </span>
          </div>
          {restartConfirm > 0 && (
            <button 
              onClick={(e) => { e.stopPropagation(); setRestartConfirm(0); }}
              className="p-1 bg-white/20 rounded-lg hover:bg-white/40 transition-colors"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <p className="text-[10px] text-gray-400 text-center mt-3 font-bold uppercase">This action is irreversible. All progress will be lost.</p>
      </div>
    </div>
  );
};

// --- Main App ---

const CalendarView = ({ onClose }: { onClose: () => void }) => {
  const now = new Date();
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const monthName = currentDate.toLocaleString('default', { month: 'long' });
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  
  const firstDay = new Date(year, month, 1).getDay();
  const lastDate = new Date(year, month + 1, 0).getDate();
  
  const days = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= lastDate; i++) days.push(i);

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  return (
    <div className="fixed inset-0 bg-white z-[100] p-6 flex flex-col overflow-y-auto">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-black text-gray-900">{monthName}</h2>
          <p className="text-gray-400 font-bold">{year}</p>
        </div>
        <div className="flex items-center space-x-2">
          <button onClick={prevMonth} className="p-2 bg-gray-50 rounded-xl text-gray-400"><ChevronRight className="rotate-180" size={20} /></button>
          <button onClick={nextMonth} className="p-2 bg-gray-50 rounded-xl text-gray-400"><ChevronRight size={20} /></button>
          <button onClick={onClose} className="p-2 bg-indigo-50 rounded-xl text-indigo-600 ml-2"><X size={24} /></button>
        </div>
      </header>

      <div className="grid grid-cols-7 gap-2 mb-4">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
          <div key={d} className="text-center text-[10px] font-black text-gray-400 uppercase tracking-widest py-2">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-2">
        {days.map((day, i) => {
          const isToday = day === now.getDate() && month === now.getMonth() && year === now.getFullYear();
          return (
            <div 
              key={i} 
              className={`aspect-square rounded-2xl flex items-center justify-center text-sm font-bold transition-all ${
                day ? (isToday ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'bg-gray-50 text-gray-700 hover:bg-gray-100') : 'opacity-0'
              }`}
            >
              {day}
            </div>
          );
        })}
      </div>

      <div className="mt-12 bg-indigo-50 p-6 rounded-[2.5rem] border border-indigo-100">
        <h3 className="font-black text-indigo-900 mb-2">Upcoming Events</h3>
        <div className="space-y-3">
          <div className="flex items-center space-x-3 bg-white p-3 rounded-2xl shadow-sm">
            <div className="w-2 h-2 bg-indigo-600 rounded-full" />
            <p className="text-xs font-bold text-gray-700">Maths Unit Test - 25th {monthName}</p>
          </div>
          <div className="flex items-center space-x-3 bg-white p-3 rounded-2xl shadow-sm">
            <div className="w-2 h-2 bg-orange-600 rounded-full" />
            <p className="text-xs font-bold text-gray-700">Science Project Submission</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [user, setUser] = useState<UserType | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchUser = async () => {
    const res = await fetch('/api/auth/me');
    if (res.ok) {
      const data = await res.json();
      setUser(data);
    } else {
      setUser(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUser();
    
    // Notification system (simulated)
    const lastOpened = localStorage.getItem('lastOpened');
    const now = Date.now();
    if (lastOpened) {
      const hours = (now - parseInt(lastOpened)) / (1000 * 60 * 60);
      if (hours > 5) {
        // In a real app, we'd use service workers. Here we just show an alert.
        console.log("Welcome back! You haven't studied in over 5 hours. Let's get back to work! 📚");
      }
    }
    localStorage.setItem('lastOpened', now.toString());
  }, []);

  const handleLogout = async () => {
    // Logout is disabled as we are in direct access mode
    console.log("Logout disabled in direct access mode");
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-indigo-600"><Loader2 className="animate-spin text-white" size={48} /></div>;

  const renderContent = () => {
    if (activeTab === 'tackle-hard') {
      return <QuestionBank tackleHardOnly={true} onUpdate={fetchUser} />;
    }

    if (activeTab === 'targets') {
      return <TargetSection user={user} onUpdate={fetchUser} />;
    }

    if (activeTab === 'mcq-quiz') {
      return <MCQQuizSystem user={user} onUpdate={fetchUser} />;
    }

    switch (activeTab) {
      case 'dashboard':
        return <Dashboard setActiveTab={setActiveTab} user={user} onOpenSidebar={() => setIsSidebarOpen(true)} onOpenCalendar={() => setIsCalendarOpen(true)} />;
      case 'subjects':
        if (selectedChapter) {
          return <ChapterDetail chapter={selectedChapter} onBack={() => setSelectedChapter(null)} onUpdate={fetchUser} />;
        }
        return selectedSubject ? (
          <SubjectDetail subject={selectedSubject} onBack={() => setSelectedSubject(null)} onSelectChapter={setSelectedChapter} />
        ) : (
          <SubjectsList onSelect={setSelectedSubject} />
        );
      case 'ai':
        return <AIAssistant user={user} onUpdate={fetchUser} />;
      case 'questions':
        return <QuestionBank onUpdate={fetchUser} />;
      case 'profile':
        return <Profile user={user} onUpdate={fetchUser} setActiveTab={setActiveTab} />;
      default:
        return <Dashboard setActiveTab={setActiveTab} user={user} onOpenSidebar={() => setIsSidebarOpen(true)} onOpenCalendar={() => setIsCalendarOpen(true)} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 selection:bg-indigo-100">
      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        setActiveTab={setActiveTab} 
        user={user}
        onLogout={handleLogout}
      />
      {isCalendarOpen && <CalendarView onClose={() => setIsCalendarOpen(false)} />}
      <main className="max-w-md mx-auto bg-gray-50 min-h-screen relative shadow-2xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab + (selectedSubject?.id || '') + (selectedChapter?.id || '')}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
        <Navbar activeTab={activeTab} setActiveTab={(tab) => {
          setActiveTab(tab);
          setSelectedSubject(null);
          setSelectedChapter(null);
        }} />
      </main>
    </div>
  );
}
