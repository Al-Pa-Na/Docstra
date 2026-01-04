import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Upload, Activity, Clock, FileText, CheckCircle, File } from 'lucide-react';

const PatientDashboard = ({ user }) => {
  const [symptoms, setSymptoms] = useState("");
  const [bookingStatus, setBookingStatus] = useState(null);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [myReports, setMyReports] = useState([]);

  // Fetch reports on load
  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await axios.get(`http://127.0.0.1:8000/patient/reports/${user.username}`);
        setMyReports(res.data);
      } catch (err) {
        console.error("Error fetching reports", err);
      }
    };
    if (user?.username) fetchReports();
  }, [user]);

  const handleBooking = async () => {
    if(!symptoms) return;
    try {
      await axios.post('http://127.0.0.1:8000/book-appointment', { 
        patient_name: user.username, 
        symptoms: symptoms 
      });
      setBookingStatus('success');
      setSymptoms("");
    } catch (err) {
      alert("Error booking appointment");
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append("file", file);
    formData.append("patient_name", user.username); 

    setUploadStatus({ msg: "Uploading...", type: "info" });
    
    try {
      await axios.post('http://127.0.0.1:8000/upload-report', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUploadStatus({ msg: `✅ CSV Saved!`, type: "success" });
      // Refresh list
      const res = await axios.get(`http://127.0.0.1:8000/patient/reports/${user.username}`);
      setMyReports(res.data);
    } catch (err) {
      setUploadStatus({ msg: "Upload failed", type: "error" });
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Booking Card */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-blue-50 rounded-lg"><Activity className="text-blue-600" size={24}/></div>
            <h2 className="text-xl font-bold text-slate-800">New Consultation</h2>
          </div>
          
          {!bookingStatus ? (
            <>
              <textarea 
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                rows="4"
                value={symptoms}
                placeholder="Describe your symptoms..."
                onChange={(e) => setSymptoms(e.target.value)}
              />
              <button onClick={handleBooking} className="mt-4 w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition">
                Request Appointment
              </button>
            </>
          ) : (
            <div className="p-6 bg-yellow-50 rounded-xl text-center">
              <Clock className="mx-auto text-yellow-600 mb-2" size={32} />
              <h3 className="text-yellow-800 font-bold">Booked!</h3>
              <p className="text-yellow-700 text-sm">Waiting for Nurse confirmation.</p>
              <button onClick={() => setBookingStatus(null)} className="mt-4 text-sm underline text-yellow-800">New Request</button>
            </div>
          )}
        </div>

        {/* Upload Card */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-emerald-50 rounded-lg"><Upload className="text-emerald-600" size={24}/></div>
            <h2 className="text-xl font-bold text-slate-800">Upload CSV</h2>
          </div>
          <div className="border-2 border-dashed border-slate-300 rounded-xl p-10 text-center relative hover:bg-slate-50">
            <input type="file" onChange={handleFileUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
            <FileText className="mx-auto text-slate-400 mb-2" size={32} />
            <p className="text-slate-600">Click to upload History (CSV)</p>
          </div>
          {uploadStatus && <div className="mt-4 p-2 bg-slate-100 rounded text-center text-sm">{uploadStatus.msg}</div>}
        </div>
      </div>

      {/* My Reports History */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
         <h2 className="text-xl font-bold text-slate-800 mb-4">My Reports History</h2>
         {myReports.length === 0 ? (
           <p className="text-slate-400 text-sm">No files uploaded yet.</p>
         ) : (
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             {myReports.map((r) => (
               <div key={r.id} className="p-3 border rounded-lg flex items-center gap-3">
                 <File className="text-slate-400" size={20}/>
                 <div>
                   <p className="font-bold text-sm text-slate-700">{r.filename}</p>
                   <p className="text-xs text-slate-400">{r.date}</p>
                 </div>
               </div>
             ))}
           </div>
         )}
      </div>
    </div>
  );
};

export default PatientDashboard;