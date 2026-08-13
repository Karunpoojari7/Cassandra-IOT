import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import axios from 'axios';

const SensorMap = () => {
  const [sensors, setSensors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMapData = async () => {
      try {
        const [sensorsRes, readingsRes] = await Promise.all([
          axios.get('http://localhost:8000/api/sensors/'),
          axios.get('http://localhost:8000/api/readings/?limit=500')
        ]);
        
        // Map readings to sensors (keep latest reading per sensor)
        const readingsMap = {};
        readingsRes.data.forEach(r => {
          const existing = readingsMap[r.sensor_id];
          if (!existing || new Date(r.timestamp) > new Date(existing.timestamp)) {
            readingsMap[r.sensor_id] = r;
          }
        });
        
        const mappedSensors = sensorsRes.data.map(sensor => {
          const reading = readingsMap[sensor.sensor_id] || {};
          
          let alertLevel = 'normal';
          const aqi = reading.aqi || 0;
          const temp = reading.temperature || 0;
          
          if (sensor.status === 'Inactive') {
            alertLevel = 'inactive';
          } else if (aqi > 150 || temp > 40) {
            alertLevel = 'critical';
          } else if (aqi > 100 || temp > 30) {
            alertLevel = 'warning';
          }
          
          return {
            ...sensor,
            temp: reading.temperature !== undefined ? `${reading.temperature.toFixed(1)}°C` : 'N/A',
            aqi: reading.aqi !== undefined ? reading.aqi : 'N/A',
            humidity: reading.humidity !== undefined ? `${reading.humidity.toFixed(1)}%` : 'N/A',
            noise: reading.noise_level !== undefined ? `${reading.noise_level.toFixed(1)} dB` : 'N/A',
            alertLevel
          };
        });
        
        setSensors(mappedSensors);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    
    fetchMapData();
  }, []);

  if (loading) return <div className="text-slate-555 p-6">Loading city telemetry map...</div>;
  if (error) return <div className="text-rose-600 p-6 bg-rose-50 border border-rose-200 rounded-xl">Error loading map: {error}</div>;

  return (
    <div className="glass-panel rounded-2xl shadow-md overflow-hidden h-[750px] flex flex-col border border-slate-200/80">
      <div className="p-6 border-b border-slate-200/80 flex justify-between items-center bg-slate-50/50">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Geospatial Sensor Fleet Map</h2>
          <p className="text-xs text-slate-500 mt-0.5">Real-time geographical tracking and warnings.</p>
        </div>
        <div className="flex gap-4 text-xs font-semibold text-slate-600">
          <span className="flex items-center"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mr-1.5 shadow-[0_0_8px_rgba(16,185,129,0.2)]"></div>Normal</span>
          <span className="flex items-center"><div className="w-2.5 h-2.5 rounded-full bg-amber-500 mr-1.5 shadow-[0_0_8px_rgba(245,158,11,0.2)]"></div>Warning</span>
          <span className="flex items-center"><div className="w-2.5 h-2.5 rounded-full bg-red-500 mr-1.5 shadow-[0_0_8px_rgba(239,68,68,0.2)]"></div>Critical</span>
          <span className="flex items-center"><div className="w-2.5 h-2.5 rounded-full bg-slate-400 mr-1.5"></div>Inactive</span>
        </div>
      </div>
      <div className="flex-1 w-full relative z-0">
        <MapContainer center={[12.9716, 77.5946]} zoom={12} style={{ height: '100%', width: '100%', background: '#f1f5f9' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
          />
          {sensors.map(sensor => (
            <CircleMarker
              key={sensor.sensor_id}
              center={[sensor.latitude, sensor.longitude]}
              radius={9}
              pathOptions={{
                color: sensor.alertLevel === 'critical' ? '#ef4444' : sensor.alertLevel === 'warning' ? '#f59e0b' : sensor.alertLevel === 'inactive' ? '#94a3b8' : '#10b981',
                fillColor: sensor.alertLevel === 'critical' ? '#ef4444' : sensor.alertLevel === 'warning' ? '#f59e0b' : sensor.alertLevel === 'inactive' ? '#94a3b8' : '#10b981',
                fillOpacity: 0.7,
                weight: 1.5,
              }}
            >
              <Popup>
                <div className="p-0.5 text-slate-700">
                  <div className="font-bold text-sm border-b border-slate-200 pb-1 mb-1.5 text-indigo-700">{sensor.name} <span className="text-slate-400 text-xs font-semibold">({sensor.sensor_id})</span></div>
                  <div className="text-xs space-y-1">
                    <div>Location: <strong className="text-slate-600">{sensor.location}</strong></div>
                    <div>Temp: <strong className="text-slate-600">{sensor.temp}</strong></div>
                    <div>AQI: <strong className="text-slate-600">{sensor.aqi}</strong></div>
                    <div>Humidity: <strong className="text-slate-600">{sensor.humidity}</strong></div>
                    <div>Noise: <strong className="text-slate-600">{sensor.noise}</strong></div>
                    <div className="pt-1.5 flex items-center justify-between text-2xs font-bold border-t border-slate-200 mt-1">
                      <span>STATUS:</span>
                      <span className={
                        sensor.alertLevel === 'critical' ? 'text-red-600' : 
                        sensor.alertLevel === 'warning' ? 'text-amber-600' : 
                        sensor.alertLevel === 'inactive' ? 'text-slate-500' : 'text-emerald-600'
                      }>{sensor.alertLevel.toUpperCase()}</span>
                    </div>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
};

export default SensorMap;
