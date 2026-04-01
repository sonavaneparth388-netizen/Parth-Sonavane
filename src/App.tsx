import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection, query, orderBy, limit } from 'firebase/firestore';
import { auth, db } from './firebase';
import { User, Role, Machine, CalibrationRecord } from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OperationType, handleFirestoreError } from './lib/utils';

// Components
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import MachinesList from './components/MachinesList';
import AddMachine from './components/AddMachine';
import CalibrationSheet from './components/CalibrationSheet';
import History from './components/History';
import Scanner from './components/Scanner';

type View = 'dashboard' | 'machines' | 'add-machine' | 'calibration' | 'history' | 'scanner';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        try {
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) {
            setUser(userDoc.data() as User);
          } else {
            // This should be handled during registration, but as a fallback:
            const newUser: User = {
              uid: firebaseUser.uid,
              name: firebaseUser.displayName || 'New User',
              email: firebaseUser.email || '',
              role: 'Technician', // Default role
              createdAt: new Date().toISOString(),
            };
            await setDoc(userDocRef, newUser);
            setUser(newUser);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSetView = (view: View, machineId?: string) => {
    if (machineId) setSelectedMachineId(machineId);
    setCurrentView(view);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-on-surface-variant font-medium">Initializing CALSEVA...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login onLoginSuccess={(u) => setUser(u)} />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard setView={handleSetView} user={user} />;
      case 'machines':
        return <MachinesList setView={handleSetView} user={user} />;
      case 'add-machine':
        return <AddMachine setView={handleSetView} user={user} />;
      case 'calibration':
        return <CalibrationSheet machineId={selectedMachineId} setView={handleSetView} user={user} />;
      case 'history':
        return <History setView={handleSetView} user={user} />;
      case 'scanner':
        return <Scanner setView={handleSetView} setMachineId={setSelectedMachineId} user={user} />;
      default:
        return <Dashboard setView={handleSetView} user={user} />;
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-surface text-on-surface font-body">
        {renderView()}
      </div>
    </ErrorBoundary>
  );
}
