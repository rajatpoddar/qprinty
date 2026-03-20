"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { LayoutDashboard, Store, Users, Settings, LogOut, Printer } from "lucide-react";
import Link from "next/link";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [secret, setSecret] = useState("");
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Check if logged in on mount
    const token = localStorage.getItem("ezprint_admin_token");
    if (token) {
      setIsAuthenticated(true);
    } else {
      setIsAuthenticated(false);
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (secret === "poddar-super-secret-2026") {
      localStorage.setItem("ezprint_admin_token", secret);
      setIsAuthenticated(true);
    } else {
      alert("Invalid Super Admin Secret");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("ezprint_admin_token");
    setIsAuthenticated(false);
    router.push("/admin");
  };

  // Hydration state
  if (isAuthenticated === null) return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">Loading...</div>;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 selection:bg-indigo-500 selection:text-white">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-2xl mx-auto flex items-center justify-center shadow-lg shadow-indigo-500/30 mb-6">
            <Printer className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-extrabold text-white">ezPrint Super Admin</h2>
          <p className="mt-2 text-sm text-slate-400">Restricted Access. Founder eyes only.</p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-slate-900 py-8 px-4 shadow-2xl sm:rounded-2xl sm:px-10 border border-slate-800">
            <form className="space-y-6" onSubmit={handleLogin}>
              <div>
                <label htmlFor="secret" className="block text-sm font-medium text-slate-300">
                  Admin Master Secret
                </label>
                <div className="mt-1">
                  <input
                    id="secret"
                    type="password"
                    required
                    value={secret}
                    onChange={(e) => setSecret(e.target.value)}
                    className="appearance-none block w-full px-3 py-3 border border-slate-700 rounded-xl shadow-sm placeholder-slate-500 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 bg-slate-800 text-white sm:text-sm transition-colors"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-slate-900 transition-colors"
                >
                  Authenticate
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-slate-900 text-white flex flex-col hidden md:flex border-r border-slate-800">
        <div className="h-16 flex items-center px-6 border-b border-slate-800">
          <Printer className="w-6 h-6 text-indigo-400 mr-2" />
          <span className="font-bold text-lg tracking-wide">ezPrint SaaS</span>
        </div>
        
        <nav className="flex-1 px-4 py-6 text-slate-300 space-y-2">
          <Link 
            href="/admin" 
            className={`flex items-center px-4 py-3 rounded-xl transition-colors ${pathname === '/admin' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'}`}
          >
            <LayoutDashboard className="w-5 h-5 mr-3" />
            Overview
          </Link>
          <Link 
            href="/admin/cafes" 
            className={`flex items-center px-4 py-3 rounded-xl transition-colors ${pathname === '/admin/cafes' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'}`}
          >
            <Store className="w-5 h-5 mr-3" />
            Cafe Installations
          </Link>
          <Link 
            href="#" 
            className="flex items-center px-4 py-3 rounded-xl transition-colors hover:bg-slate-800 opacity-50 cursor-not-allowed"
          >
            <Users className="w-5 h-5 mr-3" />
            Users (Coming Soon)
          </Link>
          <Link 
            href="#" 
            className="flex items-center px-4 py-3 rounded-xl transition-colors hover:bg-slate-800 opacity-50 cursor-not-allowed"
          >
            <Settings className="w-5 h-5 mr-3" />
            Global Settings
          </Link>
        </nav>
        
        <div className="p-4 border-t border-slate-800">
          <button 
            onClick={handleLogout}
            className="flex items-center w-full px-4 py-3 text-red-400 hover:bg-red-400/10 rounded-xl transition-colors"
          >
            <LogOut className="w-5 h-5 mr-3" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Nav */}
        <div className="md:hidden h-16 bg-slate-900 text-white flex items-center justify-between px-4">
          <div className="flex items-center">
            <Printer className="w-6 h-6 text-indigo-400 mr-2" />
            <span className="font-bold">ezPrint Admin</span>
          </div>
          <button onClick={handleLogout} className="text-slate-400"><LogOut className="w-5 h-5" /></button>
        </div>
        
        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
