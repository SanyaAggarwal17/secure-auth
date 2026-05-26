import React from 'react';
import SignupForm from '../components/SignupForm';
import { LockKeyhole } from 'lucide-react';

const Login = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-10rem)] px-6 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex justify-center items-center w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-200 to-orange-200 shadow-[0_0_20px_rgba(251,146,60,0.3)] mb-6">
            <LockKeyhole className="w-8 h-8 text-rose-600" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-800">
            Welcome back
          </h2>
          <p className="mt-2 text-slate-500">
            Enter your details to access your secure vault.
          </p>
        </div>

        <div className="relative rounded-[2rem] border border-white/80 bg-white/70 p-6 shadow-[0_8px_40px_rgba(0,0,0,0.04)] backdrop-blur-xl sm:p-8">
          {/* Subtle glow behind the form */}
          <div className="absolute inset-0 -z-10 rounded-[2rem] shadow-[0_0_40px_rgba(251,146,60,0.1)]" />
          <SignupForm />
        </div>
      </div>
    </div>
  );
};

export default Login;
