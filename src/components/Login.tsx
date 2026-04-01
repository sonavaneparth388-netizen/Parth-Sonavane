import React, { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { User, Role } from '../types';
import { OperationType, handleFirestoreError } from '../lib/utils';
import { Factory, LogIn } from 'lucide-react';

interface Props {
  onLoginSuccess: (user: User) => void;
}

export default function Login({ onLoginSuccess }: Props) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('Technician');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegistering) {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const firebaseUser = userCredential.user;
        await updateProfile(firebaseUser, { displayName: name });
        
        const newUser: User = {
          uid: firebaseUser.uid,
          name,
          email,
          role,
          createdAt: new Date().toISOString(),
        };
        
        await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
        onLoginSuccess(newUser);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        // App.tsx will handle the state update via onAuthStateChanged
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const firebaseUser = result.user;
      
      // Check if user exists in Firestore, if not create with default role
      // This is handled in App.tsx's onAuthStateChanged for simplicity
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-xl shadow-lg bg-surface-container-lowest border border-outline-variant/15">
        {/* Left Side: Visual Branding */}
        <section className="hidden lg:flex lg:col-span-5 relative bg-primary p-12 flex-col justify-between overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-cover bg-center" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=2000')" }}></div>
          <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary-dim opacity-80"></div>
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-8">
              <Factory className="w-10 h-10 text-white" />
              <h1 className="text-3xl font-extrabold tracking-tighter text-white uppercase">Calseva</h1>
            </div>
            <h2 className="text-4xl font-bold text-white leading-tight mb-4">
              Precision Engineering, <br />Unified Control.
            </h2>
            <div className="w-12 h-1 bg-tertiary-fixed"></div>
          </div>
          
          <div className="relative z-10">
            <p className="text-primary-fixed/80 font-label text-xs tracking-widest uppercase mb-2">System Status</p>
            <div className="flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-secondary-fixed animate-pulse"></span>
              <span className="text-white font-medium">All Nodes Operational</span>
            </div>
          </div>
        </section>

        {/* Right Side: Form */}
        <section className="col-span-1 lg:col-span-7 p-8 md:p-16 flex flex-col justify-center">
          <div className="max-w-md mx-auto w-full">
            <header className="mb-10">
              <h2 className="text-3xl font-bold text-on-surface tracking-tight mb-2">
                {isRegistering ? 'Create Account' : 'Operator Login'}
              </h2>
              <p className="text-on-surface-variant font-body">
                {isRegistering ? 'Enter your credentials to register for the platform.' : 'Authenticate to access machine controls and audit logs.'}
              </p>
            </header>

            <form onSubmit={handleAuth} className="space-y-6">
              {isRegistering && (
                <div className="space-y-2">
                  <label className="text-xs font-semibold tracking-wide text-on-surface-variant uppercase block">Full Name</label>
                  <input
                    className="w-full bg-surface-container-highest border-none rounded-lg h-14 px-4 focus:ring-2 focus:ring-primary text-on-surface"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    required
                  />
                </div>
              )}

              <div className="space-y-2">
                <label className="text-xs font-semibold tracking-wide text-on-surface-variant uppercase block">Email or Employee ID</label>
                <input
                  className="w-full bg-surface-container-highest border-none rounded-lg h-14 px-4 focus:ring-2 focus:ring-primary text-on-surface"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="j.doe@company.com"
                  required
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold tracking-wide text-on-surface-variant uppercase block">Password</label>
                  {!isRegistering && <a href="#" className="text-xs font-semibold text-primary hover:underline">Forgot Password?</a>}
                </div>
                <input
                  className="w-full bg-surface-container-highest border-none rounded-lg h-14 px-4 focus:ring-2 focus:ring-primary text-on-surface"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                />
              </div>

              {isRegistering && (
                <div className="space-y-2">
                  <label className="text-xs font-semibold tracking-wide text-on-surface-variant uppercase block">Select Access Role</label>
                  <div className="flex gap-3">
                    {(['Technician', 'Auditor', 'Admin'] as Role[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className={`flex-1 h-12 rounded-lg border transition-all text-sm font-semibold ${
                          role === r ? 'bg-primary text-on-primary border-primary' : 'bg-surface-container-low text-on-surface-variant border-outline-variant/30'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && <p className="text-error text-sm font-medium">{error}</p>}

              <button
                disabled={loading}
                className="w-full h-16 bg-gradient-to-r from-primary to-primary-dim text-on-primary font-bold text-lg rounded-lg shadow-lg active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
                type="submit"
              >
                {loading ? 'Processing...' : isRegistering ? 'Register' : 'Secure Login'}
                <LogIn className="w-6 h-6" />
              </button>
            </form>

            <div className="mt-6">
              <button
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full h-14 bg-surface-container-highest text-on-surface font-bold rounded-lg flex items-center justify-center gap-3 hover:bg-surface-container-high transition-colors"
              >
                <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
                Sign in with Google
              </button>
            </div>

            <footer className="mt-10 text-center">
              <p className="text-on-surface-variant text-sm">
                {isRegistering ? 'Already have an account?' : "Don't have an account?"}
                <button
                  onClick={() => setIsRegistering(!isRegistering)}
                  className="text-primary font-bold hover:underline ml-1"
                >
                  {isRegistering ? 'Switch to Login' : 'Register Now'}
                </button>
              </p>
            </footer>
          </div>
        </section>
      </div>
    </div>
  );
}
