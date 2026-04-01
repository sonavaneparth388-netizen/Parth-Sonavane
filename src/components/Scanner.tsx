import React, { useState, useEffect } from 'react';
import { Scanner as QRScanner } from '@yudiel/react-qr-scanner';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Machine, User } from '../types';
import { OperationType, handleFirestoreError } from '../lib/utils';
import { ArrowLeft, AlertCircle, Zap, RefreshCw } from 'lucide-react';

interface Props {
  setView: (view: any) => void;
  setMachineId: (id: string) => void;
  user: User;
}

export default function Scanner({ setView, setMachineId, user }: Props) {
  const [scanning, setScanning] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleScan = async (result: any) => {
    if (!result || !scanning) return;
    
    const qrId = result[0]?.rawValue;
    if (!qrId) return;

    setScanning(false);
    setLoading(true);
    setError(null);

    try {
      const q = query(collection(db, 'machines'), where('machineId', '==', qrId));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const machineDoc = querySnapshot.docs[0];
        setMachineId(machineDoc.id);
        setView('calibration');
      } else {
        setError(`Machine with ID ${qrId} not found in database.`);
        setScanning(true);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'machines');
      setError('Error searching for machine. Please try again.');
      setScanning(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      {/* TopAppBar */}
      <nav className="fixed top-0 w-full z-50 flex items-center justify-between px-6 py-4 bg-slate-900/80 backdrop-blur-xl border-b border-slate-800">
        <div className="flex items-center gap-3">
          <button onClick={() => setView('dashboard')} className="text-white hover:bg-white/10 p-2 rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-sans text-xl font-bold tracking-tighter text-white font-headline">Calseva Vision</h1>
        </div>
        <div className="flex items-center gap-6">
          <div className="w-10 h-10 rounded-full bg-slate-800 overflow-hidden border-2 border-primary/20">
            <img className="w-full h-full object-cover" src={`https://ui-avatars.com/api/?name=${user.name}&background=random`} alt="User" />
          </div>
        </div>
      </nav>

      <main className="flex-1 flex flex-col items-center justify-center p-6 pt-24">
        <div className="relative w-full max-w-md aspect-square rounded-3xl overflow-hidden shadow-2xl border-4 border-slate-800 bg-black">
          {scanning && (
            <QRScanner
              onScan={handleScan}
              onError={(err: any) => setError(err.message)}
              styles={{
                container: { width: '100%', height: '100%' },
                video: { width: '100%', height: '100%', objectFit: 'cover' }
              }}
            />
          )}
          
          {/* Scanning Overlay */}
          <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
            <div className="w-64 h-64 border-2 border-primary/50 rounded-3xl relative">
              <div className="absolute -top-1 -left-1 w-8 h-8 border-t-4 border-l-4 border-primary rounded-tl-xl"></div>
              <div className="absolute -top-1 -right-1 w-8 h-8 border-t-4 border-r-4 border-primary rounded-tr-xl"></div>
              <div className="absolute -bottom-1 -left-1 w-8 h-8 border-b-4 border-l-4 border-primary rounded-bl-xl"></div>
              <div className="absolute -bottom-1 -right-1 w-8 h-8 border-b-4 border-r-4 border-primary rounded-br-xl"></div>
              
              {/* Scanning Line */}
              <div className="absolute top-0 left-0 w-full h-1 bg-primary/50 shadow-[0_0_15px_rgba(242,125,38,0.8)] animate-scan"></div>
            </div>
          </div>

          {loading && (
            <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              <p className="text-white font-bold tracking-widest uppercase text-xs">Identifying Asset...</p>
            </div>
          )}
        </div>

        <div className="mt-12 text-center space-y-4 max-w-xs">
          <h2 className="text-2xl font-extrabold text-white font-headline tracking-tight">Scan Machine QR</h2>
          <p className="text-slate-400 text-sm">Align the asset's QR code within the frame to automatically load calibration data.</p>
          
          {error && (
            <div className="mt-6 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-3 text-rose-400 text-sm">
              <AlertCircle className="w-5 h-5" />
              <p className="text-left">{error}</p>
            </div>
          )}
        </div>

        <div className="mt-auto pb-12 flex gap-4">
          <button className="w-14 h-14 rounded-full bg-slate-800 text-white flex items-center justify-center hover:bg-slate-700 transition-colors">
            <Zap className="w-6 h-6" />
          </button>
          <button className="w-14 h-14 rounded-full bg-slate-800 text-white flex items-center justify-center hover:bg-slate-700 transition-colors">
            <RefreshCw className="w-6 h-6" />
          </button>
        </div>
      </main>

      <style>{`
        @keyframes scan {
          0% { top: 0; }
          100% { top: 100%; }
        }
        .animate-scan {
          animation: scan 2s linear infinite;
        }
      `}</style>
    </div>
  );
}
