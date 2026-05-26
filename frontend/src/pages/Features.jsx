import React from 'react';
import { Star, Shield, Lock, Activity } from 'lucide-react';

const Features = () => {
  const features = [
    {
      icon: Shield,
      title: 'Adaptive lockout',
      description: 'Failed logins are counted server-side and accounts are locked after repeated abuse.',
      color: 'from-rose-400 to-rose-600',
      bg: 'bg-rose-100',
      shadow: 'shadow-[0_0_20px_rgba(244,63,94,0.3)]'
    },
    {
      icon: Activity,
      title: 'Traceable audit trail',
      description: 'Registration and sign-in events are written to MongoDB with request context for review.',
      color: 'from-orange-400 to-orange-600',
      bg: 'bg-orange-100',
      shadow: 'shadow-[0_0_20px_rgba(249,115,22,0.3)]'
    },
    {
      icon: Lock,
      title: 'Live password telemetry',
      description: 'The frontend calls the strength analysis API as users type so weak secrets are visible early.',
      color: 'from-amber-400 to-amber-600',
      bg: 'bg-amber-100',
      shadow: 'shadow-[0_0_20px_rgba(245,158,11,0.3)]'
    },
    {
      icon: Star,
      title: 'JWT Issuance',
      description: 'Secure session management with JSON Web Tokens and HTTP-only cookies.',
      color: 'from-pink-400 to-pink-600',
      bg: 'bg-pink-100',
      shadow: 'shadow-[0_0_20px_rgba(236,72,153,0.3)]'
    }
  ];

  return (
    <div className="mx-auto max-w-5xl px-6 py-16 lg:py-24">
      <div className="text-center mb-16">
        <h2 className="text-4xl font-bold tracking-tight text-slate-800 sm:text-5xl mb-4">
          Features that shine
        </h2>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto">
          We combine beautiful pastel aesthetics with robust, zero-trust security architecture.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-8">
        {features.map((feature, i) => (
          <div 
            key={i} 
            className="group relative flex flex-col p-8 rounded-[2.5rem] bg-white/60 backdrop-blur-md border border-white/80 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:bg-white/80 transition-all duration-300"
          >
            <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${feature.color} opacity-10 rounded-bl-[100px] rounded-tr-[2.5rem] -z-10`} />
            
            <div className={`w-14 h-14 rounded-2xl ${feature.bg} flex items-center justify-center mb-6 group-hover:${feature.shadow} transition-shadow duration-300`}>
              <feature.icon className={`w-7 h-7 text-transparent bg-clip-text bg-gradient-to-br ${feature.color}`} />
              {/* Fallback color if text-transparent doesn't apply to lucide svg strokes */}
              <feature.icon className="w-7 h-7 absolute text-slate-700 opacity-60 mix-blend-overlay" />
            </div>
            
            <h3 className="text-2xl font-semibold text-slate-800 mb-3">{feature.title}</h3>
            <p className="text-slate-600 leading-relaxed text-lg">
              {feature.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Features;
