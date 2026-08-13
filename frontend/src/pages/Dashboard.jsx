import { useState, useEffect } from 'react';
import { Radio, AlertTriangle, Wind, Activity, Bell, Thermometer, Droplets, Volume2, Server } from 'lucide-react';
import { 
  LineChart, Line, BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';

const StatCard = ({ title, value, icon: Icon, colorClass, glowClass }) => (
  <div className={`glass-panel glass-panel-hover rounded-2xl p-6 flex items-center ${glowClass}`}>
    <div className={`p-4 rounded-xl mr-4 bg-slate-50 border border-slate-200/80 ${colorClass}`}>
      <Icon className="w-6 h-6" />
    </div>
    <div>
      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{title}</p>
      <h3 className="text-xl font-extrabold mt-1 text-slate-800">{value}</h3>
    </div>
  </div>
);

const Dashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [trends, setTrends] = useState({ temp: [], hum: [], aqi: [], noise: [] });
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [metricsRes, chartsRes, alertsRes] = await Promise.all([
          fetch('http://localhost:8000/api/dashboard/metrics'),
          fetch('http://localhost:8000/api/dashboard/charts'),
          fetch('http://localhost:8000/api/alerts?limit=5')
        ]);
        
        if (!metricsRes.ok) throw new Error('Failed to fetch metrics');
        
        const mData = await metricsRes.json();
        const cData = await chartsRes.json();
        const aData = await alertsRes.json();
        
        setMetrics({
          total_sensors: mData.totalSensors,
          total_readings: mData.totalReadings.toLocaleString(),
          active_alerts: mData.totalAlerts,
          avg_temperature: `${mData.avgTemperature}°C`,
          avg_aqi: mData.avgAQI,
          avg_humidity: `${mData.avgHumidity}%`,
          avg_noise: `${mData.avgNoise || 0} dB`
        });
        
        setTrends({
          temp: cData.temperatureTrend || [],
          hum: cData.humidityTrend || [],
          aqi: cData.aqiTrend || [],
          noise: cData.noiseTrend || []
        });
        
        setAlerts(aData.map(a => ({
          id: a.alert_id,
          msg: `${a.alert_type} of ${a.value} detected at ${a.location}`,
          severity: a.severity,
          time: new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        })));
        
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  if (loading) return <div className="text-slate-500 p-6">Loading dashboard telemetry...</div>;
  if (error) return <div className="text-rose-600 p-6 font-semibold bg-rose-50 border border-rose-200 rounded-xl">Error loading dashboard: {error}</div>;
  if (!metrics) return null;

  // Calculate AQI category distribution dynamically from trend data
  const getAqiDistribution = () => {
    let good = 0;
    let moderate = 0;
    let unhealthy = 0;
    
    trends.aqi.forEach(item => {
      const val = item.value;
      if (val <= 50) good++;
      else if (val <= 100) moderate++;
      else unhealthy++;
    });
    
    const total = good + moderate + unhealthy;
    if (total === 0) {
      return [
        { name: 'Good (≤50)', value: 40, color: '#10b981' },
        { name: 'Moderate (≤100)', value: 40, color: '#f59e0b' },
        { name: 'Unhealthy (>100)', value: 20, color: '#ef4444' }
      ];
    }
    
    return [
      { name: 'Good (≤50)', value: good, color: '#10b981' },
      { name: 'Moderate (≤100)', value: moderate, color: '#f59e0b' },
      { name: 'Unhealthy (>100)', value: unhealthy, color: '#ef4444' }
    ];
  };

  const aqiDistribution = getAqiDistribution();

  const tooltipStyle = {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: '8px',
    fontSize: '11px',
    color: '#0f172a',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)'
  };

  return (
    <div className="space-y-8">
      {/* Metrics Row (2x4 Grid of cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Sensors" 
          value={metrics.total_sensors} 
          icon={Radio} 
          colorClass="text-blue-600 border-blue-200" 
          glowClass="glow-blue" 
        />
        <StatCard 
          title="Total Readings" 
          value={metrics.total_readings} 
          icon={Activity} 
          colorClass="text-indigo-600 border-indigo-200" 
          glowClass="glow-indigo" 
        />
        <StatCard 
          title="Active Alerts" 
          value={metrics.active_alerts} 
          icon={AlertTriangle} 
          colorClass="text-rose-600 border-rose-200" 
          glowClass="glow-rose" 
        />
        <StatCard 
          title="Avg AQI" 
          value={metrics.avg_aqi} 
          icon={Wind} 
          colorClass="text-teal-600 border-teal-200" 
          glowClass="glow-teal" 
        />
        
        {/* Extra 4 Cards */}
        <StatCard 
          title="Avg Temperature" 
          value={metrics.avg_temperature} 
          icon={Thermometer} 
          colorClass="text-orange-600 border-orange-200" 
          glowClass="glow-amber" 
        />
        <StatCard 
          title="Avg Humidity" 
          value={metrics.avg_humidity} 
          icon={Droplets} 
          colorClass="text-sky-600 border-sky-200" 
          glowClass="glow-blue" 
        />
        <StatCard 
          title="Avg Noise Level" 
          value={metrics.avg_noise} 
          icon={Volume2} 
          colorClass="text-purple-600 border-purple-200" 
          glowClass="glow-indigo" 
        />
        <StatCard 
          title="Database Cluster" 
          value="Cassandra (RF=3)" 
          icon={Server} 
          colorClass="text-slate-600 border-slate-200" 
          glowClass="glow-indigo" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Charts Grid Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 bg-white">
            <h3 className="text-base font-bold text-slate-800 mb-6 flex items-center">
              <Activity className="w-5 h-5 mr-2 text-indigo-600" /> City Sensor Fleet Readings Today
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Temperature Line Chart */}
              <div className="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-sm font-bold text-slate-700">Temperature Trend (Line Graph)</h4>
                  <span className="text-3xs font-bold text-slate-400 bg-slate-100 border border-slate-200/60 px-2 py-0.5 rounded uppercase tracking-wider">Live</span>
                </div>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trends.temp} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0, 0, 0, 0.04)" />
                      <XAxis dataKey="time" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Line type="monotone" dataKey="value" name="Temp (°C)" stroke="#f97316" strokeWidth={3} dot={false} activeDot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* AQI Status Pie/Donut Chart */}
              <div className="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 flex flex-col">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-sm font-bold text-slate-700">Air Quality Category (Pie Chart)</h4>
                  <span className="text-3xs font-bold text-slate-400 bg-slate-100 border border-slate-200/60 px-2 py-0.5 rounded uppercase tracking-wider">Share</span>
                </div>
                <div className="h-44 flex items-center justify-center relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={aqiDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={36}
                        outerRadius={56}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {aqiDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend 
                        verticalAlign="bottom" 
                        iconType="circle"
                        iconSize={6}
                        wrapperStyle={{ fontSize: '9px', color: '#64748b', pt: '8px' }} 
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Relative Humidity Bar Chart */}
              <div className="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-sm font-bold text-slate-700">Relative Humidity (Bar Chart)</h4>
                  <span className="text-3xs font-bold text-slate-400 bg-slate-100 border border-slate-200/60 px-2 py-0.5 rounded uppercase tracking-wider">Live</span>
                </div>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trends.hum} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0, 0, 0, 0.04)" />
                      <XAxis dataKey="time" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="value" name="Humidity (%)" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={10} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Ambient Noise Line Chart */}
              <div className="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-sm font-bold text-slate-700">Ambient Noise (Line Graph)</h4>
                  <span className="text-3xs font-bold text-slate-400 bg-slate-100 border border-slate-200/60 px-2 py-0.5 rounded uppercase tracking-wider">Live</span>
                </div>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trends.noise} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0, 0, 0, 0.04)" />
                      <XAxis dataKey="time" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Line type="monotone" dataKey="value" name="Noise (dB)" stroke="#8b5cf6" strokeWidth={3} dot={false} activeDot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Live Alerts Feed Column */}
        <div className="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-base font-bold text-slate-800 flex items-center">
              <Bell className="w-4 h-4 mr-2 text-rose-600" /> Live Warnings
            </h3>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
            </span>
          </div>
          
          <div className="space-y-4 overflow-y-auto max-h-[460px] pr-1 flex-1">
            {alerts.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-16">No active warnings at this time.</p>
            ) : (
              alerts.map(a => (
                <div key={a.id} className={`p-4 rounded-xl border-l-4 transition-all duration-300 ${
                  a.severity === 'Critical' 
                    ? 'bg-rose-50 border-rose-200 text-rose-900 shadow-sm' 
                    : 'bg-amber-50 border-amber-200 text-amber-900 shadow-sm'
                }`}>
                  <div className="flex justify-between items-start mb-1.5">
                    <span className={`text-3xs font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      a.severity === 'Critical' ? 'bg-rose-100 text-rose-700 border border-rose-200' : 'bg-amber-100 text-amber-700 border border-amber-200'
                    }`}>{a.severity}</span>
                    <span className="text-3xs font-semibold text-slate-400">{a.time}</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-700">{a.msg}</p>
                </div>
              ))
            )}
          </div>
          
          <button className="w-full mt-6 py-2.5 text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 font-bold rounded-xl transition-all duration-300 cursor-pointer shadow-sm">
            View All Alerts &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
