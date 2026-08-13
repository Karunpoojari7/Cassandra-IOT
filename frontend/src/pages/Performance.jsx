import { useState, useEffect } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { DatabaseZap, Database } from 'lucide-react';

const Performance = () => {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchComparison = async () => {
    try {
      const response = await axios.get('http://localhost:8000/api/performance/comparison');
      const data = response.data;
      
      if (data.cassandra.insertTime > 0 || data.mongodb.insertTime > 0) {
        setResults([
          { operation: 'Write Throughput', Cassandra: data.cassandra.throughput, MongoDB: data.mongodb.throughput },
          { operation: 'Read Time (s)', Cassandra: data.cassandra.readTime, MongoDB: data.mongodb.readTime },
        ]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComparison();
  }, []);

  const runBenchmark = async () => {
    setRunning(true);
    setError(null);
    try {
      await axios.post('http://localhost:8000/api/benchmark/run');
      await fetchComparison();
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Benchmark Header widget */}
      <div className="flex flex-wrap justify-between items-center bg-slate-50/50 glass-panel p-6 rounded-2xl border border-slate-200/80 shadow-sm gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Database Performance Benchmark</h2>
          <p className="text-slate-500 text-xs mt-1">Compare throughput (ops/sec) and latencies between Apache Cassandra and MongoDB.</p>
        </div>
        <button 
          onClick={runBenchmark}
          disabled={running}
          className={`px-6 py-3 rounded-xl font-bold text-xs text-white uppercase tracking-wider transition-all duration-300 flex items-center shadow-md cursor-pointer ${
            running 
              ? 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed' 
              : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 shadow-blue-500/10'
          }`}
        >
          {running ? 'Running Write Load (20k rows)...' : 'Run Benchmark'}
        </button>
      </div>
      
      {error && <div className="p-4 text-rose-700 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold">{error}</div>}

      {!loading && !results && !error && (
        <div className="p-8 text-center text-slate-400 bg-slate-50/50 border border-slate-200 rounded-xl">
          No benchmarks run yet. Click 'Run Benchmark' to trigger write testing.
        </div>
      )}

      {results && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Chart Panel */}
          <div className="glass-panel rounded-2xl p-6 shadow-sm border border-slate-200/80 bg-white">
            <h3 className="text-lg font-bold text-slate-800 mb-6">Throughput Comparison (ops/sec)</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[results[0]]} margin={{ top: 20, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0, 0, 0, 0.04)" />
                  <XAxis dataKey="operation" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(0, 0, 0, 0.01)' }} 
                    contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)', borderRadius: '12px', borderColor: 'rgba(0, 0, 0, 0.05)', color: '#0f172a', boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)' }} 
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Bar dataKey="Cassandra" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={60} />
                  <Bar dataKey="MongoDB" fill="#10b981" radius={[6, 6, 0, 0]} barSize={60} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          {/* Detailed statistics metrics */}
          <div className="space-y-6">
            
            {/* Cassandra statistics card */}
            <div className="bg-blue-50/40 border border-blue-200 glass-panel rounded-2xl p-6 shadow-sm glow-blue">
              <div className="flex items-center mb-3">
                <DatabaseZap className="w-5 h-5 text-blue-600 mr-2" />
                <h4 className="font-bold text-blue-900">Apache Cassandra</h4>
              </div>
              <p className="text-slate-600 text-xs mb-4">Primary keyspace optimized for distributed time-series analytics and high-volume writes.</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-3xs text-slate-400 font-bold uppercase tracking-wider">Write Throughput</div>
                  <div className="text-2xl font-extrabold mt-1 text-slate-800">{Math.round(results[0].Cassandra)} <span className="text-xs font-semibold text-slate-450">ops/s</span></div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-3xs text-slate-400 font-bold uppercase tracking-wider">Read Time</div>
                  <div className="text-2xl font-extrabold mt-1 text-slate-800">{results[1].Cassandra} <span className="text-xs font-semibold text-slate-450">sec</span></div>
                </div>
              </div>
            </div>

            {/* MongoDB statistics card */}
            <div className="bg-emerald-50/40 border border-emerald-200 glass-panel rounded-2xl p-6 shadow-sm glow-emerald">
              <div className="flex items-center mb-3">
                <Database className="w-5 h-5 text-emerald-600 mr-2" />
                <h4 className="font-bold text-emerald-900">MongoDB</h4>
              </div>
              <p className="text-slate-600 text-xs mb-4">Secondary cluster used as comparison baseline and alerts archive fallback.</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-3xs text-slate-400 font-bold uppercase tracking-wider">Write Throughput</div>
                  <div className="text-2xl font-extrabold mt-1 text-slate-800">{Math.round(results[0].MongoDB)} <span className="text-xs font-semibold text-slate-450">ops/s</span></div>
                </div>
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                  <div className="text-3xs text-slate-400 font-bold uppercase tracking-wider">Read Time</div>
                  <div className="text-2xl font-extrabold mt-1 text-slate-800">{results[1].MongoDB} <span className="text-xs font-semibold text-slate-450">sec</span></div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default Performance;
