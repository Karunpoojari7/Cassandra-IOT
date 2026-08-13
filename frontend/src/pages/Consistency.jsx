import { useState, useEffect } from 'react';
import axios from 'axios';
import { Layers, CheckCircle2, XCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const Consistency = () => {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchResults = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/consistency/results');
      if (response.data && response.data.length > 0) {
        const formatted = response.data.map(item => ({
          consistency_level: item.consistencyLevel,
          read_latency_ms: item.readLatency,
          write_latency_ms: item.writeLatency,
          success: item.availability === '100%',
          availability: item.availability
        }));
        setResults(formatted);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, []);

  const runTest = async () => {
    setRunning(true);
    setError(null);
    try {
      await axios.post('http://localhost:8000/api/consistency/test');
      await fetchResults();
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Consistency Header widget */}
      <div className="flex flex-wrap justify-between items-center bg-slate-50/50 glass-panel p-6 rounded-2xl border border-slate-200/80 shadow-sm gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Cassandra Consistency Testing</h2>
          <p className="text-slate-500 text-xs mt-1">Evaluate latency trade-offs for ONE, QUORUM, and ALL consistency configurations.</p>
        </div>
        <button 
          onClick={runTest}
          disabled={running}
          className={`px-6 py-3 rounded-xl font-bold text-xs text-white uppercase tracking-wider transition-all duration-300 flex items-center shadow-md cursor-pointer ${
            running 
              ? 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed' 
              : 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-indigo-500/10'
          }`}
        >
          {running ? 'Running Latency Swarms...' : 'Run Consistency Test'}
        </button>
      </div>

      {error && <div className="p-4 text-rose-700 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold">{error}</div>}

      {!loading && !results && !error && (
        <div className="p-8 text-center text-slate-400 bg-slate-50/50 border border-slate-200 rounded-xl">
          No tests run yet. Click 'Run Consistency Test' to begin benchmarking.
        </div>
      )}

      {results && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Latency Comparison Chart */}
          <div className="bg-white glass-panel p-6 rounded-2xl border border-slate-200/80 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-6">Latency Trade-offs (ms)</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={results} margin={{ top: 20, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0, 0, 0, 0.04)" />
                  <XAxis dataKey="consistency_level" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(0, 0, 0, 0.01)' }} 
                    contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', borderRadius: '12px', borderColor: 'rgba(0, 0, 0, 0.05)', color: '#0f172a', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)' }} 
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Bar dataKey="read_latency_ms" name="Read Latency" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={40} />
                  <Bar dataKey="write_latency_ms" name="Write Latency" fill="#8b5cf6" radius={[6, 6, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          {/* Detailed results listing */}
          <div className="space-y-6">
            {results.map((res) => (
              <div key={res.consistency_level} className="glass-panel border border-slate-200/80 rounded-2xl p-6 shadow-sm hover:border-slate-350 transition-all duration-300 bg-white">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center">
                    <Layers className="w-4 h-4 text-indigo-600 mr-2" />
                    <h4 className="font-bold text-slate-800">Level: <span className="text-indigo-600">{res.consistency_level}</span></h4>
                  </div>
                  {res.success ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-500 animate-pulse" title="Failed due to node topology" />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs mb-3">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                    <span className="text-slate-400 block text-3xs font-bold uppercase tracking-wider">Read Latency</span>
                    <span className="font-bold text-slate-700 mt-1 block">{res.success ? `${res.read_latency_ms.toFixed(2)} ms` : 'Failed'}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                    <span className="text-slate-400 block text-3xs font-bold uppercase tracking-wider">Write Latency</span>
                    <span className="font-bold text-slate-700 mt-1 block">{res.success ? `${res.write_latency_ms.toFixed(2)} ms` : 'Failed'}</span>
                  </div>
                </div>
                <div className="text-2xs text-slate-500 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/80 flex items-center justify-between">
                  <span>Cluster Availability:</span>
                  <span className={`font-bold ${res.success ? 'text-emerald-600' : 'text-rose-600 animate-pulse'}`}>{res.availability}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Consistency;
