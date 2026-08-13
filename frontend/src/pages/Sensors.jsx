import { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, MapPin, CheckCircle2, AlertCircle } from 'lucide-react';

const Sensors = () => {
  const [sensors, setSensors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedSensor, setSelectedSensor] = useState(null);
  const [sensorData, setSensorData] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState(null);

  const handleViewData = async (sensorId) => {
    setSelectedSensor(sensorId);
    setLoadingData(true);
    setDataError(null);
    try {
      const response = await axios.get(`http://localhost:8000/api/readings/sensor/${sensorId}`);
      setSensorData(response.data);
    } catch (err) {
      setDataError(err.message);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    const fetchSensors = async () => {
      try {
        const response = await axios.get('http://localhost:8000/api/sensors/');
        setSensors(response.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    
    fetchSensors();
  }, []);

  const filteredSensors = sensors.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase()) || 
    s.location.toLowerCase().includes(search.toLowerCase()) ||
    s.sensor_id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="glass-panel rounded-2xl shadow-md overflow-hidden border border-slate-200/80">
      <div className="p-6 border-b border-slate-200/80 flex justify-between items-center bg-slate-50/50">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Sensor Fleet Registry</h2>
          <p className="text-xs text-slate-500 mt-0.5">Manage and inspect all system node telemetry feeds.</p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 transform -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search fleet..." 
            className="pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500/50 w-64 transition-all duration-300"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-600">
          <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200/80 uppercase tracking-wider text-3xs">
            <tr>
              <th className="px-6 py-4">Sensor ID</th>
              <th className="px-6 py-4">Name</th>
              <th className="px-6 py-4">Location</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan="5" className="text-center py-12 text-slate-400 font-medium">Loading fleet database...</td></tr>
            ) : error ? (
              <tr><td colSpan="5" className="text-center py-12 text-rose-600 font-semibold">Error: {error}</td></tr>
            ) : filteredSensors.length === 0 ? (
               <tr><td colSpan="5" className="text-center py-12 text-slate-400 font-medium">No active sensors match query.</td></tr>
            ) : filteredSensors.map((sensor) => (
              <tr key={sensor.sensor_id} className="hover:bg-slate-50/50 transition-all duration-200">
                <td className="px-6 py-4 font-bold text-slate-800">{sensor.sensor_id}</td>
                <td className="px-6 py-4 font-semibold text-slate-700">{sensor.name}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center text-slate-500">
                    <MapPin className="w-3.5 h-3.5 mr-2 text-slate-400" />
                    <span>{sensor.location}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-2xs font-bold border ${
                    sensor.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}>
                    {sensor.status === 'Active' ? <CheckCircle2 className="w-3 h-3 mr-1" /> : <AlertCircle className="w-3 h-3 mr-1" />}
                    {sensor.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button 
                    onClick={() => handleViewData(sensor.sensor_id)} 
                    className="text-indigo-600 hover:text-indigo-800 font-bold transition-colors cursor-pointer"
                  >
                    View Data
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Sensor Data Modal */}
      {selectedSensor && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all duration-300">
          <div className="glass-panel rounded-2xl shadow-xl w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col border border-slate-200/80 bg-white">
            <div className="p-6 border-b border-slate-200/80 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Sensor Telemetry Feed</h3>
                <p className="text-2xs text-slate-500 mt-0.5">Displaying recent metrics for Node ID: <strong className="text-indigo-600">{selectedSensor}</strong></p>
              </div>
              <button 
                onClick={() => setSelectedSensor(null)} 
                className="text-slate-400 hover:text-slate-700 font-medium text-lg px-2 cursor-pointer transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="p-6 overflow-auto flex-1 bg-slate-50/30">
              {loadingData ? (
                <div className="text-center py-16 text-slate-400 font-medium">Querying time-series readings...</div>
              ) : dataError ? (
                <div className="text-center py-16 text-rose-600 font-semibold bg-rose-50 border border-rose-200 rounded-xl">Error loading telemetry: {dataError}</div>
              ) : sensorData.length === 0 ? (
                <div className="text-center py-16 text-slate-400 font-medium">No recorded readings for this sensor.</div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm bg-white">
                  <table className="w-full text-left text-xs text-slate-650">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200/80 uppercase tracking-wider text-3xs">
                      <tr>
                        <th className="px-5 py-3.5">Timestamp</th>
                        <th className="px-5 py-3.5">Temperature</th>
                        <th className="px-5 py-3.5">Humidity</th>
                        <th className="px-5 py-3.5">AQI</th>
                        <th className="px-5 py-3.5">Noise Level</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sensorData.map(d => (
                        <tr key={d.reading_id} className="hover:bg-slate-50/50 transition-all duration-200">
                          <td className="px-5 py-3.5 font-semibold text-slate-500">{new Date(d.timestamp).toLocaleString()}</td>
                          <td className="px-5 py-3.5 font-bold text-orange-600">{d.temperature.toFixed(1)} °C</td>
                          <td className="px-5 py-3.5 font-bold text-blue-600">{d.humidity.toFixed(1)} %</td>
                          <td className="px-5 py-3.5 font-bold text-teal-600">{d.aqi}</td>
                          <td className="px-5 py-3.5 font-bold text-indigo-600">{d.noise_level.toFixed(1)} dB</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sensors;
