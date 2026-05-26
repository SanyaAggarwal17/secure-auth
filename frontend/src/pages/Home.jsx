import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Zap, Lock } from 'lucide-react';

const Home = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] px-6 py-12 text-center">
      <div className="inline-flex items-center rounded-full border border-rose-200 bg-white/60 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-rose-600 shadow-sm backdrop-blur-md mb-8">
        Welcome to a warmer web
      </div>
      
      <h1 className="text-5xl sm:text-7xl font-bold tracking-tight text-slate-800 max-w-4xl mb-6">
        Secure authentication, <br />
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-500 to-orange-500 drop-shadow-sm">
          beautifully designed.
        </span>
      </h1>
      
      <p className="mt-4 max-w-2xl text-lg sm:text-xl text-slate-600 mb-10 leading-relaxed">
        Experience a login system that feels like a warm hug. Pastel colors, glowing elements, and rock-solid security underneath.
      </p>
      
      <div className="flex flex-col sm:flex-row gap-4 mb-20">
        <Link 
          to="/login" 
          className="group relative inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 px-8 py-4 text-base font-semibold text-white shadow-[0_0_20px_rgba(244,63,94,0.4)] transition-all hover:shadow-[0_0_30px_rgba(244,63,94,0.6)] hover:-translate-y-1"
        >
          Get Started Now
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </Link>
        <Link 
          to="/features" 
          className="inline-flex items-center justify-center rounded-2xl border-2 border-white/60 bg-white/40 backdrop-blur px-8 py-4 text-base font-semibold text-slate-700 shadow-sm transition-all hover:bg-white/60 hover:-translate-y-1"
        >
          Explore Features
        </Link>
      </div>

      <div className="grid sm:grid-cols-3 gap-6 max-w-5xl w-full">
        {[
          { icon: ShieldCheck, title: "Zero Trust", desc: "Security first, without the sterile feeling." },
          { icon: Zap, title: "Lightning Fast", desc: "Optimized performance for a smooth experience." },
          { icon: Lock, title: "Data Privacy", desc: "Your information is safe and sound." }
        ].map((feature, i) => (
          <div key={i} className="flex flex-col items-center p-6 rounded-3xl bg-white/50 backdrop-blur-md border border-white/60 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-[0_4px_30px_rgba(251,146,60,0.1)] transition-all">
            <div className="p-3 bg-gradient-to-br from-rose-100 to-orange-100 rounded-2xl text-rose-500 mb-4 shadow-inner">
              <feature.icon className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-lg text-slate-800 mb-2">{feature.title}</h3>
            <p className="text-slate-600 text-sm">{feature.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Home;
