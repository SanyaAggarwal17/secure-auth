import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Shield, Sparkles, LayoutGrid, Info } from 'lucide-react';

const Layout = () => {
  const location = useLocation();

  const navItems = [
    { name: 'Home', path: '/', icon: Sparkles },
    { name: 'Features', path: '/features', icon: LayoutGrid },
    { name: 'About', path: '/about', icon: Info },
    { name: 'Login', path: '/login', icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-rose-50 to-amber-50 text-slate-800 font-sans selection:bg-orange-200">
      {/* Pastel glowing background elements */}
      <div className="absolute top-0 -left-4 w-72 h-72 bg-rose-300 rounded-full mix-blend-multiply filter blur-[100px] opacity-40 animate-blob" />
      <div className="absolute top-0 -right-4 w-72 h-72 bg-amber-300 rounded-full mix-blend-multiply filter blur-[100px] opacity-40 animate-blob animation-delay-2000" />
      <div className="absolute -bottom-8 left-20 w-72 h-72 bg-orange-300 rounded-full mix-blend-multiply filter blur-[100px] opacity-40 animate-blob animation-delay-4000" />
      
      <div className="relative flex flex-col min-h-screen z-10 backdrop-blur-[2px]">
        {/* Navigation */}
        <header className="sticky top-0 z-50 w-full border-b border-white/40 bg-white/60 backdrop-blur-md shadow-[0_4px_30px_rgba(0,0,0,0.03)]">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 lg:px-10">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="p-2 bg-gradient-to-tr from-rose-200 to-amber-200 rounded-xl shadow-[0_0_15px_rgba(251,146,60,0.4)] group-hover:shadow-[0_0_25px_rgba(251,146,60,0.6)] transition-all duration-300">
                <Shield className="w-5 h-5 text-rose-600" />
              </div>
              <span className="text-xl font-semibold tracking-tight bg-gradient-to-r from-rose-600 to-amber-600 bg-clip-text text-transparent">
                LumiAuth
              </span>
            </Link>
            
            <nav className="flex items-center gap-1 sm:gap-6">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
                      isActive 
                        ? 'bg-white shadow-[0_0_15px_rgba(251,146,60,0.15)] text-rose-600' 
                        : 'text-slate-600 hover:text-rose-500 hover:bg-white/40'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="hidden sm:block">{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full relative">
          <Outlet />
        </main>

        {/* Footer */}
        <footer className="w-full border-t border-white/40 bg-white/40 backdrop-blur-md py-6 mt-12">
          <div className="mx-auto max-w-6xl px-6 lg:px-10 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-sm text-slate-500">
              © {new Date().getFullYear()} LumiAuth. Pastel & warming design.
            </p>
            <div className="flex gap-4 text-sm text-slate-500">
              <Link to="/" className="hover:text-rose-500 transition-colors">Privacy</Link>
              <Link to="/" className="hover:text-rose-500 transition-colors">Terms</Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default Layout;
