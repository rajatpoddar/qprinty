"use client";

import { useEffect, useState } from "react";
import { Store, ShieldAlert, CheckCircle2, MoreVertical, Power } from "lucide-react";

export default function CafesDirectory() {
  const [cafes, setCafes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

  const fetchCafes = async () => {
    try {
      const token = localStorage.getItem("ezprint_admin_token");
      const res = await fetch(`${API_URL}/admin/cafes`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      const json = await res.json();
      if (json.success) setCafes(json.cafes);
    } catch (err) {
      console.error("Failed to fetch cafes", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCafes();
  }, [API_URL]);

  const toggleSuspension = async (cafeId: string) => {
    if (!confirm("Are you sure you want to toggle the access for this Cafe?")) return;

    try {
      const token = localStorage.getItem("ezprint_admin_token");
      const res = await fetch(`${API_URL}/admin/cafes/${cafeId}/toggle`, {
        method: 'PUT',
        headers: { "Authorization": `Bearer ${token}` }
      });
      const json = await res.json();
      
      if (json.success) {
        // Update local state instantly
        setCafes(prev => prev.map(c => 
          c.cafeId === cafeId ? { ...c, isActive: !c.isActive } : c
        ));
        alert(json.message);
      } else {
        alert("Failed to toggle cafe: " + json.error);
      }
    } catch (err) {
      console.error(err);
      alert("Error dropping request");
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-500 font-medium">Loading network nodes...</div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center">
             <Store className="w-8 h-8 text-indigo-600 mr-3" />
             Cafe Directory
          </h1>
          <p className="text-slate-500 text-sm mt-1">Manage global access controls and view tenant information.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50">
              <tr>
                <th scope="col" className="px-6 py-4 left-0 sticky bg-slate-50 z-10 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Cafe Details</th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Prints</th>
                <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Pricing Settings</th>
                <th scope="col" className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {cafes.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">No cafes registered globally yet.</td>
                </tr>
              )}
              {cafes.map((cafe) => (
                <tr key={cafe._id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4 whitespace-nowrap left-0 sticky bg-white group-hover:bg-slate-50 z-10 transition-colors">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-white shadow-sm ${cafe.isActive ? 'bg-gradient-to-br from-indigo-500 to-purple-600' : 'bg-slate-400'}`}>
                          {cafe.name?.charAt(0).toUpperCase() || 'C'}
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-bold text-slate-900">{cafe.name}</div>
                        <div className="text-sm text-slate-500">ID: {cafe.cafeId.slice(0, 8)} • Owner: {cafe.ownerName || 'N/A'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {cafe.isActive ? (
                      <span className="px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full bg-emerald-100 text-emerald-700 items-center">
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Active
                      </span>
                    ) : (
                      <span className="px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full bg-red-100 text-red-700 items-center">
                        <ShieldAlert className="w-3.5 h-3.5 mr-1" /> Suspended
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 font-bold">
                    {cafe.totalPrints} 
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                     <span className="mr-3">B/W: <strong className="text-slate-800">₹{cafe.priceBW || 2}</strong></span>
                     <span>Color: <strong className="text-slate-800">₹{cafe.priceColor || 10}</strong></span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                     <button
                        onClick={() => toggleSuspension(cafe.cafeId)}
                        className={`inline-flex items-center justify-center px-4 py-2 border border-transparent shadow-sm text-xs font-bold rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all w-28 ${
                          cafe.isActive 
                            ? 'bg-red-50 text-red-700 hover:bg-red-100 border-red-200 focus:ring-red-500' 
                            : 'bg-emerald-600 text-white hover:bg-emerald-700 focus:ring-emerald-500'
                        }`}
                     >
                        <Power className="w-3.5 h-3.5 mr-1.5" />
                        {cafe.isActive ? 'Suspend' : 'Activate'}
                     </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
