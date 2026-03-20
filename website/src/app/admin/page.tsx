"use client";

import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Activity, Building2, Store } from "lucide-react";

export default function AdminOverview() {
  const [data, setData] = useState<{ stats: any, trends: any[] } | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Update this depending on your active API backend (Docker or Localhost)
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("ezprint_admin_token");
        const res = await fetch(`${API_URL}/admin/stats`, {
          headers: {
            "Authorization": `Bearer ${token}`
          }
        });
        const json = await res.json();
        
        if (json.success) {
          setData(json);
        }
      } catch (err) {
        console.error("Failed to fetch admin stats", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchStats();
  }, [API_URL]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Activity className="w-8 h-8 text-indigo-500 animate-spin" />
        <span className="ml-3 font-medium text-slate-500">Loading system metrics...</span>
      </div>
    );
  }

  const { stats, trends } = data || { stats: { totalCafes: 0, activeCafes: 0, totalJobsProcessed: 0 }, trends: [] };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-center sm:mb-8 mb-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">System Overview</h1>
        <div className="px-4 py-2 bg-emerald-100 text-emerald-800 rounded-full text-xs sm:text-sm font-bold shadow-sm border border-emerald-200 uppercase tracking-widest flex items-center">
          <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse"></span>
          Operational
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-start justify-between group hover:shadow-md transition-shadow">
          <div>
            <p className="text-sm font-medium text-slate-500 tracking-wide uppercase mb-1">Total Cafes</p>
            <h3 className="text-3xl font-extrabold text-slate-900">{stats.totalCafes}</h3>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-300">
            <Building2 className="w-6 h-6" />
          </div>
        </div>
        
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-start justify-between group hover:shadow-md transition-shadow">
          <div>
            <p className="text-sm font-medium text-slate-500 tracking-wide uppercase mb-1">Active Today</p>
            <h3 className="text-3xl font-extrabold text-emerald-600">{stats.activeCafes}</h3>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-300">
             <Store className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-start justify-between group hover:shadow-md transition-shadow">
          <div>
            <p className="text-sm font-medium text-slate-500 tracking-wide uppercase mb-1">System Jobs</p>
            <h3 className="text-3xl font-extrabold text-slate-900">{stats.totalJobsProcessed}</h3>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl group-hover:bg-purple-600 group-hover:text-white transition-colors duration-300">
             <Activity className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Charts Box */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 lg:p-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-slate-900">30-Day Total Print Volume</h2>
          <p className="text-slate-500 text-sm mt-1">Number of files processed through ezPrint globally across all cafes.</p>
        </div>
        
        <div className="h-80 w-full rounded-xl overflow-hidden">
          {trends.length === 0 ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50 border border-dashed border-slate-300 rounded-xl text-slate-400">
               <Activity className="w-8 h-8 mb-2 opacity-50" />
               No historical data found. 
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends} margin={{ top: 5, right: 20, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fill: "#64748b", fontSize: 12 }} 
                  axisLine={false} 
                  tickLine={false} 
                  tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                />
                <YAxis 
                  tick={{ fill: "#64748b", fontSize: 12 }} 
                  axisLine={false} 
                  tickLine={false} 
                  tickFormatter={(val) => Math.floor(val).toString()}
                />
                <Tooltip 
                  cursor={{ stroke: '#818cf8', strokeWidth: 2, strokeDasharray: '4 4' }}
                  contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  labelStyle={{ fontWeight: 'bold', color: '#0f172a' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="jobs" 
                  stroke="#4f46e5" 
                  strokeWidth={4}
                  dot={{ r: 4, fill: '#4f46e5', strokeWidth: 2, stroke: 'white' }} 
                  activeDot={{ r: 8, strokeWidth: 0, fill: '#4f46e5' }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
