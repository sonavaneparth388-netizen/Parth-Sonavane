import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { Machine, User } from '../types';
import { OperationType, handleFirestoreError } from '../lib/utils';
import { 
  ArrowLeft, 
  Factory, 
  Search, 
  MapPin, 
  ChevronDown, 
  BarChart3, 
  Warehouse, 
  Calendar, 
  QrCode, 
  MoreVertical, 
  Plus, 
  List, 
  LayoutDashboard, 
  History, 
  Settings 
} from 'lucide-react';

interface Props {
  setView: (view: any, machineId?: string) => void;
  user: User;
}

export default function MachinesList({ setView, user }: Props) {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'machines'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const machinesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Machine));
      setMachines(machinesData);
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'machines'));

    return () => unsubscribe();
  }, []);

  const filteredMachines = machines.filter(m => 
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    m.machineId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="pb-32">
      {/* TopAppBar */}
      <nav className="fixed top-0 w-full z-50 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-xl flex justify-between items-center px-6 h-16">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('dashboard')} className="text-slate-700 hover:bg-slate-200/50 p-2 rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <Factory className="w-6 h-6 text-slate-700" />
          <h1 className="font-sans text-xl font-bold tracking-tight text-slate-900">Machines</h1>
        </div>
        <div className="flex items-center gap-4">
          <button className="text-slate-700 p-2 rounded-full hover:bg-slate-200/50">
            <Search className="w-5 h-5" />
          </button>
        </div>
      </nav>

      {/* Search & Filter Bar */}
      <header className="pt-20 px-6 pb-6">
        <div className="flex flex-col gap-4">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              className="w-full bg-slate-100 border-none rounded-xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary/20 text-sm font-medium placeholder:text-slate-400" 
              placeholder="Search serial or machine name..." 
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <button className="flex items-center gap-2 bg-slate-100 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap hover:bg-slate-200 transition-colors">
              <MapPin className="w-4 h-4" />
              All Locations
              <ChevronDown className="w-4 h-4" />
            </button>
            <button className="flex items-center gap-2 bg-slate-100 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap hover:bg-slate-200 transition-colors">
              <BarChart3 className="w-4 h-4" />
              Status
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Machine Canvas */}
      <main className="px-6 space-y-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredMachines.length > 0 ? filteredMachines.map(machine => (
          <div key={machine.id} className="relative overflow-hidden bg-white rounded-xl p-5 shadow-sm border border-transparent hover:border-slate-200 transition-all">
            <div className="flex justify-between items-start mb-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-xl font-bold tracking-tight text-slate-900">{machine.name}</h2>
                <p className="text-xs font-mono text-slate-400 tracking-widest uppercase">ID: {machine.machineId}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                machine.status === 'OK' ? 'bg-emerald-100 text-emerald-700' : 
                machine.status === 'WARNING' ? 'bg-amber-100 text-amber-700' : 
                'bg-rose-100 text-rose-700'
              }`}>
                {machine.status}
              </span>
            </div>
            <div className="flex items-center gap-3 mb-6">
              <div className="bg-slate-50 px-3 py-1 rounded-lg flex items-center gap-2">
                <Warehouse className="w-4 h-4 text-slate-500" />
                <span className="text-xs font-semibold text-slate-600">{machine.location}</span>
              </div>
              {machine.nextCalibrationDate && (
                <div className="bg-slate-50 px-3 py-1 rounded-lg flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-semibold text-slate-600">Next Cal: {new Date(machine.nextCalibrationDate).toLocaleDateString()}</span>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setView('calibration', machine.id)}
                className="flex-1 bg-slate-800 text-white py-3 rounded-lg text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                <QrCode className="w-5 h-5" />
                Calibrate
              </button>
              <button className="w-12 h-12 flex items-center justify-center border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                <MoreVertical className="w-5 h-5 text-slate-500" />
              </button>
            </div>
          </div>
        )) : (
          <div className="text-center py-12">
            <p className="text-slate-500 italic">No machines found.</p>
          </div>
        )}
      </main>

      {/* FAB: Add Machine */}
      <button 
        onClick={() => setView('add-machine')}
        className="fixed bottom-24 right-6 w-16 h-16 bg-slate-800 text-white rounded-2xl shadow-xl flex items-center justify-center active:scale-90 transition-transform z-50"
      >
        <Plus className="w-8 h-8" />
      </button>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center h-20 px-4 pb-safe bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <button onClick={() => setView('machines')} className="flex flex-col items-center justify-center text-slate-900 bg-slate-100 rounded-xl px-4 py-1 transition-transform active:scale-90">
          <List className="w-6 h-6" />
          <span className="text-[10px] font-medium tracking-wider uppercase mt-1">Machines</span>
        </button>
        <button onClick={() => setView('dashboard')} className="flex flex-col items-center justify-center text-slate-400 hover:text-slate-600 transition-transform active:scale-90">
          <LayoutDashboard className="w-6 h-6" />
          <span className="text-[10px] font-medium tracking-wider uppercase mt-1">Home</span>
        </button>
        <button onClick={() => setView('history')} className="flex flex-col items-center justify-center text-slate-400 hover:text-slate-600 transition-transform active:scale-90">
          <History className="w-6 h-6" />
          <span className="text-[10px] font-medium tracking-wider uppercase mt-1">History</span>
        </button>
        <button onClick={() => setView('dashboard')} className="flex flex-col items-center justify-center text-slate-400 hover:text-slate-600 transition-transform active:scale-90">
          <Settings className="w-6 h-6" />
          <span className="text-[10px] font-medium tracking-wider uppercase mt-1">Settings</span>
        </button>
      </nav>
    </div>
  );
}
