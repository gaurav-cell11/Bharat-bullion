import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp, MapPin, Calculator, Gem, RefreshCw, Server,
  Search, ArrowRightLeft, CheckCircle2, AlertCircle, X
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid
} from 'recharts';

const FALLBACK_DATA = {
  source: 'FALLBACK_BENCHMARK',
  lastUpdatedIst: 'Demo Mode (Connect Spring Boot API)',
  usdToInr: 84.80,
  internationalGoldUsdOz: 2660.00,
  internationalSilverUsdOz: 31.20,
  cities: [
    { city: 'Mumbai', state: 'Maharashtra', gold24k10g: 78150, gold22k10g: 71640, gold18k10g: 58610, silver1kg: 92400, silver10g: 924 },
    { city: 'Delhi', state: 'Delhi', gold24k10g: 78300, gold22k10g: 71780, gold18k10g: 58730, silver1kg: 92600, silver10g: 926 },
    { city: 'Lucknow', state: 'Uttar Pradesh', gold24k10g: 78330, gold22k10g: 71800, gold18k10g: 58750, silver1kg: 92700, silver10g: 927 },
    { city: 'Bengaluru', state: 'Karnataka', gold24k10g: 78270, gold22k10g: 71750, gold18k10g: 58700, silver1kg: 92650, silver10g: 927 },
    { city: 'Chennai', state: 'Tamil Nadu', gold24k10g: 78600, gold22k10g: 72050, gold18k10g: 58950, silver1kg: 93600, silver10g: 936 },
    { city: 'Hyderabad', state: 'Telangana', gold24k10g: 78290, gold22k10g: 71770, gold18k10g: 58720, silver1kg: 93500, silver10g: 935 },
    { city: 'Kolkata', state: 'West Bengal', gold24k10g: 78250, gold22k10g: 71730, gold18k10g: 58690, silver1kg: 92550, silver10g: 926 },
    { city: 'Ahmedabad', state: 'Gujarat', gold24k10g: 78230, gold22k10g: 71710, gold18k10g: 58670, silver1kg: 92500, silver10g: 925 },
    { city: 'Jaipur', state: 'Rajasthan', gold24k10g: 78320, gold22k10g: 71790, gold18k10g: 58740, silver1kg: 92650, silver10g: 927 },
    { city: 'Pune', state: 'Maharashtra', gold24k10g: 78200, gold22k10g: 71680, gold18k10g: 58650, silver1kg: 92500, silver10g: 925 },
    { city: 'Patna', state: 'Bihar', gold24k10g: 78360, gold22k10g: 71830, gold18k10g: 58770, silver1kg: 92750, silver10g: 928 },
    { city: 'Chandigarh', state: 'Chandigarh', gold24k10g: 78310, gold22k10g: 71780, gold18k10g: 58730, silver1kg: 92600, silver10g: 926 },
    { city: 'Kochi', state: 'Kerala', gold24k10g: 78470, gold22k10g: 71930, gold18k10g: 58850, silver1kg: 93500, silver10g: 935 },
    { city: 'Bhopal', state: 'Madhya Pradesh', gold24k10g: 78340, gold22k10g: 71810, gold18k10g: 58760, silver1kg: 92680, silver10g: 927 },
    { city: 'Guwahati', state: 'Assam', gold24k10g: 78410, gold22k10g: 71880, gold18k10g: 58810, silver1kg: 92850, silver10g: 929 }
  ],
  tenDayHistory: [
    { date: '01 Dec', gold24k: 77210, silver1kg: 91300 },
    { date: '02 Dec', gold24k: 77520, silver1kg: 91700 },
    { date: '03 Dec', gold24k: 77370, silver1kg: 91500 },
    { date: '04 Dec', gold24k: 77840, silver1kg: 92000 },
    { date: '05 Dec', gold24k: 78310, silver1kg: 92600 },
    { date: '06 Dec', gold24k: 77920, silver1kg: 92100 },
    { date: '07 Dec', gold24k: 78230, silver1kg: 92500 },
    { date: '08 Dec', gold24k: 77760, silver1kg: 91900 },
    { date: '09 Dec', gold24k: 77990, silver1kg: 92200 },
    { date: '10 Dec', gold24k: 78150, silver1kg: 92400 }
  ]
};

const fmtINR = (val) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val || 0);

