import React, { useEffect, useState } from 'react';
import { CloudRain, Thermometer, Droplets, MapPin, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';

const PRESET_CITIES = [
  { name: 'Kolkata', lat: 22.5726, lon: 88.3639 },
  { name: 'New Delhi', lat: 28.6139, lon: 77.209 },
  { name: 'Mumbai', lat: 19.076, lon: 72.8777 },
  { name: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
  { name: 'Chennai', lat: 13.0827, lon: 80.2707 },
  { name: 'Hyderabad', lat: 17.385, lon: 78.4867 },
  { name: 'Pune', lat: 18.5204, lon: 73.8567 },
  { name: 'Jaipur', lat: 26.9124, lon: 75.7873 },
];

const computeDiseaseRisks = (tempC, humidity, rainProb) => {
  const risks = [];
  if (humidity >= 75 && tempC >= 15 && tempC <= 26) {
    risks.push({
      level: 'High',
      disease: 'Tomato / Potato Late Blight',
      advice: 'Cool & humid air favors fungal spores. Avoid overhead watering.',
    });
  }
  if (humidity >= 68 && tempC >= 24 && tempC <= 32) {
    risks.push({
      level: 'Moderate',
      disease: 'Bacterial Leaf Spot & Early Blight',
      advice: 'Warm humidity speeds bacterial spread. Ensure good leaf airflow.',
    });
  }
  if (rainProb >= 55) {
    risks.push({
      level: 'Moderate',
      disease: 'Rice Blast / Citrus Canker',
      advice: 'Rain splashing spreads spores. Inspect lower leaves after rain.',
    });
  }
  if (humidity >= 55 && humidity < 75 && tempC >= 20 && tempC <= 28 && rainProb < 40) {
    risks.push({
      level: 'Moderate',
      disease: 'Powdery Mildew',
      advice: 'Dry warm days with mild humidity can trigger powdery mildew.',
    });
  }
  if (risks.length === 0) {
    risks.push({
      level: 'Low',
      disease: 'Low Fungal / Bacterial Risk',
      advice: 'Current weather looks favorable. Continue routine leaf checks.',
    });
  }
  return risks;
};

const WeatherRiskWidget = () => {
  const [city, setCity] = useState(PRESET_CITIES[0]);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [usingGps, setUsingGps] = useState(false);

  const fetchWeather = async (lat, lon, label) => {
    setLoading(true);
    setError('');
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&hourly=precipitation_probability&forecast_days=1`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Weather API unavailable');
      const data = await res.json();
      const temp = Math.round(data.current?.temperature_2m ?? 0);
      const humidity = Math.round(data.current?.relative_humidity_2m ?? 0);
      const wind = Math.round(data.current?.wind_speed_10m ?? 0);
      const probs = data.hourly?.precipitation_probability || [];
      const rainProb = probs.length > 0 ? Math.max(...probs.slice(0, 12)) : 0;

      setWeather({
        location: label,
        temp,
        humidity,
        wind,
        rainProb,
        risks: computeDiseaseRisks(temp, humidity, rainProb),
      });
    } catch {
      setError('Could not load live weather right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(city.lat, city.lon, city.name);
  }, [city]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in this browser.');
      return;
    }
    setUsingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUsingGps(false);
        fetchWeather(pos.coords.latitude, pos.coords.longitude, 'Your Location');
      },
      () => {
        setUsingGps(false);
        setError('Location permission denied. Pick a city from the dropdown.');
      },
      { timeout: 8000 }
    );
  };

  const topRisk = weather?.risks?.[0];
  const isHigh = topRisk?.level === 'High';
  const isMod = topRisk?.level === 'Moderate';

  return (
    <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
            <CloudRain className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Weather Disease Risk Alert</h3>
            <p className="text-[11px] text-slate-500">Live Open-Meteo Forecast (Free, No Key)</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={city.name}
            onChange={(e) => {
              const found = PRESET_CITIES.find((c) => c.name === e.target.value);
              if (found) setCity(found);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
          >
            {PRESET_CITIES.map((c) => (
              <option key={c.name} value={c.name}>{c.name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={usingGps}
            title="Use my GPS location"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <MapPin className="w-3.5 h-3.5" />
            {usingGps ? 'Locating...' : 'GPS'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-6 flex items-center justify-center text-xs text-slate-400 gap-2">
          <RefreshCw className="w-4 h-4 animate-spin" /> Loading live weather...
        </div>
      ) : error ? (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-300 text-xs font-semibold">
          {error}
        </div>
      ) : weather ? (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 text-center">
              <Thermometer className="w-4 h-4 text-amber-500 mx-auto mb-1" />
              <p className="text-lg font-black">{weather.temp}°C</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Temp</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 text-center">
              <Droplets className="w-4 h-4 text-sky-500 mx-auto mb-1" />
              <p className="text-lg font-black">{weather.humidity}%</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Humidity</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 text-center">
              <CloudRain className="w-4 h-4 text-indigo-500 mx-auto mb-1" />
              <p className="text-lg font-black">{weather.rainProb}%</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Rain Risk</p>
            </div>
          </div>

          <div className="space-y-2">
            {weather.risks.map((risk, i) => (
              <div
                key={i}
                className={`p-3.5 rounded-2xl border flex items-start gap-3 ${
                  risk.level === 'High'
                    ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/70'
                    : risk.level === 'Moderate'
                      ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/70'
                      : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70'
                }`}
              >
                {risk.level === 'Low' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${isHigh ? 'text-rose-600' : isMod ? 'text-amber-600' : 'text-amber-600'}`} />
                )}
                <div className="text-xs">
                  <p className="font-extrabold text-slate-900 dark:text-white">
                    {risk.level} Risk: {risk.disease}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 mt-0.5">{risk.advice}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default WeatherRiskWidget;
