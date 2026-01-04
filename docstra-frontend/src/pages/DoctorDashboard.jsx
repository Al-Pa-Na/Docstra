import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Stethoscope, Sparkles, LineChart as ChartIcon, Search, User } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const DoctorDashboard = ({ user }) => {
  const [patients, setPatients] = useState([]);
  const [currentPatient, setCurrentPatient] = useState(null); // The selected patient object
  
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [chartData, setChartData] = useState(null);

  // 1. Fetch real patients assigned to this Doctor's Department
  useEffect(() => {
    const fetchPatients = async () => {
      try {
        // e.g. /doctor/appointments/Cardiology
        const res = await axios.get(`http://127.0.0.1:8000/doctor/appointments/${user.department}`);
        setPatients(res.data);
      } catch (err) {
        console.error("Error fetching patients", err);
      }
    };
    if (user?.department) fetchPatients();
  }, [user]);

  const generateSummary = async () => {
    if (!currentPatient) return;
    setLoading(true);
    try {
      const res = await axios.post('http://127.0.0.1:8000/generate-summary', {
        department: user.department,
        symptoms: currentPatient.symptoms,
        patient_name: currentPatient.patient_name // Sends "John", matching storage_John.csv
      });
      setSummary(res.data.summary);
    } catch (err) {
      alert("Error generating summary");
    } finally {
      setLoading(false);
    }
  };

  const handleQuery = async () => {
    if (!query || !currentPatient) return;
    try {
      const res = await axios.post('http://127.0.0.1:8000/doctor/query-data', {
        patient_name: currentPatient.patient_name,
        query: query
      });

      if (res.data.found) {
        setChartData(res.data);
      } else {
        alert("No specific trend data found for that query.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Sidebar: Patient List */}
      <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-fit">
        <h2 className="text-lg font-bold text-slate-800 mb-4">Patient Queue ({patients.length})</h2>
        
        <div className="space-y-3">
          {patients.length === 0 && <p className="text-sm text-slate-400">No patients assigned yet.</p>}
          
          {patients.map((p) => (
            <div 
              key={p.id}
              onClick={() => { setCurrentPatient(p); setSummary(""); setChartData(null); }}
              className={`p-4 rounded-xl cursor-pointer transition border ${
                currentPatient?.id === p.id 
                ? "bg-blue-50 border-blue-200 shadow-sm" 
                : "bg-white border-slate-100 hover:border-blue-100"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${currentPatient?.id === p.id ? "bg-blue-200 text-blue-700" : "bg-slate-100 text-slate-500"}`}>
                  <User size={20} />
                </div>
                <div>
                  <h3 className={`font-bold ${currentPatient?.id === p.id ? "text-blue-900" : "text-slate-700"}`}>
                    {p.patient_name}
                  </h3>
                  <p className="text-xs text-slate-500">{p.request_time}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Analysis Area */}
      <div className="lg:col-span-2 space-y-6">
        {currentPatient ? (
          <>
            {/* Clinical Summary Section */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-slate-800">{currentPatient.patient_name}</h1>
                  <p className="text-slate-500 mt-1">Symptoms: <span className="text-slate-800 font-medium">{currentPatient.symptoms}</span></p>
                </div>
                <button 
                  onClick={generateSummary}
                  disabled={loading}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 rounded-xl font-semibold transition flex items-center gap-2 disabled:opacity-50"
                >
                  <Sparkles size={18} />
                  {loading ? "Analyzing..." : "AI Clinical Summary"}
                </button>
              </div>

              {summary && (
                <div className="border-t border-slate-100 pt-6 animate-in fade-in">
                  <h3 className="text-lg font-bold text-purple-900 mb-3 flex items-center gap-2">
                    <Stethoscope size={20} /> Clinical Assessment
                  </h3>
                  <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-line bg-purple-50 p-6 rounded-xl border border-purple-100">
                    {summary}
                  </div>
                </div>
              )}
            </div>

            {/* Data Visualization Section */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <ChartIcon size={20} className="text-blue-600"/> Smart Analytics
              </h3>
              
              <div className="flex gap-2 mb-6">
                <input 
                  type="text" 
                  placeholder="Ask a question (e.g. 'Show me sugar trends')" 
                  className="flex-1 p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleQuery()}
                />
                <button 
                  onClick={handleQuery}
                  className="bg-slate-900 text-white px-6 rounded-xl hover:bg-slate-800 transition"
                >
                  <Search size={20} />
                </button>
              </div>

              {chartData && (
                <div className="h-64 w-full animate-in fade-in slide-in-from-bottom-4">
                  <h4 className="text-sm font-bold text-slate-500 mb-4 uppercase tracking-wider text-center">
                    Trend Analysis: {chartData.metric}
                  </h4>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData.data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="Date" stroke="#64748b" fontSize={12} tickMargin={10}/>
                      <YAxis stroke="#64748b" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                      <Line type="monotone" dataKey="Value" stroke="#2563eb" strokeWidth={3} dot={{ fill: '#2563eb', strokeWidth: 2 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center text-slate-400">
            <User size={48} className="mb-4 opacity-50" />
            <p>Select a patient from the queue to view details.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorDashboard;