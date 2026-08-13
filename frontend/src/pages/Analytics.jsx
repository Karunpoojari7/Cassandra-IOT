import { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  AreaChart, Area, Line, ScatterChart, Scatter, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { Thermometer, Wind, Volume2, Droplets, AlertOctagon, Filter } from 'lucide-react';

const KPICard = ({ title, value, min, max, unit, icon: Icon, color, statusText, statusColor }) => (
  <div className="glass-panel rounded-2xl p-6 shadow-md border border-slate-200/80">
    <div className="flex justify-between items-start mb-4">
      <div className={`p-3 rounded-xl bg-slate-50 border border-slate-200 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      {statusText && (
        <span className={`text-2xs font-extrabold px-2 py-0.5 rounded-full border ${statusColor}`}>
          {statusText.toUpperCase()}
        </span>
      )}
    </div>
    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{title}</p>
    <h3 className="text-3xl font-extrabold mt-1 text-slate-800">
      {value} <span className="text-lg font-normal text-slate-400">{unit}</span>
    </h3>
    <div className="flex gap-4 mt-4 text-2xs text-slate-400 font-semibold border-t border-slate-100 pt-3">
      <span>Min: <strong className="text-slate-600">{min} {unit}</strong></span>
      <span>Max: <strong className="text-slate-600">{max} {unit}</strong></span>
    </div>
  </div>
);

const Analytics = () => {
  const [advancedData, setAdvancedData] = useState(null);
  const [forecastData, setForecastData] = useState([]);
  const [readings, setReadings] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters state
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [limit, setLimit] = useState(100);

  useEffect(() => {
    const fetchAnalyticsData = async () => {
      try {
        const [advancedRes, forecastRes, readingsRes, anomaliesRes] = await Promise.all([
          axios.get('http://localhost:8000/api/analytics/advanced'),
          axios.get('http://localhost:8000/api/analytics/forecast'),
          axios.get(`http://localhost:8000/api/readings/?limit=${limit}`),
          axios.get('http://localhost:8000/api/analytics/anomalies')
        ]);
        
        setAdvancedData(advancedRes.data);
        setForecastData(forecastRes.data.forecast || []);
        setReadings(readingsRes.data || []);
        setAnomalies(anomaliesRes.data || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalyticsData();
  }, [limit]);

  if (loading) return <div className="text-slate-500 p-6">Loading advanced city metrics...</div>;
  if (error) return <div className="text-rose-600 p-6 font-semibold bg-rose-50 border border-rose-200 rounded-xl">Error: {error}</div>;
  if (!advancedData) return null;

  // Filter logic based on selected location
  const filteredReadings = selectedLocation === 'All' 
    ? readings 
    : readings.filter(r => r.location === selectedLocation);

  const filteredAnomalies = selectedLocation === 'All' 
    ? anomalies 
    : anomalies.filter(a => a.location === selectedLocation);

  // Unique locations list
  const locations = ['All', ...new Set(readings.map(r => r.location).filter(Boolean))];

  // Combined chart data (Historical + Forecast)
  const histSlice = [...filteredReadings]
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
    .slice(-20);

  const historicalFormatted = histSlice.map(r => ({
    time: new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    temp: r.temperature,
    aqi: r.aqi,
  }));

  const forecastFormatted = forecastData.map(f => ({
    time: f.time,
    forecastTemp: f.temp,
    forecastAQI: f.aqi,
  }));

  const combinedChartData = [...historicalFormatted, ...forecastFormatted];

  // Correlation scatter points
  const correlationPoints = advancedData.correlations || [];

  // Locations comparison list
  const locationStats = advancedData.locationStats || [];

  // Determine status text/color for stats
  const getAQIStatus = (val) => {
    if (val <= 50) return { text: 'Good', color: 'text-emerald-700 border-emerald-200 bg-emerald-50' };
    if (val <= 100) return { text: 'Moderate', color: 'text-amber-700 border-amber-200 bg-amber-50' };
    return { text: 'Unhealthy', color: 'text-rose-700 border-rose-200 bg-rose-50' };
  };

  const getTempStatus = (val) => {
    if (val < 18) return { text: 'Cool', color: 'text-blue-700 border-blue-200 bg-blue-50' };
    if (val <= 30) return { text: 'Normal', color: 'text-emerald-700 border-emerald-200 bg-emerald-50' };
    return { text: 'Hot', color: 'text-rose-700 border-rose-200 bg-rose-50' };
  };

  const tempStatus = getTempStatus(advancedData.stats.temp.avg);
  const aqiStatus = getAQIStatus(advancedData.stats.aqi.avg);

  return (
    <div className="space-y-8">
      {/* Interactive Filters Panel */}
      <div className="glass-panel rounded-2xl p-6 flex flex-wrap gap-6 items-center justify-between shadow-sm border border-slate-200/80">
        <div className="flex items-center space-x-2 text-sm font-bold text-slate-700">
          <Filter className="w-4 h-4 text-indigo-600" />
          <span>Dashboard Filters:</span>
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400 font-medium">Location:</span>
            <select 
              value={selectedLocation} 
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              {locations.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400 font-medium">Data Limit:</span>
            <select 
              value={limit} 
              onChange={(e) => setLimit(Number(e.target.value))}
              className="bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value={50}>50 readings</option>
              <option value={100}>100 readings</option>
              <option value={200}>200 readings</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard 
          title="Average Temp" 
          value={advancedData.stats.temp.avg} 
          min={advancedData.stats.temp.min} 
          max={advancedData.stats.temp.max} 
          unit="°C" 
          icon={Thermometer} 
          color="text-orange-600"
          statusText={tempStatus.text}
          statusColor={tempStatus.color}
        />
        <KPICard 
          title="Average Humidity" 
          value={advancedData.stats.humidity ? advancedData.stats.humidity.avg : 0} 
          min={advancedData.stats.humidity ? advancedData.stats.humidity.min : 0} 
          max={advancedData.stats.humidity ? advancedData.stats.humidity.max : 0} 
          unit="%" 
          icon={Droplets} 
          color="text-blue-600"
        />
        <KPICard 
          title="Average AQI" 
          value={advancedData.stats.aqi.avg} 
          min={advancedData.stats.aqi.min} 
          max={advancedData.stats.aqi.max} 
          unit="" 
          icon={Wind} 
          color="text-teal-600"
          statusText={aqiStatus.text}
          statusColor={aqiStatus.color}
        />
        <KPICard 
          title="Average Noise" 
          value={advancedData.stats.noise.avg} 
          min={advancedData.stats.noise.min} 
          max={advancedData.stats.noise.max} 
          unit="dB" 
          icon={Volume2} 
          color="text-indigo-600"
        />
      </div>

      {/* Main Analysis Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Forecast Trends Widget */}
        <div className="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-700">12-Hour Forecast & Historical Trends</h3>
              <p className="text-slate-400 text-xs mt-1">Overlaying historical data with linear regression predictive modeling.</p>
            </div>
            <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200/60">Hybrid</span>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={combinedChartData}>
                <defs>
                  <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0.0}/>
                  </linearGradient>
                  <linearGradient id="aqiFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0, 0, 0, 0.04)" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis yAxisId="left" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis yAxisId="right" orientation="right" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                    borderColor: 'rgba(0, 0, 0, 0.05)', 
                    borderRadius: '12px',
                    color: '#0f172a',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)'
                  }} 
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                
                {/* Historical Lines */}
                <Area yAxisId="left" type="monotone" dataKey="temp" name="Historical Temp (°C)" stroke="#f97316" strokeWidth={2.5} fillOpacity={1} fill="url(#tempFill)" connectNulls />
                <Area yAxisId="right" type="monotone" dataKey="aqi" name="Historical AQI" stroke="#14b8a6" fillOpacity={1} fill="url(#aqiFill)" connectNulls />
                
                {/* Forecast Lines (Dashed) */}
                <Line yAxisId="left" type="monotone" dataKey="forecastTemp" name="Forecasted Temp (°C)" stroke="#ef4444" strokeWidth={2.5} strokeDasharray="5 5" dot={false} connectNulls />
                <Line yAxisId="right" type="monotone" dataKey="forecastAQI" name="Forecasted AQI" stroke="#06b6d4" strokeWidth={2.5} strokeDasharray="5 5" dot={false} connectNulls />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Correlation Scatter Plot */}
        <div className="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80">
          <div className="mb-6">
            <h3 className="text-base font-bold text-slate-700">Temp vs Humidity Correlation</h3>
            <p className="text-slate-400 text-xs mt-1">Analyzing dependencies between environmental heat levels and moisture levels.</p>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
                <CartesianGrid stroke="rgba(0, 0, 0, 0.04)" />
                <XAxis type="number" dataKey="temp" name="Temperature" unit="°C" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis type="number" dataKey="humidity" name="Humidity" unit="%" stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', borderRadius: '12px', borderColor: 'rgba(0, 0, 0, 0.05)', color: '#0f172a', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)' }} />
                <Scatter name="Sensor Points" data={correlationPoints} fill="#3b82f6" fillOpacity={0.65} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Location comparison Bar Chart */}
        <div className="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80">
          <div className="mb-6">
            <h3 className="text-base font-bold text-slate-700">Average AQI Across City Locations</h3>
            <p className="text-slate-400 text-xs mt-1">Geographical comparison of air quality indexes across neighborhoods.</p>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={locationStats} margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(0, 0, 0, 0.04)" />
                <XAxis type="number" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis dataKey="location" type="category" stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', borderRadius: '12px', borderColor: 'rgba(0, 0, 0, 0.05)', color: '#0f172a', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)' }} />
                <Bar dataKey="avgAQI" name="Average AQI" fill="#8b5cf6" radius={[0, 6, 6, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Location-filtered Anomaly List Widget */}
        <div className="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-700 flex items-center">
                <AlertOctagon className="w-5 h-5 mr-2 text-rose-600" /> Statistical Anomalies Tracker
              </h3>
              <p className="text-slate-400 text-xs mt-1">Readings exceeding 2 standard deviations from location-specific historical means.</p>
            </div>
            <span className="text-2xs font-extrabold px-2.5 py-1 bg-rose-100 text-rose-700 rounded-md border border-rose-200">{filteredAnomalies.length} found</span>
          </div>
          <div className="space-y-4 overflow-y-auto max-h-72 pr-1 flex-1">
            {filteredAnomalies.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-16">No anomalies detected in the current filter.</p>
            ) : (
              filteredAnomalies.map(a => (
                <div key={a.reading_id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl hover:border-slate-300 transition-all duration-250">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-slate-700">{a.location} <span className="text-slate-400 text-3xs font-semibold">({a.sensor_id})</span></span>
                    <span className="text-3xs text-slate-400">{new Date(a.timestamp).toLocaleString()}</span>
                  </div>
                  <div className="text-2xs text-slate-500 space-y-1 mb-2">
                    {a.reasons.map((r, idx) => (
                      <div key={idx} className="flex items-center text-rose-700">
                        <span className="w-1.5 h-1.5 bg-rose-500 rounded-full mr-2"></span>
                        <span>{r}</span>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-3xs font-semibold text-slate-500 bg-white p-2 rounded-lg border border-slate-200">
                    <div>Temp: <strong className="text-slate-700">{a.temperature.toFixed(1)}°C</strong></div>
                    <div>Humidity: <strong className="text-slate-700">{a.humidity ? a.humidity.toFixed(1) : 0}%</strong></div>
                    <div>AQI: <strong className="text-slate-700">{a.aqi}</strong></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Analytics;
