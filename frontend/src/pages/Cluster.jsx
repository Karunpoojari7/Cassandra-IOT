import { useState, useEffect } from 'react';
import axios from 'axios';
import { Server, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

const Cluster = () => {
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchClusterStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get('http://localhost:8000/api/cluster/status');
      setNodes(response.data);
    } catch (err) {
      setError(err.message);
      // Fallback for visual demo
      setNodes([
        { address: '172.18.0.2', datacenter: 'DC1', rack: 'Rack1', status: 'UP', state: 'NORMAL' },
        { address: '172.18.0.3', datacenter: 'DC1', rack: 'Rack1', status: 'UP', state: 'NORMAL' },
        { address: '172.18.0.4', datacenter: 'DC1', rack: 'Rack1', status: 'UP', state: 'NORMAL' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClusterStatus();
  }, []);

  const totalNodes = nodes.length;
  const upNodes = nodes.filter(n => n.status === 'UP').length;
  const isHealthy = upNodes === totalNodes && totalNodes > 0;

  return (
    <div className="space-y-8">
      {/* Topology summary banner */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-wrap justify-between items-center gap-4 bg-white">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Cassandra Cluster Status</h2>
          <p className="text-xs text-slate-500 mt-0.5">Real-time health monitoring of the ring nodes and replication settings.</p>
        </div>
        <button 
          onClick={fetchClusterStatus} 
          className="p-2.5 bg-slate-50 border border-slate-200 text-slate-500 hover:text-slate-800 rounded-xl hover:border-slate-300 transition-all duration-300 cursor-pointer"
          title="Refresh Topology"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
        </button>
      </div>

      {/* Stats bar */}
      <div className="flex flex-wrap gap-4">
        <div className="bg-indigo-50 px-4 py-2.5 rounded-xl border border-indigo-100 flex items-center text-xs font-semibold">
          <span className="text-indigo-700 mr-2">Replication Factor:</span>
          <span className="bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-lg border border-indigo-200 font-bold">3 (DC-local)</span>
        </div>
        <div className={`px-4 py-2.5 rounded-xl border flex items-center text-xs font-semibold ${
          isHealthy ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-rose-50 border-rose-100 text-rose-700'
        }`}>
          <span className="mr-2">Cluster Status:</span>
          <span className="font-bold flex items-center">
            {isHealthy ? (
              <>
                <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-600" /> Healthy ({upNodes}/{totalNodes})
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4 mr-1 text-rose-600 animate-pulse" /> Degraded ({upNodes}/{totalNodes} UP)
              </>
            )}
          </span>
        </div>
        {error && (
          <div className="bg-amber-50 px-4 py-2.5 rounded-xl border border-amber-100 text-amber-700 text-xs font-semibold flex items-center">
            <span>Using simulated topology (API error)</span>
          </div>
        )}
      </div>

      {/* Nodes grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading && totalNodes === 0 ? (
          <div className="col-span-3 text-center py-16 text-slate-400 font-medium">Scanning cluster ring...</div>
        ) : nodes.map((node, i) => (
          <div key={i} className="glass-panel rounded-2xl border border-slate-200/80 shadow-md overflow-hidden hover:border-slate-350 transition-all duration-300 bg-white glow-blue">
            <div className={`h-1.5 w-full ${node.status === 'UP' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.15)]' : 'bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.15)]'}`}></div>
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center">
                  <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl mr-3">
                    <Server className="w-6 h-6 text-slate-500" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-800">Node-0{i + 1}</h3>
                    <p className="text-2xs font-semibold text-slate-400 tracking-wider mt-0.5">{node.address}</p>
                  </div>
                </div>
                <span className={`text-2xs font-extrabold px-2.5 py-1 rounded-full border ${
                  node.status === 'UP' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'
                }`}>
                  {node.status}
                </span>
              </div>
              
              <div className="space-y-3 pt-4 border-t border-slate-100 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Datacenter</span>
                  <span className="font-semibold text-slate-700">{node.datacenter}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Rack</span>
                  <span className="font-semibold text-slate-700">{node.rack}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">State</span>
                  <span className="font-semibold text-slate-700">{node.state}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Cluster;
