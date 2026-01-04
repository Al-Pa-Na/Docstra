import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ArrowRight, RefreshCw, CheckCircle, History, List } from 'lucide-react';

const NurseDashboard = () => {
  const [view, setView] = useState('queue'); // 'queue' or 'history'
  const [pending, setPending] = useState([]);
  const [history, setHistory] = useState([]);
  const [selections, setSelections] = useState({}); 

  const fetchData = async () => {
    try {
      const pRes = await axios.get('http://127.0.0.1:8000/nurse/pending');
      setPending(pRes.data);
      
      const hRes = await axios.get('http://127.0.0.1:8000/nurse/history');
      setHistory(hRes.data);
    } catch (err) {
      console.error("Error fetching data:", err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAssign = async (aptId, aiDept) => {
    const finalDept = selections[aptId] || aiDept;
    try {
      await axios.post('http://127.0.0.1:8000/nurse/assign', {
        appointment_id: aptId,
        department: finalDept
      });
      alert(`✅ Patient assigned to ${finalDept}`);
      fetchData(); 
    } catch (err) {
      alert("Failed to assign.");
    }
  };

  const handleSelectionChange = (id, val) => {
    setSelections(prev => ({ ...prev, [id]: val }));
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-800">OPD Triage Station</h1>
        <div className="flex gap-2">
           <button onClick={() => setView('queue')} className={`px-4 py-2 rounded-lg flex items-center gap-2 ${view==='queue' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'}`}>
             <List size={16}/> Queue
           </button>
           <button onClick={() => setView('history')} className={`px-4 py-2 rounded-lg flex items-center gap-2 ${view==='history' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'}`}>
             <History size={16}/> Past Approvals
           </button>
           <button onClick={fetchData} className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200"><RefreshCw size={16}/></button>
        </div>
      </div>
      
      {view === 'queue' ? (
        <div className="space-y-4">
          {pending.length === 0 && <div className="p-10 text-center bg-white rounded-xl text-slate-400">No pending patients.</div>}
          {pending.map((p) => (
            <div key={p.id} className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-lg text-slate-800">{p.patient_name}</h3>
                  <span className="text-xs font-mono bg-slate-100 px-2 py-1 rounded text-slate-500">{p.request_time}</span>
                </div>
                <p className="text-slate-600 text-sm mb-2">{p.symptoms}</p>
                <div className="inline-flex items-center gap-2 bg-purple-50 text-purple-700 px-3 py-1 rounded-full text-xs font-semibold border border-purple-100">
                  <span>🤖 AI Suggests: {p.department}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <select 
                  className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none"
                  value={selections[p.id] || p.department}
                  onChange={(e) => handleSelectionChange(p.id, e.target.value)}
                >
                  <option value="General Medicine">General Medicine</option>
                  <option value="Cardiology">Cardiology</option>
                  <option value="Orthopedics">Orthopedics</option>
                  <option value="Neurology">Neurology</option>
                  <option value="Dermatology">Dermatology</option>
                </select>
                <button onClick={() => handleAssign(p.id, p.department)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
                  Assign <ArrowRight size={16}/>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {history.length === 0 && <div className="p-10 text-center bg-white rounded-xl text-slate-400">No past approvals found.</div>}
          {history.map((p) => (
            <div key={p.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 opacity-75">
               <div className="flex items-center gap-2">
                  <CheckCircle size={18} className="text-green-500"/>
                  <span className="font-bold text-slate-700">{p.patient_name}</span>
                  <span className="text-slate-400">→</span>
                  <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-xs font-bold">{p.department}</span>
               </div>
               <p className="text-xs text-slate-400 mt-1 pl-6">Assigned at: {p.request_time}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NurseDashboard;