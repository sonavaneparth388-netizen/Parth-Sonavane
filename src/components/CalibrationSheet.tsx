import React, { useState, useEffect } from 'react';
import { doc, getDoc, addDoc, collection, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { Machine, User, CalibrationRecord, AuditLog } from '../types';
import { OperationType, handleFirestoreError } from '../lib/utils';
import { 
  ArrowLeft, 
  Info, 
  Thermometer, 
  CheckCircle, 
  BarChart3, 
  Plus, 
  Hammer, 
  FileText, 
  Mic, 
  AlertTriangle, 
  AlertCircle 
} from 'lucide-react';
import { format, addYears } from 'date-fns';

interface Props {
  machineId: string | null;
  setView: (view: any) => void;
  user: User;
}

interface Point {
  id: number;
  label: string;
  standard: number;
  observed: string;
}

export default function CalibrationSheet({ machineId, setView, user }: Props) {
  const [machine, setMachine] = useState<Machine | null>(null);
  const [loading, setLoading] = useState(true);
  const [points, setPoints] = useState<Point[]>([
    { id: 1, label: '0.00 PSI', standard: 0, observed: '0.001' },
    { id: 2, label: '50.00 PSI', standard: 50, observed: '50.120' },
    { id: 3, label: '100.00 PSI', standard: 100, observed: '101.450' },
  ]);
  const [temp, setTemp] = useState(22.4);
  const [humidity, setHumidity] = useState(45);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!machineId) {
      setView('machines');
      return;
    }

    const fetchMachine = async () => {
      try {
        const docRef = doc(db, 'machines', machineId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setMachine({ id: docSnap.id, ...docSnap.data() } as Machine);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `machines/${machineId}`);
      } finally {
        setLoading(false);
      }
    };

    fetchMachine();
  }, [machineId]);

  const calculateStatus = () => {
    let finalStatus: 'OK' | 'WARNING' | 'FAIL' = 'OK';
    
    points.forEach(p => {
      const observed = parseFloat(p.observed);
      const error = Math.abs(observed - p.standard);
      const percentError = (error / (p.standard || 1)) * 100;

      if (percentError > 1.0) finalStatus = 'FAIL';
      else if (percentError > 0.5 && finalStatus !== 'FAIL') finalStatus = 'WARNING';
    });

    return finalStatus;
  };

  const currentStatus = calculateStatus();

  const handleSubmit = async (isDraft: boolean) => {
    if (!machine) return;
    setSubmitting(true);

    const observedValues: Record<string, number> = {};
    const standardValues: Record<string, number> = {};
    const errors: Record<string, number> = {};

    points.forEach(p => {
      observedValues[p.label] = parseFloat(p.observed);
      standardValues[p.label] = p.standard;
      errors[p.label] = parseFloat(p.observed) - p.standard;
    });

    const record: Partial<CalibrationRecord> = {
      recordId: `REC-${Date.now()}`,
      machineId: machine.id,
      date: new Date().toISOString(),
      observedValues,
      standardValues,
      errors,
      status: currentStatus,
      temperature: temp,
      humidity: humidity,
      observationText: notes,
      createdBy: user.uid,
      isVerified: false,
      createdAt: new Date().toISOString(),
    };

    try {
      const recordRef = await addDoc(collection(db, 'calibration_records'), record);
      
      // Create Audit Log
      const auditLog: Partial<AuditLog> = {
        action: isDraft ? 'CALIBRATION_DRAFT' : 'CALIBRATION_SUBMIT',
        entityId: recordRef.id,
        entityType: 'CalibrationRecord',
        userId: user.uid,
        details: `Calibration ${isDraft ? 'drafted' : 'submitted'} for machine ${machine.machineId}`,
        timestamp: new Date().toISOString(),
      };
      await addDoc(collection(db, 'audit_logs'), auditLog);

      // Update machine status if not draft
      if (!isDraft) {
        await updateDoc(doc(db, 'machines', machine.id), {
          status: currentStatus,
          lastCalibrationDate: new Date().toISOString(),
          nextCalibrationDate: addYears(new Date(), 1).toISOString(),
        });
      }

      setView('dashboard');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'calibration_records');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !machine) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="pb-32">
      {/* TopAppBar */}
      <nav className="fixed top-0 w-full z-50 flex items-center justify-between px-6 py-4 bg-white/80 backdrop-blur-xl border-b border-slate-200">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('machines')} className="text-primary hover:bg-primary/10 p-2 rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-sans text-xl font-bold tracking-tighter text-slate-900 font-headline">Calseva Precision</h1>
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
            <div className="flex items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                machine.status === 'OK' ? 'bg-emerald-100 text-emerald-700' : 
                machine.status === 'WARNING' ? 'bg-amber-100 text-amber-700' : 
                'bg-rose-100 text-rose-700'
              }`}>
                Status: {machine.status}
              </span>
              <span className="text-slate-500 text-xs tracking-widest uppercase">UNIT #{machine.machineId}</span>
            </div>
            <h1 className="text-4xl font-extrabold font-headline tracking-tight text-slate-900">{machine.name} Calibration</h1>
            <p className="text-slate-500">{machine.location}</p>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl flex items-center gap-8 shadow-sm">
            <div className="text-center">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Last Sync</p>
              <p className="text-sm font-bold font-headline">{format(new Date(), 'HH:mm aa')}</p>
            </div>
            <div className="h-8 w-px bg-slate-200"></div>
            <div className="text-center">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Operator</p>
              <p className="text-sm font-bold font-headline">{user.name}</p>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* General Metadata */}
          <section className="md:col-span-8 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 mb-6">
              <Info className="w-4 h-4 text-primary" />
              <h2 className="font-semibold text-sm uppercase tracking-widest text-slate-500">General Metadata</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-500 px-1">Calibration Date</label>
                <input className="w-full bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-primary/20 text-sm py-3" type="date" defaultValue={format(new Date(), 'yyyy-MM-dd')} />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-500 px-1">Next Due (Auto-calculated)</label>
                <input className="w-full bg-slate-100 border-none rounded-lg text-sm py-3 text-slate-500" readonly type="text" value={format(addYears(new Date(), 1), 'yyyy-MM-dd')} />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-500 px-1">Instrument Condition</label>
                <select className="w-full bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-primary/20 text-sm py-3">
                  <option>Good - As Found</option>
                  <option>Damaged</option>
                  <option>Repaired</option>
                  <option>Out of Tolerance</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-500 px-1">Verification Location</label>
                <input className="w-full bg-slate-100 border-none rounded-lg text-sm py-3 text-slate-500" readonly type="text" value={machine.location} />
              </div>
            </div>
          </section>

          {/* Ambient Logic */}
          <section className="md:col-span-4 bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-6">
                <Thermometer className="w-4 h-4 text-primary" />
                <h2 className="font-semibold text-sm uppercase tracking-widest text-slate-500">Ambient Logic</h2>
              </div>
              <div className="space-y-6">
                <div className="flex items-center justify-between group">
                  <span className="text-sm font-medium">Temperature (°C)</span>
                  <div className="flex items-center gap-2">
                    <input 
                      className="w-20 text-right bg-slate-50 border-none rounded-lg font-bold text-lg py-2 focus:ring-primary" 
                      type="number" 
                      value={temp}
                      onChange={(e) => setTemp(parseFloat(e.target.value))}
                    />
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                  </div>
                </div>
                <div className="flex items-center justify-between group">
                  <span className="text-sm font-medium">Humidity (%RH)</span>
                  <div className="flex items-center gap-2">
                    <input 
                      className="w-20 text-right bg-slate-50 border-none rounded-lg font-bold text-lg py-2 focus:ring-primary" 
                      type="number" 
                      value={humidity}
                      onChange={(e) => setHumidity(parseFloat(e.target.value))}
                    />
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 text-[10px] font-bold text-slate-400 uppercase">
              Stable Environment Detected
            </div>
          </section>

          {/* Observation Matrix */}
          <section className="md:col-span-12 bg-white rounded-xl shadow-sm overflow-hidden border border-slate-100">
            <div className="p-6 flex items-center justify-between border-b border-slate-50">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                <h2 className="font-semibold text-sm uppercase tracking-widest text-slate-500">Observation Matrix</h2>
              </div>
              <button className="flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all active:scale-95">
                <Plus className="w-4 h-4" /> Add Row
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Point</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Standard (STD)</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Unit Under Cal (UUC)</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Deviation</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-slate-400">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {points.map((p, idx) => {
                    const observed = parseFloat(p.observed);
                    const deviation = observed - p.standard;
                    const percentError = (Math.abs(deviation) / (p.standard || 1)) * 100;
                    const status = percentError > 1.0 ? 'FAIL' : percentError > 0.5 ? 'WARN' : 'PASS';

                    return (
                      <tr key={p.id} className="group hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 font-bold text-sm">{p.label}</td>
                        <td className="px-6 py-4 text-sm">{p.standard.toFixed(3)}</td>
                        <td className="px-6 py-4">
                          <input 
                            className="w-24 bg-slate-50 border-none rounded-md text-sm font-bold" 
                            type="number" 
                            value={p.observed}
                            onChange={(e) => {
                              const newPoints = [...points];
                              newPoints[idx].observed = e.target.value;
                              setPoints(newPoints);
                            }}
                          />
                        </td>
                        <td className={`px-6 py-4 text-sm font-bold ${status === 'FAIL' ? 'text-rose-600' : status === 'WARN' ? 'text-amber-600' : 'text-emerald-600'}`}>
                          {deviation > 0 ? '+' : ''}{deviation.toFixed(3)}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold ${
                            status === 'PASS' ? 'bg-emerald-100 text-emerald-700' : 
                            status === 'WARN' ? 'bg-amber-100 text-amber-700' : 
                            'bg-rose-100 text-rose-700'
                          }`}>
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Master Instrument & Observations */}
          <section className="md:col-span-6 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-2 mb-6">
              <Hammer className="w-4 h-4 text-primary" />
              <h2 className="font-semibold text-sm uppercase tracking-widest text-slate-500">Master Instrument</h2>
            </div>
            <div className="space-y-4">
              <select className="w-full bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-primary/20 text-sm py-4">
                <option>Fluke 729 Automatic Pressure Calibrator</option>
                <option>Druck DPI 611 Handheld</option>
                <option>Rosemount 3051S High Precision</option>
              </select>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 px-4 py-3 rounded-lg">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Serial Number</span>
                  <span className="text-sm font-bold">FLU-0092-B</span>
                </div>
                <div className="bg-slate-50 px-4 py-3 rounded-lg border-l-4 border-emerald-500">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Validity</span>
                  <span className="text-sm font-bold">Valid until Oct 2024</span>
                </div>
              </div>
            </div>
          </section>

          <section className="md:col-span-6 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                <h2 className="font-semibold text-sm uppercase tracking-widest text-slate-500">Observations</h2>
              </div>
              <button className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-colors">
                <Mic className="w-4 h-4" />
              </button>
            </div>
            <textarea 
              className="w-full h-32 bg-slate-50 border-none rounded-lg focus:ring-2 focus:ring-primary/20 text-sm resize-none p-4" 
              placeholder="Enter notes or voice input for findings..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            ></textarea>
          </section>
        </div>

        {/* Submission Panel */}
        <section className={`mt-8 rounded-2xl p-8 flex flex-col md:flex-row items-center gap-8 border ${
          currentStatus === 'OK' ? 'bg-emerald-50 border-emerald-100' : 
          currentStatus === 'WARNING' ? 'bg-amber-50 border-amber-100' : 
          'bg-rose-50 border-rose-100'
        }`}>
          <div className="flex-1 flex items-center gap-6">
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
              currentStatus === 'OK' ? 'bg-emerald-100 text-emerald-600' : 
              currentStatus === 'WARNING' ? 'bg-amber-100 text-amber-600' : 
              'bg-rose-100 text-rose-600'
            }`}>
              {currentStatus === 'OK' ? <CheckCircle className="w-8 h-8" /> : currentStatus === 'WARNING' ? <AlertTriangle className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">
                {currentStatus === 'OK' ? 'Verification Passed' : currentStatus === 'WARNING' ? 'Verification Warning' : 'Verification Failed'}
              </h3>
              <p className="text-sm text-slate-500">
                {currentStatus === 'OK' ? 'All points within operational tolerance.' : 
                 currentStatus === 'WARNING' ? 'Minor deviation detected. Monitor closely.' : 
                 'Max deviation exceeded. Adjustments required.'}
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
            <button 
              onClick={() => handleSubmit(true)}
              disabled={submitting}
              className="px-8 py-4 bg-white text-slate-600 font-bold rounded-lg hover:bg-slate-50 transition-all shadow-sm"
            >
              SAVE DRAFT
            </button>
            <button 
              onClick={() => handleSubmit(false)}
              disabled={submitting}
              className="px-10 py-4 bg-slate-800 text-white font-bold rounded-lg shadow-lg active:scale-95 transition-all"
            >
              {submitting ? 'SUBMITTING...' : 'SUBMIT FINAL'}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
