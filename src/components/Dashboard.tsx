import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, limit, where } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { User, Machine, CalibrationRecord } from '../types';
import { OperationType, handleFirestoreError } from '../lib/utils';
import { format } from 'date-fns';
import { 
  Factory, 
  Bell, 
  LogOut, 
  Clock, 
  AlertCircle, 
  AlertTriangle, 
  QrCode, 
  PlusCircle, 
  BarChart3, 
  CheckCircle2, 
  AlertOctagon, 
  Unplug, 
  TrendingUp, 
  Maximize, 
  LayoutDashboard, 
  ShieldCheck, 
  History, 
  Plus 
} from 'lucide-react';

interface Props {
  user: User;
  setView: (view: any) => void;
}

export default function Dashboard({ user, setView }: Props) {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [recentRecords, setRecentRecords] = useState<CalibrationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const machinesQuery = query(collection(db, 'machines'));
    const unsubscribeMachines = onSnapshot(machinesQuery, (snapshot) => {
      const machinesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Machine));
      setMachines(machinesData);
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'machines'));

    const recordsQuery = query(collection(db, 'calibration_records'), orderBy('createdAt', 'desc'), limit(5));
    const unsubscribeRecords = onSnapshot(recordsQuery, (snapshot) => {
      const recordsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CalibrationRecord));
      setRecentRecords(recordsData);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'calibration_records'));

    return () => {
      unsubscribeMachines();
      unsubscribeRecords();
    };
  }, []);

  const stats = {
    valid: machines.filter(m => m.status === 'OK').length,
    dueSoon: machines.filter(m => m.status === 'WARNING').length,
    critical: machines.filter(m => m.status === 'FAIL').length,
  };

  const successRate = machines.length > 0 ? Math.round((stats.valid / machines.length) * 100) : 100;

  return (
    <div className="pb-32">
      {/* TopAppBar */}
      <header className="fixed top-0 w-full z-50 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-xl px-6 h-20 flex justify-between items-center border-b border-white/40">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 flex items-center justify-center rounded-2xl bg-slate-800 text-white shadow-lg rotate-3">
            <Factory className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight font-headline">CALSEVA</h1>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none">Industrial Control v2.6</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="w-11 h-11 flex items-center justify-center rounded-full bg-white/70 shadow-sm text-slate-600 hover:bg-white transition-all active:scale-90">
            <Bell className="w-5 h-5" />
          </button>
          <button 
            onClick={() => auth.signOut()}
            className="w-11 h-11 flex items-center justify-center rounded-full bg-white/70 shadow-sm text-slate-600 hover:bg-white transition-all active:scale-90"
          >
            <LogOut className="w-5 h-5" />
          </button>
          <div className="w-11 h-11 rounded-full p-0.5 bg-gradient-to-tr from-slate-400 to-slate-200 shadow-md overflow-hidden">
            <img alt="Profile" className="w-full h-full rounded-full object-cover" src={`https://ui-avatars.com/api/?name=${user.name}&background=random`} />
          </div>
        </div>
      </header>

      <main className="pt-28 px-6 max-w-7xl mx-auto space-y-8">
        {/* Status Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white/70 backdrop-blur-md p-6 rounded-2xl shadow-sm flex justify-between items-center relative overflow-hidden border border-white/40">
            <div className="space-y-1">
              <span className="text-slate-500 font-bold text-[10px] uppercase tracking-[0.2em]">Valid Machines</span>
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-black font-headline text-slate-800 tabular-nums">{stats.valid}</span>
                <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(34,197,94,0.3)] animate-pulse"></div>
              </div>
            </div>
            <div className="relative w-16 h-16 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle className="text-slate-100" cx="32" cy="32" fill="transparent" r="28" stroke="currentColor" stroke-width="4"></circle>
                <circle className="text-emerald-500" cx="32" cy="32" fill="transparent" r="28" stroke="currentColor" stroke-dasharray="176" stroke-dashoffset={176 - (176 * successRate / 100)} stroke-linecap="round" stroke-width="5"></circle>
              </svg>
              <span className="absolute text-[10px] font-bold text-emerald-600">{successRate}%</span>
            </div>
          </div>

          <div className="bg-white/70 backdrop-blur-md p-6 rounded-2xl shadow-sm flex justify-between items-center relative overflow-hidden border border-white/40">
            <div className="space-y-1">
              <span className="text-slate-500 font-bold text-[10px] uppercase tracking-[0.2em]">Due Soon</span>
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-black font-headline text-slate-800 tabular-nums">{stats.dueSoon}</span>
                <Clock className="w-5 h-5 text-amber-500" />
              </div>
            </div>
            <div className="w-20 h-10 flex items-end gap-1">
              <div className="w-full bg-slate-100 rounded-full h-2/3"></div>
              <div className="w-full bg-slate-100 rounded-full h-1/2"></div>
              <div className="w-full bg-amber-400 rounded-full h-full shadow-[0_0_10px_rgba(245,158,11,0.4)]"></div>
              <div className="w-full bg-slate-100 rounded-full h-3/4"></div>
            </div>
          </div>

          <div className="bg-white/70 backdrop-blur-md p-6 rounded-2xl shadow-sm flex justify-between items-center relative overflow-hidden border border-white/40">
            <div className="space-y-1">
              <span className="text-slate-500 font-bold text-[10px] uppercase tracking-[0.2em]">Critical Fail</span>
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-black font-headline text-slate-800 tabular-nums">{stats.critical}</span>
                <AlertCircle className="w-5 h-5 text-rose-500 animate-pulse" />
              </div>
            </div>
            <div className="w-14 h-14 rounded-2xl bg-rose-50 flex items-center justify-center border border-rose-100 shadow-[0_0_20px_rgba(239,68,68,0.3)]">
              <AlertTriangle className="w-8 h-8 text-rose-500" />
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-3 gap-5">
          <button 
            onClick={() => setView('scanner')}
            className="group bg-slate-800 text-white flex flex-col items-center justify-center py-7 rounded-2xl shadow-lg transition-all active:translate-y-1 hover:bg-slate-700"
          >
            <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <QrCode className="w-8 h-8" />
            </div>
            <span className="font-bold text-xs uppercase tracking-widest">Scan QR</span>
          </button>
          <button 
            onClick={() => setView('add-machine')}
            className="group bg-white/70 backdrop-blur-md text-slate-800 flex flex-col items-center justify-center py-7 rounded-2xl shadow-lg border border-white/40 transition-all active:translate-y-1 hover:bg-white"
          >
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-3 group-hover:rotate-12 transition-transform">
              <PlusCircle className="w-8 h-8 text-slate-800" />
            </div>
            <span className="font-bold text-xs uppercase tracking-widest">Add Asset</span>
          </button>
          <button 
            onClick={() => setView('history')}
            className="group bg-white/70 backdrop-blur-md text-slate-800 flex flex-col items-center justify-center py-7 rounded-2xl shadow-lg border border-white/40 transition-all active:translate-y-1 hover:bg-white"
          >
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-3 group-hover:-translate-y-1 transition-transform">
              <BarChart3 className="w-8 h-8 text-slate-800" />
            </div>
            <span className="font-bold text-xs uppercase tracking-widest">Reports</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Column: Recent Activity */}
          <div className="lg:col-span-7 space-y-10">
            <section>
              <div className="flex justify-between items-end mb-6">
                <div>
                  <h2 className="text-2xl font-black font-headline tracking-tight text-slate-900">Operations Feed</h2>
                  <p className="text-xs text-slate-500 font-medium">Real-time system telemetry</p>
                </div>
                <button onClick={() => setView('history')} className="px-4 py-2 rounded-full bg-white/70 backdrop-blur-md text-[10px] font-black uppercase tracking-widest text-slate-600 border border-white/60 hover:bg-white transition-colors">Log History</button>
              </div>
              <div className="space-y-4">
                {recentRecords.length > 0 ? recentRecords.map(record => (
                  <div key={record.id} className="bg-white/70 backdrop-blur-md rounded-2xl p-4 flex items-center gap-5 border-l-[6px] border-emerald-500 shadow-sm">
                    <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-slate-800">Machine {record.machineId} Calibrated</p>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wide">Status: {record.status} • {format(new Date(record.createdAt), 'PPp')}</p>
                    </div>
                    <span className="text-[10px] font-black text-slate-400 bg-slate-100 px-2 py-1 rounded">NEW</span>
                  </div>
                )) : (
                  <p className="text-slate-500 text-sm italic">No recent activity found.</p>
                )}
              </div>
            </section>

            {/* Intervention Required */}
            {stats.critical > 0 && (
              <section>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 rounded-lg bg-rose-500 flex items-center justify-center text-white shadow-lg">
                    <AlertOctagon className="w-4 h-4" />
                  </div>
                  <h2 className="text-2xl font-black font-headline tracking-tight text-slate-900">Intervention Required</h2>
                </div>
                <div className="bg-rose-500/5 border border-rose-500/20 rounded-3xl p-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 text-rose-500/10 pointer-events-none">
                    <AlertTriangle className="w-32 h-32" />
                  </div>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
                    <div className="flex gap-5">
                      <div className="w-14 h-14 bg-rose-500 rounded-2xl flex items-center justify-center text-white shadow-xl">
                        <Unplug className="w-8 h-8" />
                      </div>
                      <div>
                        <h3 className="text-slate-900 font-black text-lg leading-tight">Critical Machines Detected</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                          <p className="text-rose-600 font-bold text-xs uppercase tracking-widest">Immediate Action Required</p>
                        </div>
                        <p className="text-slate-500 text-xs mt-3 max-w-sm leading-relaxed">
                          {stats.critical} machines have failed calibration. Security protocol requires manual override and re-calibration.
                        </p>
                      </div>
                    </div>
                    <button onClick={() => setView('machines')} className="w-full sm:w-auto bg-slate-900 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-2xl hover:bg-black transition-all active:scale-95">Resolve</button>
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Right Column: Network Health & Live Feed */}
          <div className="lg:col-span-5 space-y-10">
            <section>
              <h2 className="text-2xl font-black font-headline tracking-tight text-slate-900 mb-6">Network Health</h2>
              <div className="bg-white/70 backdrop-blur-md p-8 rounded-3xl shadow-sm relative overflow-hidden border border-white/40">
                <div className="flex justify-between items-start mb-8">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Success Rate</p>
                    <p className="text-3xl font-black text-slate-800">{successRate}%</p>
                  </div>
                  <div className="flex items-center gap-1 text-emerald-500 font-bold text-xs">
                    <TrendingUp className="w-4 h-4" />
                    <span>+2.4%</span>
                  </div>
                </div>
                <div className="h-40 flex items-end justify-between gap-2 relative">
                  <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                    <defs>
                      <linearGradient id="chartGradient" x1="0%" x2="0%" y1="0%" y2="100%">
                        <stop offset="0%" stopColor="rgba(30, 41, 59, 0.2)"></stop>
                        <stop offset="100%" stopColor="rgba(30, 41, 59, 0)"></stop>
                      </linearGradient>
                    </defs>
                    <path d="M0,80 Q20,70 40,85 T80,40 T100,20 L100,100 L0,100 Z" fill="url(#chartGradient)"></path>
                    <path d="M0,80 Q20,70 40,85 T80,40 T100,20" fill="none" stroke="#1e293b" strokeWidth="2"></path>
                  </svg>
                  <div className="absolute bottom-[20%] left-[0%] w-3 h-3 rounded-full bg-white border-2 border-slate-800 shadow-lg"></div>
                  <div className="absolute bottom-[80%] left-[100%] translate-x-[-100%] w-4 h-4 rounded-full bg-slate-800 shadow-[0_0_15px_rgba(30,41,59,0.5)]"></div>
                </div>
                <div className="flex justify-between mt-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <span>Q1</span><span>Q2</span><span>Q3</span><span>Q4</span>
                </div>
              </div>
            </section>

            <section>
              <div className="rounded-[2.5rem] overflow-hidden relative aspect-[4/3] group shadow-2xl border-4 border-white/20">
                <img className="w-full h-full object-cover grayscale-[0.2] contrast-125" src="https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=2000" alt="Factory Feed" />
                <div className="absolute inset-0 bg-slate-900/10 pointer-events-none">
                  <div className="absolute top-0 left-0 w-full h-[1px] bg-emerald-400/50 shadow-[0_0_15px_rgba(52,211,153,1)] animate-bounce"></div>
                  <div className="absolute top-1/4 left-1/3 p-2 bg-white/70 backdrop-blur-md rounded-lg border-emerald-500/50 border scale-75 animate-pulse">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                      <span className="text-[8px] font-bold text-slate-900">ARM-01: OK</span>
                    </div>
                  </div>
                </div>
                <div className="absolute bottom-0 left-0 w-full p-6 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent">
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        <span className="text-[9px] font-black text-emerald-400 uppercase tracking-[0.3em]">Live Feed • Zone A7</span>
                      </div>
                      <p className="text-white font-black text-xl tracking-tight font-headline">Production Line Alpha</p>
                      <p className="text-slate-300 text-xs font-medium">All systems nominal. Thermal: 42°C</p>
                    </div>
                    <button className="w-12 h-12 rounded-2xl bg-white/20 text-white border border-white/20 flex items-center justify-center backdrop-blur-md">
                      <Maximize className="w-6 h-6" />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-6 left-6 right-6 h-20 bg-white/70 backdrop-blur-md rounded-3xl border border-white/40 shadow-2xl z-50 px-4 flex justify-around items-center">
        <button onClick={() => setView('dashboard')} className="flex flex-col items-center justify-center px-4 py-2 bg-slate-900 text-white rounded-2xl transition-all">
          <LayoutDashboard className="w-6 h-6" />
          <span className="text-[9px] font-black uppercase tracking-widest mt-1">Home</span>
        </button>
        <button onClick={() => setView('machines')} className="flex flex-col items-center justify-center px-4 py-2 text-slate-400 hover:text-slate-800 transition-all">
          <Factory className="w-6 h-6" />
          <span className="text-[9px] font-black uppercase tracking-widest mt-1">Assets</span>
        </button>
        <button onClick={() => setView('history')} className="flex flex-col items-center justify-center px-4 py-2 text-slate-400 hover:text-slate-800 transition-all">
          <ShieldCheck className="w-6 h-6" />
          <span className="text-[9px] font-black uppercase tracking-widest mt-1">Audits</span>
        </button>
        <button onClick={() => setView('history')} className="flex flex-col items-center justify-center px-4 py-2 text-slate-400 hover:text-slate-800 transition-all">
          <History className="w-6 h-6" />
          <span className="text-[9px] font-black uppercase tracking-widest mt-1">History</span>
        </button>
      </nav>

      {/* FAB */}
      <button 
        onClick={() => setView('add-machine')}
        className="fixed right-10 bottom-32 w-16 h-16 bg-slate-900 text-white rounded-2xl shadow-xl z-40 flex items-center justify-center active:scale-90 transition-transform group"
      >
        <Plus className="w-8 h-8 group-hover:rotate-90 transition-transform" />
      </button>
    </div>
  );
}
