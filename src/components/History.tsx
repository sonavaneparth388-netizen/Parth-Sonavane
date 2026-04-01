import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, where, doc, updateDoc, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { CalibrationRecord, Machine, User, AuditLog } from '../types';
import { OperationType, handleFirestoreError } from '../lib/utils';
import { 
  ArrowLeft, 
  History as HistoryIcon, 
  Search, 
  Filter, 
  Calendar, 
  CheckCircle, 
  AlertTriangle, 
  AlertCircle, 
  ShieldCheck, 
  Clock, 
  ChevronRight, 
  List, 
  LayoutDashboard, 
  Settings,
  MapPin,
  Eye,
  Download
} from 'lucide-react';
import { format } from 'date-fns';

interface Props {
  setView: (view: any) => void;
  user: User;
}

export default function History({ setView, user }: Props) {
  const [records, setRecords] = useState<CalibrationRecord[]>([]);
  const [machines, setMachines] = useState<Record<string, Machine>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'OK' | 'WARNING' | 'FAIL'>('ALL');

  useEffect(() => {
    // Fetch machines for lookup
    const qMachines = query(collection(db, 'machines'));
    const unsubscribeMachines = onSnapshot(qMachines, (snapshot) => {
      const machineMap: Record<string, Machine> = {};
      snapshot.docs.forEach(doc => {
        machineMap[doc.id] = { id: doc.id, ...doc.data() } as Machine;
      });
      setMachines(machineMap);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'machines');
    });

    // Fetch records
    const qRecords = query(collection(db, 'calibration_records'), orderBy('date', 'desc'));
    const unsubscribeRecords = onSnapshot(qRecords, (snapshot) => {
      const recordsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CalibrationRecord));
      setRecords(recordsData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'calibration_records');
    });

    return () => {
      unsubscribeMachines();
      unsubscribeRecords();
    };
  }, []);

  const handleVerify = async (record: CalibrationRecord) => {
    if (user.role !== 'Auditor') return;
    
    try {
      await updateDoc(doc(db, 'calibration_records', record.id!), {
        isVerified: true,
        verifiedBy: user.uid,
        verifiedAt: new Date().toISOString(),
      });

      // Audit Log
      const auditLog: Partial<AuditLog> = {
        action: 'CALIBRATION_VERIFY',
        entityId: record.id!,
        entityType: 'CalibrationRecord',
        userId: user.uid,
        details: `Calibration record ${record.recordId} verified by auditor`,
        timestamp: new Date().toISOString(),
      };
      await addDoc(collection(db, 'audit_logs'), auditLog);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `calibration_records/${record.id}`);
    }
  };

  const filteredRecords = filter === 'ALL' ? records : records.filter(r => r.status === filter);

  return (
    <div className="pb-32">
      {/* TopAppBar */}
      <nav className="fixed top-0 w-full z-50 flex items-center justify-between px-6 py-4 bg-white/80 backdrop-blur-xl border-b border-slate-200">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('dashboard')} className="text-primary hover:bg-primary/10 p-2 rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-sans text-xl font-bold tracking-tighter text-slate-900 font-headline">Calseva History</h1>
        </div>
        <div className="flex items-center gap-6">
          <div className="w-10 h-10 rounded-full bg-slate-100 overflow-hidden border-2 border-primary/10">
            <img className="w-full h-full object-cover" src={`https://ui-avatars.com/api/?name=${user.name}&background=random`} alt="User" />
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 pt-24 pb-12">
        <header className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
          <div className="space-y-1">
            <h1 className="text-4xl font-extrabold font-headline tracking-tight text-slate-900">Calibration History</h1>
            <p className="text-slate-500">Audit-ready records for all facility assets.</p>
          </div>
          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
            {(['ALL', 'OK', 'WARNING', 'FAIL'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  filter === f ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </header>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="bg-white rounded-2xl p-20 text-center border border-dashed border-slate-200">
            <HistoryIcon className="w-16 h-16 text-slate-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-900">No records found</h3>
            <p className="text-slate-500">Try adjusting your filters or perform a new calibration.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredRecords.map((record) => {
              const machine = machines[record.machineId];
              return (
                <div key={record.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row items-center gap-6 hover:shadow-md transition-all group">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 ${
                    record.status === 'OK' ? 'bg-emerald-100 text-emerald-600' : 
                    record.status === 'WARNING' ? 'bg-amber-100 text-amber-600' : 
                    'bg-rose-100 text-rose-600'
                  }`}>
                    {record.status === 'OK' ? <CheckCircle className="w-8 h-8" /> : record.status === 'WARNING' ? <AlertTriangle className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
                  </div>
                  
                  <div className="flex-1 min-w-0 text-center md:text-left">
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-1">
                      <h3 className="text-lg font-extrabold text-slate-900 truncate">{machine?.name || 'Unknown Machine'}</h3>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">#{record.recordId}</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-sm text-slate-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {machine?.location || 'Unknown Location'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {format(new Date(record.date), 'MMM dd, yyyy HH:mm')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-8 px-8 border-x border-slate-50 hidden lg:flex">
                    <div className="text-center">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Temp</p>
                      <p className="text-sm font-bold font-headline">{record.temperature}°C</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Humidity</p>
                      <p className="text-sm font-bold font-headline">{record.humidity}%</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button className="p-3 rounded-xl bg-slate-50 text-slate-600 hover:bg-slate-100 transition-colors">
                      <Eye className="w-5 h-5" />
                    </button>
                    <button className="p-3 rounded-xl bg-slate-50 text-slate-600 hover:bg-slate-100 transition-colors">
                      <Download className="w-5 h-5" />
                    </button>
                    {user.role === 'Auditor' && !record.isVerified && (
                      <button 
                        onClick={() => handleVerify(record)}
                        className="px-6 py-3 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/20 hover:scale-105 transition-all"
                      >
                        VERIFY
                      </button>
                    )}
                    {record.isVerified && (
                      <div className="flex items-center gap-1 text-emerald-600 font-bold text-xs uppercase tracking-widest">
                        <ShieldCheck className="w-4 h-4" />
                        Verified
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
