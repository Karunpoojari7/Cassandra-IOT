import { FileText, Download, FileSpreadsheet } from 'lucide-react';

const Reports = () => {
  const downloadCSV = () => {
    window.location.href = 'http://localhost:8000/api/report/csv';
  };

  const downloadPDF = () => {
    window.location.href = 'http://localhost:8000/api/report/pdf';
  };

  return (
    <div className="space-y-8">
      {/* Reports Header and Card panels */}
      <div className="bg-slate-50/50 glass-panel p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <h2 className="text-xl font-bold text-slate-800">Automated System Reports</h2>
        <p className="text-slate-500 text-xs mt-1 mb-8">Generate and download comprehensive performance, consistency, and database telemetry reports.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* PDF Report card */}
          <div className="glass-panel border border-slate-200/80 rounded-2xl p-6 flex flex-col items-center text-center hover:border-slate-300 transition-all duration-300 bg-white glow-blue">
            <div className="bg-blue-50 p-4 rounded-2xl mb-4 border border-blue-100">
              <FileText className="w-10 h-10 text-blue-600" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">PDF Executive Report</h3>
            <p className="text-xs text-slate-500 mb-8 max-w-xs leading-relaxed">A professional, formatted PDF document containing system charts, metrics, and high-level database benchmarking summaries.</p>
            <button 
              onClick={downloadPDF}
              className="mt-auto flex items-center justify-center w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl py-3 font-bold text-xs uppercase tracking-wider shadow-sm transition-all duration-300 cursor-pointer"
            >
              <Download className="w-4 h-4 mr-2 text-blue-600" />
              Download PDF
            </button>
          </div>

          {/* CSV Export card */}
          <div className="glass-panel border border-slate-200/80 rounded-2xl p-6 flex flex-col items-center text-center hover:border-slate-300 transition-all duration-300 bg-white glow-emerald">
            <div className="bg-emerald-50 p-4 rounded-2xl mb-4 border border-emerald-100">
              <FileSpreadsheet className="w-10 h-10 text-emerald-600" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">CSV Data Export</h3>
            <p className="text-xs text-slate-500 mb-8 max-w-xs leading-relaxed">A raw, schema-mapped comma-separated values dump of Cassandra performance records and consistency benchmarks for external data analysis.</p>
            <button 
              onClick={downloadCSV}
              className="mt-auto flex items-center justify-center w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl py-3 font-bold text-xs uppercase tracking-wider shadow-sm transition-all duration-300 cursor-pointer"
            >
              <Download className="w-4 h-4 mr-2 text-emerald-600" />
              Download CSV
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Reports;
