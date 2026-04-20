import React, { useState, useRef } from 'react';
import { UploadCloud, Loader2, FileSpreadsheet, Bot, BarChart3, AlertCircle } from 'lucide-react';
import Markdown from 'react-markdown';
import ChartRenderer from './components/ChartRenderer';
import { generateDataInsights } from './services/ai';

export default function App() {
  const [appState, setAppState] = useState<'idle' | 'uploading' | 'analyzing' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  
  const [analysisRaw, setAnalysisRaw] = useState<any>(null);
  const [insights, setInsights] = useState<string>('');
  const [charts, setCharts] = useState<any[]>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAppState('uploading');
    setErrorMsg('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      // 1. Send to backend for Python parsing and basic stats
      const resp = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      });

      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.error || 'Failed to process file');
      }

      const data = await resp.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Backend analysis failed');
      }

      setAnalysisRaw(data);
      setAppState('analyzing');

      // 2. Call Gemini AI API for insights & chart configuration
      const { analysis, columns, rows } = data;
      const aiResponse = await generateDataInsights({ columns, rows, analysis });
      
      setInsights(aiResponse.insights || 'No insights generated.');
      setCharts(aiResponse.charts || []);
      setAppState('success');

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'An unexpected error occurred');
      setAppState('error');
    }
  };

  const handleReset = () => {
    setAppState('idle');
    setAnalysisRaw(null);
    setInsights('');
    setCharts([]);
    setErrorMsg('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 shadow-inner flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-gray-900 leading-tight">DataAgent AI</h1>
            <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">Automated Intelligence</p>
          </div>
        </div>
        {(appState === 'success' || appState === 'error') && (
          <button 
            onClick={handleReset}
            className="text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-lg transition-colors"
          >
            Upload New File
          </button>
        )}
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        
        {/* Upload & Loading States */}
        {appState === 'idle' && (
          <div className="flex flex-col items-center justify-center mt-20">
            <div className="max-w-xl w-full">
              <div className="text-center mb-8">
                <h2 className="text-4xl font-light tracking-tight text-gray-900 mb-4">Analyze any dataset in <span className="font-semibold text-blue-600">seconds</span>.</h2>
                <p className="text-gray-500 text-lg">Upload a CSV file and let our AI agent parse the data, generate business insights, and visualize key trends.</p>
              </div>

              <div 
                className="bg-white border-2 border-dashed border-gray-300 rounded-3xl p-12 text-center hover:bg-gray-50 transition-colors cursor-pointer group shadow-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                  <UploadCloud className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-semibold text-gray-800">Select a CSV file to begin</h3>
                <p className="text-sm text-gray-500 mt-2">Supports up to 50MB. Make sure headers are included.</p>
                
                <input 
                  type="file" 
                  accept=".csv" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                />
              </div>
            </div>
          </div>
        )}

        {(appState === 'uploading' || appState === 'analyzing') && (
          <div className="flex flex-col items-center justify-center mt-32 min-h-[300px]">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-100 rounded-full blur-2xl opacity-50 scale-150 animate-pulse"></div>
              <Loader2 className="w-16 h-16 text-blue-600 animate-spin relative z-10" />
            </div>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-2">
               {appState === 'uploading' ? 'Ingesting data...' : 'Generating insights...'}
            </h2>
            <p className="text-gray-500">
              {appState === 'uploading' 
                ? 'Parsing rows and computing statistical distributions via Python engine.' 
                : 'AI Agent is reasoning over the dataset and drafting comprehensive reports.'}
            </p>
          </div>
        )}

        {appState === 'error' && (
          <div className="max-w-2xl mx-auto mt-20">
             <div className="bg-red-50 border border-red-200 rounded-2xl p-8 flex items-start gap-4">
               <AlertCircle className="w-8 h-8 text-red-600 flex-shrink-0" />
               <div>
                  <h3 className="text-red-800 font-semibold text-lg mb-2">Analysis Failed</h3>
                  <p className="text-red-700">{errorMsg}</p>
               </div>
             </div>
          </div>
        )}

        {/* Results Dashboard */}
        {appState === 'success' && analysisRaw && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 fade-in">
            {/* Sidebar / Insights */}
            <div className="lg:col-span-1 flex flex-col gap-6">
              
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-gray-900 tracking-tight">Dataset Info</h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-widest font-semibold mb-1">Rows</p>
                    <p className="text-2xl font-light text-gray-900">{analysisRaw.rows.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-widest font-semibold mb-1">Columns</p>
                    <p className="text-2xl font-light text-gray-900">{analysisRaw.columns.length}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex-1">
                 <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                    <Bot className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-gray-900 tracking-tight">AI Agent Insights</h3>
                </div>
                <div className="prose prose-sm prose-blue max-w-none text-gray-600 leading-relaxed">
                  <Markdown>{insights}</Markdown>
                </div>
              </div>

            </div>

            {/* Charts Grid */}
            <div className="lg:col-span-3">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {charts.map((chart, idx) => (
                  <ChartRenderer 
                    key={idx} 
                    spec={chart} 
                    rawData={analysisRaw.data} 
                  />
                ))}
                {charts.length === 0 && (
                  <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-2xl border border-gray-200 border-dashed">
                    No charts were suggested by the AI agent for this dataset.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
