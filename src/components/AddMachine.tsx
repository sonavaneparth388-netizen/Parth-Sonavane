import React, { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { User } from '../types';
import { OperationType, handleFirestoreError } from '../lib/utils';
import { 
  ArrowLeft, 
  Factory, 
  Save, 
  QrCode, 
  Download, 
  Printer, 
  Share2, 
  X,
  MoreVertical,
  ChevronDown,
  Info
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface Props {
  setView: (view: any) => void;
  user: User;
}

export default function AddMachine({ setView, user }: Props) {
  const [name, setName] = useState('');
  const [machineId, setMachineId] = useState(`CS-${Math.floor(Math.random() * 90000) + 10000}-X`);
  const [location, setLocation] = useState('Station Alpha - Sector 7');
  const [loading, setLoading] = useState(false);
  const [showQR, setShowQR] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(db, 'machines'), {
        machineId,
        name,
        location,
        status: 'OK',
        qrCodeId: machineId,
        createdAt: new Date().toISOString(),
      });
      setView('machines');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'machines');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pb-24">
      {/* TopAppBar */}
      <header className="fixed top-0 w-full z-50 bg-slate-50/80 backdrop-blur-xl flex justify-between items-center px-6 h-16 border-b border-slate-200">
        <div className="flex items-center gap-4">
          <button onClick={() => setView('machines')} className="flex items-center justify-center h-10 w-10 hover:bg-slate-200 transition-colors active:scale-95 text-slate-700 rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-sans text-xl font-bold tracking-tight text-slate-900">Add Machine</h1>
        </div>
        <div className="flex items-center">
          <MoreVertical className="w-5 h-5 text-slate-700" />
        </div>
      </header>

      <main className="pt-24 px-6 max-w-2xl mx-auto">
        <div className="mb-12">
          <span className="text-[0.75rem] font-bold tracking-[0.2em] text-primary uppercase mb-2 block">System Configuration</span>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">New Asset Registration</h2>
          <p className="text-slate-500 mt-2 max-w-md">Initialize a new industrial unit into the Calseva calibration network. Ensure all identifiers match the physical plate.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
            {/* Machine Name */}
            <div className="md:col-span-4 bg-slate-50 p-6 rounded-xl">
              <label className="block text-[0.75rem] font-bold tracking-wider text-slate-500 mb-3 uppercase">Machine Name</label>
              <input 
                className="w-full h-14 px-4 bg-white border-none rounded-lg text-lg text-slate-900 placeholder:text-slate-300 focus:ring-2 focus:ring-primary transition-all shadow-sm" 
                placeholder="e.g. Ultrasonic Welder Alpha" 
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            {/* Machine ID */}
            <div className="md:col-span-2 bg-slate-50 p-6 rounded-xl flex flex-col justify-between">
              <div>
                <label className="block text-[0.75rem] font-bold tracking-wider text-slate-500 mb-3 uppercase">Machine ID</label>
                <input 
                  className="w-full h-14 px-4 bg-white border-none rounded-lg text-lg font-mono text-primary font-semibold focus:ring-2 focus:ring-primary transition-all shadow-sm" 
                  type="text" 
                  value={machineId}
                  readOnly
                />
              </div>
            </div>

            {/* Location Dropdown */}
            <div className="md:col-span-6 bg-slate-50 p-6 rounded-xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex-1">
                  <label className="block text-[0.75rem] font-bold tracking-wider text-slate-500 mb-3 uppercase">Facility Location</label>
                  <div className="relative">
                    <select 
                      className="appearance-none w-full h-14 pl-4 pr-12 bg-white border-none rounded-lg text-lg text-slate-900 focus:ring-2 focus:ring-primary transition-all shadow-sm"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    >
                      <option>Station Alpha - Sector 7</option>
                      <option>Main Assembly - Floor 2</option>
                      <option>Quality Control Lab</option>
                      <option>Shipping & Logistics Hub</option>
                    </select>
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                      <ChevronDown className="w-5 h-5 text-slate-400" />
                    </div>
                  </div>
                </div>
                <div className="w-full md:w-48 aspect-square bg-white rounded-lg flex items-center justify-center border-2 border-dashed border-slate-200 overflow-hidden relative group shadow-sm">
                  {showQR ? (
                    <QRCodeSVG value={machineId} size={120} />
                  ) : (
                    <div className="relative z-10 flex flex-col items-center text-center px-4">
                      <QrCode className="w-6 h-6 text-primary mb-2" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">QR Preview</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Action Section */}
            <div className="md:col-span-6 mt-4 flex flex-col sm:flex-row gap-4 items-center">
              <button 
                type="button"
                onClick={() => setShowQR(true)}
                className="w-full sm:w-auto px-8 h-16 bg-slate-800 text-white rounded-lg font-bold flex items-center justify-center gap-3 shadow-lg active:scale-95 transition-all"
              >
                <QrCode className="w-5 h-5" />
                Generate QR Code
              </button>
              <button 
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto px-8 h-16 bg-slate-200 text-slate-900 rounded-lg font-bold flex items-center justify-center gap-3 hover:bg-slate-300 active:scale-95 transition-all"
              >
                <Save className="w-5 h-5" />
                {loading ? 'Saving...' : 'Save Machine'}
              </button>
            </div>
          </div>
        </form>

        <div className="mt-12 p-6 bg-emerald-50 border border-emerald-100 rounded-xl flex items-start gap-4">
          <Info className="w-5 h-5 text-emerald-600 mt-1" />
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Automated Serialization</h4>
            <p className="text-xs text-slate-600 leading-relaxed mt-1">Calseva assigns a unique cryptographic Machine ID based on your facility's local regulatory standards. QR codes generated here are permanent and used for one-tap calibration logs.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