export default function App() {
  const defaultApiUrl = import.meta.env.VITE_API_URL || localStorage.getItem('bb_api_url') || '';
  const [apiUrl, setApiUrl] = useState(defaultApiUrl);
  const [tempApiUrl, setTempApiUrl] = useState(defaultApiUrl);
  const [showApiModal, setShowApiModal] = useState(false);

  const [dashboard, setDashboard] = useState(FALLBACK_DATA);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const [selectedCityName, setSelectedCityName] = useState('Lucknow');
  const [citySearch, setCitySearch] = useState('');
  const [goldGrams, setGoldGrams] = useState(10);
  const [chartMetal, setChartMetal] = useState('gold24k');

  // 3-City Comparator
  const [compareCities, setCompareCities] = useState(['Mumbai', 'Delhi', 'Lucknow']);

  // GST Calculator
  const [calcKarat, setCalcKarat] = useState('22k');
  const [calcGrams, setCalcGrams] = useState(10);
  const [makingPct, setMakingPct] = useState(12);

  // 4C Diamond Estimator
  const [diaType, setDiaType] = useState('natural');
  const [diaCarat, setDiaCarat] = useState(1.0);
  const [diaColor, setDiaColor] = useState('F');
  const [diaClarity, setDiaClarity] = useState('VVS2');
  const [diaCut, setDiaCut] = useState('Excellent');

  const fetchRates = async (targetUrl = apiUrl) => {
    if (!targetUrl) return;
    setLoading(true);
    setApiError('');
    try {
      const cleanUrl = targetUrl.endsWith('/api/v1/rates/all')
        ? targetUrl
        : `${targetUrl.replace(/\/+$/, '')}/api/v1/rates/all`;
      const res = await fetch(cleanUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && Array.isArray(data.cities) && data.cities.length > 0) {
        setDashboard(data);
      } else {
        throw new Error('Unexpected response format');
      }
    } catch (err) {
      setApiError(`Backend unreachable (${err.message}). Showing fallback rates.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (apiUrl) fetchRates(apiUrl);
  }, [apiUrl]);

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return dashboard.cities;
    return dashboard.cities.filter(
      (c) => c.city.toLowerCase().includes(q) || c.state.toLowerCase().includes(q)
    );
  }, [dashboard.cities, citySearch]);

  const currentCity = useMemo(() => {
    return (
      dashboard.cities.find((c) => c.city.toLowerCase() === selectedCityName.toLowerCase()) ||
      dashboard.cities[0]
    );
  }, [dashboard.cities, selectedCityName]);

  // GST Calculations
  const gstBill = useMemo(() => {
    const rate10g =
      calcKarat === '24k' ? currentCity.gold24k10g
        : calcKarat === '18k' ? currentCity.gold18k10g
          : currentCity.gold22k10g;
    const metalValue = (rate10g / 10) * calcGrams;
    const makingCharges = metalValue * (makingPct / 100);
    const subTotal = metalValue + makingCharges;
    const gst = subTotal * 0.03;
    return { metalValue, makingCharges, gst, total: subTotal + gst };
  }, [currentCity, calcKarat, calcGrams, makingPct]);

  // 4C Diamond Calculation
  const diamondEstimate = useMemo(() => {
    const basePerCarat = diaType === 'natural' ? 380000 : 62000;
    const colorMult = { D: 1.25, E: 1.18, F: 1.1, G: 1.0, H: 0.9, I: 0.82 }[diaColor] || 1;
    const clarityMult = { IF: 1.35, VVS1: 1.22, VVS2: 1.12, VS1: 1.0, VS2: 0.92, SI1: 0.8 }[diaClarity] || 1;
    const cutMult = { Excellent: 1.12, 'Very Good': 1.0, Good: 0.88 }[diaCut] || 1;
    const caratPremium = Math.pow(diaCarat, 1.45);
    const price = basePerCarat * caratPremium * colorMult * clarityMult * cutMult;
    return { low: price * 0.92, high: price * 1.08 };
  }, [diaType, diaCarat, diaColor, diaClarity, diaCut]);

  const isLive = dashboard.source === 'LIVE_METALPRICE_API';

  const handleSaveApi = () => {
    const trimmed = tempApiUrl.trim();
    setApiUrl(trimmed);
    if (trimmed) localStorage.setItem('bb_api_url', trimmed);
    else localStorage.removeItem('bb_api_url');
    setShowApiModal(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-16">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-400 to-yellow-600 flex items-center justify-center text-slate-950 font-black">
              BB
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-amber-400 leading-none">
                BharatBullion
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">All-India Gold, Silver & Diamond Tracker</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${
                isLive
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              {isLive ? 'LIVE API' : 'BENCHMARK MODE'}
            </span>

            <button
              onClick={() => setShowApiModal(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 transition"
            >
              <Server className="w-3.5 h-3.5 text-amber-400" />
              Spring Boot API
            </button>

            {apiUrl && (
              <button
                onClick={() => fetchRates(apiUrl)}
                disabled={loading}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700"
                title="Refresh Rates"
              >
                <RefreshCw className={`w-4 h-4 text-amber-400 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 mt-6 space-y-8">
        {apiError && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{apiError}</span>
          </div>
        )}

        {/* City Selector & Market Bar */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-center bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
          <div className="lg:col-span-2 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                placeholder="Search city or state..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="flex items-center gap-2 flex-1">
              <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
              <select
                value={currentCity.city}
                onChange={(e) => setSelectedCityName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm focus:outline-none focus:border-amber-500"
              >
                {filteredCities.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city}, {c.state}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="text-xs text-slate-400 lg:text-right space-y-1">
            <div>Updated: <span className="text-slate-200 font-medium">{dashboard.lastUpdatedIst}</span></div>
            <div>Spot: <span className="text-amber-300">${dashboard.internationalGoldUsdOz}/oz</span> | USD/INR: <span className="text-slate-200">₹{dashboard.usdToInr}</span></div>
          </div>
        </section>

        {/* Rate Cards + Unit Switch */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-400" />
              Today&apos;s Rates in {currentCity.city}
            </h2>
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              {[1, 8, 10, 100].map((g) => (
                <button
                  key={g}
                  onClick={() => setGoldGrams(g)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                    goldGrams === g ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {g}g
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-gradient-to-b from-amber-500/15 to-slate-900 border border-amber-500/30">
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">24K Gold (99.9%)</div>
              <div className="text-2xl font-extrabold mt-2">{fmtINR((currentCity.gold24k10g / 10) * goldGrams)}</div>
              <div className="text-xs text-slate-400 mt-1">per {goldGrams} gram{goldGrams > 1 ? 's' : ''} (Excl. 3% GST)</div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
              <div className="text-xs font-semibold uppercase tracking-wider text-yellow-300">22K Gold (916 Hallmark)</div>
              <div className="text-2xl font-extrabold mt-2">{fmtINR((currentCity.gold22k10g / 10) * goldGrams)}</div>
              <div className="text-xs text-slate-400 mt-1">per {goldGrams} gram{goldGrams > 1 ? 's' : ''}</div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
              <div className="text-xs font-semibold uppercase tracking-wider text-orange-300">18K Gold (750)</div>
              <div className="text-2xl font-extrabold mt-2">{fmtINR((currentCity.gold18k10g / 10) * goldGrams)}</div>
              <div className="text-xs text-slate-400 mt-1">per {goldGrams} gram{goldGrams > 1 ? 's' : ''}</div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 border border-slate-700/80">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">Silver (999 Fine)</div>
              <div className="text-2xl font-extrabold mt-2">{fmtINR(currentCity.silver1kg)}</div>
              <div className="text-xs text-slate-400 mt-1">per 1 kg ({fmtINR(currentCity.silver10g)} / 10g)</div>
            </div>
          </div>
        </section>

        {/* 10-Day Trend Chart */}
        <section className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold">10-Day Price Trend</h2>
              <p className="text-xs text-slate-400">Benchmark movement across India</p>
            </div>
            <div className="flex gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setChartMetal('gold24k')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  chartMetal === 'gold24k' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'
                }`}
              >
                24K Gold (10g)
              </button>
              <button
                onClick={() => setChartMetal('silver1kg')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  chartMetal === 'silver1kg' ? 'bg-slate-200 text-slate-950' : 'text-slate-400'
                }`}
              >
                Silver (1kg)
              </button>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dashboard.tenDayHistory}>
                <defs>
                  <linearGradient id="bullionFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chartMetal === 'gold24k' ? '#f59e0b' : '#cbd5e1'} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={chartMetal === 'gold24k' ? '#f59e0b' : '#cbd5e1'} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} domain={['auto', 'auto']} tickFormatter={(v) => `₹${(v / 1000).toFixed(1)}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                  formatter={(value) => [fmtINR(value), chartMetal === 'gold24k' ? '24K Gold (10g)' : 'Silver (1kg)']}
                />
                <Area
                  type="monotone"
                  dataKey={chartMetal}
                  stroke={chartMetal === 'gold24k' ? '#f59e0b' : '#e2e8f0'}
                  strokeWidth={2.5}
                  fill="url(#bullionFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 3-City Comparator */}
        <section className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-bold">3-City Rate Comparator</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[0, 1, 2].map((idx) => (
              <select
                key={idx}
                value={compareCities[idx]}
                onChange={(e) => {
                  const next = [...compareCities];
                  next[idx] = e.target.value;
                  setCompareCities(next);
                }}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm"
              >
                {dashboard.cities.map((c) => (
                  <option key={c.city} value={c.city}>{c.city}</option>
                ))}
              </select>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase">
                  <th className="py-2.5 pr-4">City</th>
                  <th className="py-2.5 px-3">24K (10g)</th>
                  <th className="py-2.5 px-3">22K (10g)</th>
                  <th className="py-2.5 px-3">18K (10g)</th>
                  <th className="py-2.5 pl-3">Silver (1kg)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {compareCities.map((name, i) => {
                  const c = dashboard.cities.find((item) => item.city === name) || dashboard.cities[0];
                  return (
                    <tr key={`${c.city}-${i}`}>
                      <td className="py-3 pr-4 font-semibold text-amber-300">{c.city}</td>
                      <td className="py-3 px-3">{fmtINR(c.gold24k10g)}</td>
                      <td className="py-3 px-3">{fmtINR(c.gold22k10g)}</td>
                      <td className="py-3 px-3">{fmtINR(c.gold18k10g)}</td>
                      <td className="py-3 pl-3">{fmtINR(c.silver1kg)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* GST Calculator & 4C Diamond Estimator */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Jewellery GST Bill Calculator */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
            <div className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-amber-400" />
              <h2 className="text-base font-bold">Jewellery GST Bill Calculator ({currentCity.city})</h2>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-slate-400">Purity</label>
                <select
                  value={calcKarat}
                  onChange={(e) => setCalcKarat(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm"
                >
                  <option value="22k">22K (916)</option>
                  <option value="24k">24K (Coin)</option>
                  <option value="18k">18K</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400">Weight (g)</label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={calcGrams}
                  onChange={(e) => setCalcGrams(Math.max(0, Number(e.target.value)))}
                  className="mt-1 w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Making (%)</label>
                <input
                  type="number"
                  min="0"
                  max="40"
                  value={makingPct}
                  onChange={(e) => setMakingPct(Math.max(0, Number(e.target.value)))}
                  className="mt-1 w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Gold Value ({calcGrams}g {calcKarat.toUpperCase()})</span>
                <span>{fmtINR(gstBill.metalValue)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Making Charges ({makingPct}%)</span>
                <span>{fmtINR(gstBill.makingCharges)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>GST (3% on Jewellery)</span>
                <span>{fmtINR(gstBill.gst)}</span>
              </div>
              <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-base text-amber-400">
                <span>Final Payable Bill</span>
                <span>{fmtINR(gstBill.total)}</span>
              </div>
            </div>
          </div>

          {/* 4C Diamond Estimator */}
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
            <div className="flex items-center gap-2">
              <Gem className="w-5 h-5 text-sky-400" />
              <h2 className="text-base font-bold">4C Diamond Price Estimator</h2>
            </div>

            <div className="flex gap-2">
              {['natural', 'lab'].map((t) => (
                <button
                  key={t}
                  onClick={() => setDiaType(t)}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition ${
                    diaType === t
                      ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {t === 'natural' ? 'Natural GIA/IGI' : 'Lab-Grown (CVD/HPHT)'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-xs text-slate-400">Carat</label>
                <input
                  type="number"
                  min="0.2"
                  max="5"
                  step="0.1"
                  value={diaCarat}
                  onChange={(e) => setDiaCarat(Math.max(0.1, Number(e.target.value)))}
                  className="mt-1 w-full px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Color</label>
                <select value={diaColor} onChange={(e) => setDiaColor(e.target.value)} className="mt-1 w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm">
                  {['D', 'E', 'F', 'G', 'H', 'I'].map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400">Clarity</label>
                <select value={diaClarity} onChange={(e) => setDiaClarity(e.target.value)} className="mt-1 w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm">
                  {['IF', 'VVS1', 'VVS2', 'VS1', 'VS2', 'SI1'].map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400">Cut</label>
                <select value={diaCut} onChange={(e) => setDiaCut(e.target.value)} className="mt-1 w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm">
                  {['Excellent', 'Very Good', 'Good'].map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-xs text-slate-400">Estimated Indian Retail Range (Excl. 3% GST)</div>
              <div className="text-xl font-extrabold text-sky-300 mt-1">
                {fmtINR(diamondEstimate.low)} – {fmtINR(diamondEstimate.high)}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Spring Boot API Modal */}
      {showApiModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Server className="w-4 h-4 text-amber-400" />
                Connect Spring Boot Backend
              </h3>
              <button onClick={() => setShowApiModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Paste your deployed Render backend URL (e.g. <code>https://bharat-bullion-api.onrender.com</code>). Leave empty for offline benchmark mode.
            </p>
            <input
              type="url"
              value={tempApiUrl}
              onChange={(e) => setTempApiUrl(e.target.value)}
              placeholder="https://bharat-bullion-api.onrender.com"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-amber-500"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowApiModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveApi}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                Save & Connect
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
