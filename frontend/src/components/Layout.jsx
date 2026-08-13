import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Activity, LayoutDashboard, Radio, AlertTriangle, BarChart3, DatabaseZap, Map, Layers, Server, FileText, Bell } from 'lucide-react';

const Layout = ({ children }) => {
  const location = useLocation();
  const [alerts, setAlerts] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  
  const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Sensor Map', href: '/map', icon: Map },
    { name: 'Sensors', href: '/sensors', icon: Radio },
    { name: 'Alerts', href: '/alerts', icon: AlertTriangle },
    { name: 'Analytics', href: '/analytics', icon: BarChart3 },
    { name: 'Performance', href: '/performance', icon: DatabaseZap },
    { name: 'Consistency', href: '/consistency', icon: Layers },
    { name: 'Cluster Status', href: '/cluster', icon: Server },
    { name: 'Reports', href: '/reports', icon: FileText },
  ];

  const fetchAlerts = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/alerts?limit=5');
      if (response.ok) {
        const data = await response.json();
        setAlerts(data);
        setUnreadCount(data.length);
      }
    } catch (err) {
      console.error("Error fetching alerts in Layout:", err);
    }
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen flex bg-transparent">
      {/* Sidebar */}
      <div className="w-64 sidebar-glass text-slate-700 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-slate-200/80 bg-slate-50/50">
          <Activity className="w-6 h-6 text-indigo-600 mr-2 animate-pulse" />
          <span className="text-lg font-extrabold tracking-wider bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">SMART CITY</span>
        </div>
        
        <nav className="flex-1 py-6 px-3 space-y-1.5 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-300 ${
                  isActive 
                    ? 'bg-indigo-50 text-indigo-700 border-l-4 border-indigo-600 shadow-[inset_0_0_12px_rgba(99,102,241,0.05)]' 
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900 border-l-4 border-transparent'
                }`}
              >
                <item.icon className={`w-5 h-5 mr-3 transition-colors ${isActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white/40 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between px-8 shadow-md relative z-40">
          <h1 className="text-xl font-extrabold tracking-wide bg-gradient-to-r from-slate-800 to-slate-950 bg-clip-text text-transparent">
            {navigation.find(n => n.href === location.pathname)?.name || 'Smart City Dashboard'}
          </h1>
          <div className="flex items-center space-x-4">
            {/* Message Notification Section */}
            <div className="relative">
              <button 
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setUnreadCount(0); // clear count on click
                }}
                className="relative p-2 hover:bg-slate-100 border border-slate-200/60 rounded-xl transition-all text-slate-500 hover:text-slate-800 cursor-pointer flex items-center justify-center"
                title="Notifications"
              >
                <Bell className="w-4.5 h-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 bg-rose-500 text-white rounded-full flex items-center justify-center font-bold text-[9px] border border-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-4 animate-in fade-in slide-in-from-top-3 duration-250">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-100 mb-2">
                    <span className="font-bold text-xs text-slate-800 uppercase tracking-wide">Live Warnings</span>
                    <button 
                      onClick={() => setShowNotifications(false)}
                      className="text-slate-400 hover:text-slate-600 text-xs font-semibold"
                    >
                      Close
                    </button>
                  </div>
                  <div className="space-y-3.5 max-h-60 overflow-y-auto pr-1">
                    {alerts.length === 0 ? (
                      <p className="text-2xs text-slate-400 text-center py-6">No warnings reported.</p>
                    ) : (
                      alerts.map(a => (
                        <div key={a.alert_id} className={`p-2.5 rounded-xl border-l-3 text-2xs ${
                          a.severity === 'Critical' ? 'bg-rose-50 border-rose-500 text-rose-900' : 'bg-amber-50 border-amber-500 text-amber-900'
                        }`}>
                          <div className="flex justify-between font-bold mb-1">
                            <span className="text-slate-700">{a.alert_type} Alert</span>
                            <span className="text-[9px] text-slate-400">{new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p className="font-medium text-slate-600 leading-normal">{a.alert_type} of {a.value} detected at {a.location}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <Link 
                    to="/alerts" 
                    onClick={() => setShowNotifications(false)}
                    className="block text-center mt-3 text-3xs font-bold text-indigo-600 hover:text-indigo-800 uppercase tracking-wider pt-2 border-t border-slate-100"
                  >
                    View All Alerts
                  </Link>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>Cassandra Active</span>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
