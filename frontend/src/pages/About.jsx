import React from 'react';
import { Heart, ShieldCheck, Sun } from 'lucide-react';

const About = () => {
  return (
    <div className="mx-auto max-w-4xl px-6 py-16 lg:py-24 text-center">
      <div className="mb-10 inline-flex items-center justify-center p-4 bg-gradient-to-br from-rose-200 to-amber-200 rounded-full shadow-[0_0_30px_rgba(251,146,60,0.4)]">
        <Sun className="w-12 h-12 text-rose-600" />
      </div>
      
      <h1 className="text-4xl font-bold tracking-tight text-slate-800 sm:text-5xl mb-8">
        About LumiAuth
      </h1>
      
      <div className="prose prose-lg mx-auto text-slate-600 leading-relaxed mb-16">
        <p className="mb-6">
          LumiAuth was born from a simple idea: <strong>security doesn't have to be cold and clinical</strong>. We believe that authentication should feel welcoming, warm, and seamless, while maintaining the highest standards of data protection under the hood.
        </p>
        <p>
          By combining pastel, glowing aesthetics with a robust zero-trust architecture, we've created a login experience that users will actually enjoy interacting with. Say goodbye to sterile forms and hello to a warmer web.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-6 text-left">
        <div className="p-8 rounded-3xl bg-white/70 backdrop-blur-sm border border-rose-100 shadow-sm">
          <Heart className="w-8 h-8 text-rose-500 mb-4" />
          <h3 className="text-xl font-semibold text-slate-800 mb-2">Design Philosophy</h3>
          <p className="text-slate-600">Soft colors, glowing elements, and micro-animations create a sense of comfort and delight.</p>
        </div>
        <div className="p-8 rounded-3xl bg-white/70 backdrop-blur-sm border border-amber-100 shadow-sm">
          <ShieldCheck className="w-8 h-8 text-amber-500 mb-4" />
          <h3 className="text-xl font-semibold text-slate-800 mb-2">Security Promise</h3>
          <p className="text-slate-600">While our exterior is soft, our interior is fortified with state-of-the-art encryption and monitoring.</p>
        </div>
      </div>
    </div>
  );
};

export default About;
