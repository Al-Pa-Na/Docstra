import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import Login from './pages/Login';
import PatientDashboard from './pages/PatientDashboard';
import NurseDashboard from './pages/NurseDashboard';
import DoctorDashboard from './pages/DoctorDashboard';

function App() {
  const [user, setUser] = useState(null); // Tracks logged-in user

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
        
        {/* MENU BAR (Only shows if logged in) */}
        {user && (
          <nav className="bg-slate-900 text-white p-4 shadow-lg sticky top-0 z-50">
            <div className="container mx-auto flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🩺</span>
                <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-teal-400">
                  Docstra Pro
                </h1>
              </div>
              
              <div className="flex items-center gap-6 text-sm font-medium">
                <span className="text-slate-400">User: {user.username} ({user.role})</span>
                
                {/* Role-Based Links (Optional, usually Dash is enough) */}
                {user.role === 'User' && <Link to="/patient" className="hover:text-blue-300">Dashboard</Link>}
                {user.role === 'Nurse' && <Link to="/nurse" className="hover:text-blue-300">Station</Link>}
                
                <button 
                  onClick={() => setUser(null)} 
                  className="bg-red-500/20 text-red-400 px-3 py-1 rounded hover:bg-red-500 hover:text-white transition"
                >
                  Logout
                </button>
              </div>
            </div>
          </nav>
        )}

        {/* MAIN CONTENT */}
        <div className="container mx-auto p-4 md:p-8">
          <Routes>
            <Route path="/" element={!user ? <Login setUser={setUser} /> : <Navigate to={`/${user.role === 'User' ? 'patient' : user.role.toLowerCase()}`} />} />
            
            <Route path="/patient" element={user?.role === 'User' ? <PatientDashboard user={user} /> : <Navigate to="/" />} />
            <Route path="/nurse" element={user?.role === 'Nurse' ? <NurseDashboard /> : <Navigate to="/" />} />
            <Route path="/doctor" element={user?.role === 'Doctor' ? <DoctorDashboard user={user} /> : <Navigate to="/" />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;