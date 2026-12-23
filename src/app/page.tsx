'use client';

import React, { useState } from 'react';
import { Search, Map as MapIcon, Loader2 } from 'lucide-react';
import DynamicGraph from '@/components/DynamicGraph';

export default function Home() {
  const [word, setWord] = useState('');
  const [depth, setDepth] = useState(1);
  const [loading, setLoading] = useState(false);
  const [graphData, setGraphData] = useState<any>(null);
  const [error, setError] = useState('');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!word) return;

    setLoading(true);
    setError('');
    setGraphData(null);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word, depth }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Une erreur est survenue');
      }

      setGraphData(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col font-sans">
      {/* Header */}
      <header className="px-8 py-6 border-b border-slate-800 bg-slate-900/50 backdrop-blur-xl z-10">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-600/20 text-blue-400 rounded-xl">
              <MapIcon size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Interdépendances</h1>
              <p className="text-slate-400 text-sm">Explorez les liens entre les concepts</p>
            </div>
          </div>

          <form onSubmit={handleGenerate} className="flex flex-wrap items-center gap-4 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-slate-500" />
              </div>
              <input
                type="text"
                placeholder="Entrez un mot clé (ex: Internet)"
                className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg pl-10 pr-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all placeholder:text-slate-500"
                value={word}
                onChange={(e) => setWord(e.target.value)}
              />
            </div>
            
            <div className="flex items-center gap-3 bg-slate-800 border border-slate-700 px-4 py-2 rounded-lg">
              <label htmlFor="depth" className="text-sm font-medium text-slate-300">Profondeur :</label>
              <select
                id="depth"
                value={depth}
                onChange={(e) => setDepth(Number(e.target.value))}
                className="bg-slate-700 border-none text-white text-sm rounded focus:ring-0 focus:outline-none cursor-pointer p-1"
              >
                <option value={1}>1 (Direct)</option>
                <option value={2}>2 (Détaillé)</option>
                <option value={3}>3 (Profond)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading || !word}
              className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/50 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-lg font-medium transition-all shadow-lg shadow-blue-900/20 flex items-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin h-5 w-5" /> : 'Générer'}
            </button>
          </form>
        </div>
      </header>

      {/* Main Graph Area */}
      <main className="flex-1 p-6 relative overflow-hidden flex flex-col">
        {error && (
          <div className="absolute top-8 left-1/2 -translate-x-1/2 z-20 bg-red-500/10 border border-red-500/50 text-red-400 px-6 py-3 rounded-lg flex items-center gap-3 backdrop-blur-md shadow-xl">
            <span className="font-semibold">Erreur:</span> {error}
          </div>
        )}

        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="relative">
              <div className="w-24 h-24 border-4 border-slate-800 rounded-full animate-pulse"></div>
              <div className="w-24 h-24 border-4 border-blue-500 border-t-transparent rounded-full animate-spin absolute top-0 left-0"></div>
            </div>
            <h2 className="text-xl font-medium text-slate-300 mt-8 mb-2">Analyse par DeepSeek...</h2>
            <p className="text-slate-500 max-w-md text-center">
              Veuillez patienter pendant que l'intelligence artificielle trouve les liens d'interdépendance pour "{word}".
            </p>
          </div>
        ) : !graphData ? (
          <div className="flex-1 flex flex-col items-center justify-center opacity-40">
            <MapIcon size={80} className="text-slate-600 mb-6" />
            <h2 className="text-2xl font-semibold text-slate-400">Aucune carte générée</h2>
            <p className="text-slate-500 mt-2">Entrez un mot dans la barre de recherche pour commencer.</p>
          </div>
        ) : (
          <div className="flex-1 w-full relative">
            {/* Guide tooltip */}
            <div className="absolute top-4 left-4 z-10 bg-slate-900/80 backdrop-blur border border-slate-700 text-slate-300 text-xs px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
              Passez la souris sur une ligne pour voir l'explication. Vous pouvez zoomer et glisser les noeuds.
            </div>
            <DynamicGraph data={graphData} />
          </div>
        )}
      </main>
    </div>
  );
}
