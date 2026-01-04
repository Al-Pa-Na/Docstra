import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const Login = ({ setUser }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ username: "", password: "", role: "User", department: "General Medicine" });
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isLogin) {
        // LOGIN LOGIC
        const res = await axios.post('http://127.0.0.1:8000/login', { 
          username: formData.username, 
          password: formData.password 
        });
        
        // Save user to state
        setUser(res.data);
        
        // Redirect based on role
        if(res.data.role === 'User') navigate('/patient');
        if(res.data.role === 'Nurse') navigate('/nurse');
        if(res.data.role === 'Doctor') navigate('/doctor');
        
      } else {
        // SIGNUP LOGIC
        await axios.post('http://127.0.0.1:8000/signup', formData);
        alert("Account created! Please login.");
        setIsLogin(true);
      }
    } catch (err) {
      alert("Error: " + (err.response?.data?.detail || "Backend not running"));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-96">
        <h2 className="text-2xl font-bold text-center mb-6 text-slate-800">
          {isLogin ? "Welcome Back" : "Create Account"}
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <input 
            type="text" placeholder="Username" 
            className="w-full p-3 border rounded-lg"
            onChange={e => setFormData({...formData, username: e.target.value})}
          />
          <input 
            type="password" placeholder="Password" 
            className="w-full p-3 border rounded-lg"
            onChange={e => setFormData({...formData, password: e.target.value})}
          />
          
          {!isLogin && (
            <>
              <select 
                className="w-full p-3 border rounded-lg"
                onChange={e => setFormData({...formData, role: e.target.value})}
              >
                <option value="User">Patient</option>
                <option value="Nurse">Nurse</option>
                <option value="Doctor">Doctor</option>
              </select>
              
              {formData.role === 'Doctor' && (
                <select 
                  className="w-full p-3 border rounded-lg"
                  onChange={e => setFormData({...formData, department: e.target.value})}
                >
                  <option>Cardiology</option>
                  <option>Orthopedics</option>
                  <option>Neurology</option>
                  <option>General Medicine</option>
                </select>
              )}
            </>
          )}

          <button type="submit" className="w-full bg-blue-600 text-white p-3 rounded-lg font-bold hover:bg-blue-700 transition">
            {isLogin ? "Login" : "Sign Up"}
          </button>
        </form>

        <p className="text-center mt-4 text-sm text-slate-500 cursor-pointer hover:text-blue-600" onClick={() => setIsLogin(!isLogin)}>
          {isLogin ? "Need an account? Sign Up" : "Already have an account? Login"}
        </p>
      </div>
    </div>
  );
};

export default Login;