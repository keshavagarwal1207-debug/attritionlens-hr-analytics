import { useMemo, useState } from 'react';
import { Globe2, MapPin, GitCompareArrows, Filter } from 'lucide-react';
import type { AnalyticsSummary, LocationStat } from '../types/hr';
import { TiltCard3D } from './TiltCard3D';

interface GlobalWorkforceIntelligenceProps {
  analytics: AnalyticsSummary;
  selectedLocation: string;
  onSelectLocation: (loc: string) => void;
}

// Verified real-world lat/lon lookup for standard cities only (never invents coordinates for unknown names)
const KNOWN_CITY_COORDS: Record<string, { lat: number; lon: number }> = {
  bengaluru: { lat: 12.97, lon: 77.59 },
  bangalore: { lat: 12.97, lon: 77.59 },
  mumbai: { lat: 19.07, lon: 72.87 },
  'delhi ncr': { lat: 28.61, lon: 77.2 },
  delhi: { lat: 28.61, lon: 77.2 },
  'new delhi': { lat: 28.61, lon: 77.2 },
  gurgaon: { lat: 28.45, lon: 77.02 },
  gurugram: { lat: 28.45, lon: 77.02 },
  noida: { lat: 28.53, lon: 77.39 },
  hyderabad: { lat: 17.38, lon: 78.48 },
  pune: { lat: 18.52, lon: 73.85 },
  chennai: { lat: 13.08, lon: 80.27 },
  kolkata: { lat: 22.57, lon: 88.36 },
  ahmedabad: { lat: 23.02, lon: 72.57 },
  'new york': { lat: 40.71, lon: -74.0 },
  'san francisco': { lat: 37.77, lon: -122.41 },
  chicago: { lat: 41.87, lon: -87.62 },
  austin: { lat: 30.26, lon: -97.74 },
  seattle: { lat: 47.6, lon: -122.33 },
  boston: { lat: 42.36, lon: -71.05 },
  'los angeles': { lat: 34.05, lon: -118.24 },
  atlanta: { lat: 33.74, lon: -84.38 },
  dallas: { lat: 32.77, lon: -96.79 },
  london: { lat: 51.5, lon: -0.12 },
  dublin: { lat: 53.34, lon: -6.26 },
  berlin: { lat: 52.52, lon: 13.4 },
  paris: { lat: 48.85, lon: 2.35 },
  amsterdam: { lat: 52.36, lon: 4.9 },
  singapore: { lat: 1.35, lon: 103.81 },
  tokyo: { lat: 35.67, lon: 139.65 },
  sydney: { lat: -33.86, lon: 151.2 },
  toronto: { lat: 43.65, lon: -79.38 },
  dubai: { lat: 25.2, lon: 55.27 },
};

function projectEquirectangular(lat: number, lon: number, width: number, height: number) {
  const x = ((lon + 180) / 360) * width;
  const y = ((90 - lat) / 180) * height;
  return { x, y };
}

export function GlobalWorkforceIntelligence({
  analytics,
  selectedLocation,
  onSelectLocation,
}: GlobalWorkforceIntelligenceProps) {
  const { locationStats, totalEmployees, overallAttritionRate } = analytics;
  const [inspectedLoc, setInspectedLoc] = useState<string | null>(null);
  const [compareA, setCompareA] = useState<string>('');
  const [compareB, setCompareB] = useState<string>('');

  const { mappedLocations, unmappedLocations } = useMemo(() => {
    const mapped: (LocationStat & { x: number; y: number })[] = [];
    const unmapped: LocationStat[] = [];
    for (const loc of locationStats) {
      const coords = KNOWN_CITY_COORDS[loc.location.toLowerCase().trim()];
      if (coords) {
        const pt = projectEquirectangular(coords.lat, coords.lon, 800, 380);
        mapped.push({ ...loc, x: pt.x, y: pt.y });
      } else {
        unmapped.push(loc);
      }
    }
    return { mappedLocations: mapped, unmappedLocations: unmapped };
  }, [locationStats]);

  const activeDetail =
    locationStats.find((l) => l.location === (inspectedLoc ?? selectedLocation)) ??
    locationStats[0] ??
    null;

  const locNames = locationStats.map((l) => l.location);
  const resolvedA = locNames.includes(compareA) ? compareA : locNames[0] ?? '';
  const resolvedB = locNames.includes(compareB) ? compareB : locNames[1] ?? locNames[0] ?? '';
  const statA = locationStats.find((l) => l.location === resolvedA) ?? null;
  const statB = locationStats.find((l) => l.location === resolvedB) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Globe2 className="w-5 h-5 text-blue-600 dark:text-cyan-300" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Global Workforce Intelligence
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Location-wise headcount distribution, attrition rates, and side-by-side hub comparisons using actual dataset locations.
          </p>
        </div>
        <span className="text-xs font-mono-tabular text-slate-500 dark:text-cyan-300">
          {locationStats.length} active {locationStats.length === 1 ? 'location' : 'locations'}
        </span>
      </div>

      {/* Standard Geographic Map + Clickable Location Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Standard Geographic Distribution Map
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any location marker to inspect details · Coordinates shown only for recognized cities
              </p>
            </div>
            {selectedLocation !== 'All' && (
              <button
                type="button"
                onClick={() => onSelectLocation('All')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-cyan-300 hover:underline cursor-pointer"
              >
                <Filter className="w-3 h-3" />
                <span>Clear Location Filter ({selectedLocation})</span>
              </button>
            )}
          </div>

          <div className="relative w-full rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 bg-[#EFF6FF] dark:bg-[#061022]">
            <svg
              viewBox="0 0 800 380"
              className="w-full h-auto"
              role="img"
              aria-label="Global workforce location distribution map"
            >
              {/* Subtle Latitude / Longitude Graticule */}
              {[95, 190, 285].map((y) => (
                <line
                  key={`lat-${y}`}
                  x1="0"
                  y1={y}
                  x2="800"
                  y2={y}
                  className="stroke-slate-300/60 dark:stroke-white/5"
                  strokeDasharray="3 4"
                />
              ))}
              {[160, 320, 480, 640].map((x) => (
                <line
                  key={`lon-${x}`}
                  x1={x}
                  y1="0"
                  x2={x}
                  y2="380"
                  className="stroke-slate-300/60 dark:stroke-white/5"
                  strokeDasharray="3 4"
                />
              ))}

              {/* Simplified Continental Landmasses (Equirectangular Projection) */}
              <g className="fill-slate-300/80 dark:fill-[#15284A] stroke-slate-400/40 dark:stroke-cyan-400/15">
                {/* North America */}
                <path d="M90,65 L235,55 L265,95 L220,145 L185,175 L150,155 L115,120 Z" />
                {/* South America */}
                <path d="M210,195 L270,210 L285,260 L250,335 L225,330 L215,255 Z" />
                {/* Europe */}
                <path d="M365,65 L455,58 L475,95 L430,115 L375,112 Z" />
                {/* Africa */}
                <path d="M375,128 L455,130 L485,185 L455,270 L415,280 L390,210 L365,165 Z" />
                {/* Asia */}
                <path d="M465,60 L665,55 L705,110 L655,165 L595,185 L545,165 L485,135 Z" />
                {/* India Subcontinent */}
                <path d="M545,135 L585,138 L575,195 L555,190 Z" />
                {/* Australia */}
                <path d="M645,235 L725,235 L735,290 L670,300 L640,275 Z" />
              </g>

              {/* Mapped Location Markers */}
              {mappedLocations.map((loc) => {
                const isActive = activeDetail?.location === loc.location;
                const r = Math.max(6, Math.min(16, 5 + (loc.employees / Math.max(1, totalEmployees)) * 32));
                const highRisk = loc.attritionRate >= overallAttritionRate;

                return (
                  <g
                    key={loc.location}
                    className="cursor-pointer"
                    onClick={() => setInspectedLoc(loc.location)}
                  >
                    <circle
                      cx={loc.x}
                      cy={loc.y}
                      r={r + 6}
                      fill={highRisk ? '#22D3EE' : '#3B82F6'}
                      opacity={isActive ? 0.35 : 0.16}
                    />
                    <circle
                      cx={loc.x}
                      cy={loc.y}
                      r={r}
                      fill={isActive ? '#8B5CF6' : highRisk ? '#22D3EE' : '#3B82F6'}
                      stroke="#FFFFFF"
                      strokeWidth={1.8}
                    />
                    <text
                      x={loc.x}
                      y={loc.y - r - 5}
                      textAnchor="middle"
                      className="fill-slate-900 dark:fill-white text-[10px] font-semibold"
                    >
                      {loc.location} ({loc.attritionRate.toFixed(1)}%)
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {unmappedLocations.length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/10">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                Non-Geocoded Dataset Locations (Coordinates Not Invented)
              </p>
              <div className="flex flex-wrap gap-2">
                {unmappedLocations.map((loc) => (
                  <button
                    key={loc.location}
                    type="button"
                    onClick={() => setInspectedLoc(loc.location)}
                    className={`px-3 py-1.5 rounded-xl text-xs border transition-colors cursor-pointer ${
                      activeDetail?.location === loc.location
                        ? 'border-blue-500 dark:border-cyan-400 bg-blue-50 dark:bg-cyan-500/15 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {loc.location} · {loc.employees} staff · {loc.attritionRate.toFixed(1)}%
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Clickable Location Inspector */}
        <TiltCard3D
          glowColor="cyan"
          className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
        >
          {activeDetail ? (
            <div className="flex flex-col justify-between h-full space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-blue-600 dark:text-cyan-300" />
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {activeDetail.location}
                    </h3>
                  </div>
                  <span className="text-xs font-mono-tabular font-bold text-blue-600 dark:text-cyan-300">
                    {activeDetail.attritionRate.toFixed(1)}% rate
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Click a map hub or card below to switch location detail
                </p>

                <dl className="mt-4 space-y-2.5 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-white/10">
                    <dt className="text-slate-500 dark:text-slate-400">Employees</dt>
                    <dd className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      {activeDetail.employees.toLocaleString()} (
                      {totalEmployees > 0
                        ? ((activeDetail.employees / totalEmployees) * 100).toFixed(1)
                        : '0.0'}
                      %)
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-white/10">
                    <dt className="text-slate-500 dark:text-slate-400">Total Exits</dt>
                    <dd className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      {activeDetail.exits.toLocaleString()} ({activeDetail.voluntaryExits} vol ·{' '}
                      {activeDetail.involuntaryExits} invol)
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-white/10">
                    <dt className="text-slate-500 dark:text-slate-400">Avg. Tenure of Leavers</dt>
                    <dd className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      {activeDetail.avgTenureLeavers !== null
                        ? `${activeDetail.avgTenureLeavers.toFixed(1)} yrs`
                        : 'N/A'}
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-white/10">
                    <dt className="text-slate-500 dark:text-slate-400">Overtime Share</dt>
                    <dd className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      {activeDetail.overtimeRate !== null
                        ? `${activeDetail.overtimeRate.toFixed(1)}%`
                        : 'N/A'}
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-white/10">
                    <dt className="text-slate-500 dark:text-slate-400">High-Performer Exits</dt>
                    <dd className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      {activeDetail.highPerformerExits}
                    </dd>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <dt className="text-slate-500 dark:text-slate-400">Top Exit Reason</dt>
                    <dd className="font-semibold text-slate-900 dark:text-cyan-300 text-right">
                      {activeDetail.topExitReason}
                    </dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={() =>
                  onSelectLocation(
                    selectedLocation === activeDetail.location ? 'All' : activeDetail.location
                  )
                }
                className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 transition-colors cursor-pointer"
              >
                {selectedLocation === activeDetail.location
                  ? 'Clear Dashboard Location Filter'
                  : `Filter Dashboard by ${activeDetail.location}`}
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No location records available in active selection.
            </p>
          )}
        </TiltCard3D>
      </div>

      {/* Location Distribution Cards + Side-by-Side Location Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
            Location-Wise Workforce & Attrition Breakdown
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">Location</th>
                  <th className="py-2 px-3 text-right">Employees</th>
                  <th className="py-2 px-3 text-right">Exits</th>
                  <th className="py-2 px-3 text-right">Attrition Rate</th>
                  <th className="py-2 pl-3 text-right">Top Exit Driver</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {locationStats.map((loc) => (
                  <tr
                    key={loc.location}
                    onClick={() => setInspectedLoc(loc.location)}
                    className={`cursor-pointer transition-colors ${
                      activeDetail?.location === loc.location
                        ? 'bg-blue-50/70 dark:bg-cyan-500/10'
                        : 'hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white">
                      {loc.location}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                      {loc.employees.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                      {loc.exits.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-blue-600 dark:text-cyan-300">
                      {loc.attritionRate.toFixed(1)}%
                    </td>
                    <td className="py-2.5 pl-3 text-right text-slate-600 dark:text-slate-300">
                      {loc.topExitReason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Compare Two Locations */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5">
          <div className="flex items-center gap-2 mb-3">
            <GitCompareArrows className="w-4 h-4 text-blue-600 dark:text-cyan-300" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Compare Locations Side by Side
            </h3>
          </div>

          {locationStats.length < 2 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6">
              Select All Locations in the filter bar or upload a multi-location dataset to compare hubs.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  aria-label="First location to compare"
                  value={resolvedA}
                  onChange={(e) => setCompareA(e.target.value)}
                  className="h-9 px-2.5 text-xs bg-slate-50 dark:bg-[#071124] border border-slate-300 dark:border-white/15 rounded-xl text-slate-900 dark:text-white"
                >
                  {locNames.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Second location to compare"
                  value={resolvedB}
                  onChange={(e) => setCompareB(e.target.value)}
                  className="h-9 px-2.5 text-xs bg-slate-50 dark:bg-[#071124] border border-slate-300 dark:border-white/15 rounded-xl text-slate-900 dark:text-white"
                >
                  {locNames.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>

              {statA && statB && (
                <div className="space-y-2 text-xs">
                  {[
                    {
                      label: 'Headcount',
                      a: statA.employees.toLocaleString(),
                      b: statB.employees.toLocaleString(),
                    },
                    {
                      label: 'Exits',
                      a: statA.exits.toLocaleString(),
                      b: statB.exits.toLocaleString(),
                    },
                    {
                      label: 'Attrition Rate',
                      a: `${statA.attritionRate.toFixed(1)}%`,
                      b: `${statB.attritionRate.toFixed(1)}%`,
                    },
                    {
                      label: 'Avg. Leaver Tenure',
                      a:
                        statA.avgTenureLeavers !== null
                          ? `${statA.avgTenureLeavers.toFixed(1)} yrs`
                          : 'N/A',
                      b:
                        statB.avgTenureLeavers !== null
                          ? `${statB.avgTenureLeavers.toFixed(1)} yrs`
                          : 'N/A',
                    },
                    {
                      label: 'High-Perf Exits',
                      a: statA.highPerformerExits.toLocaleString(),
                      b: statB.highPerformerExits.toLocaleString(),
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-3 py-1.5 border-b border-slate-100 dark:border-white/10"
                    >
                      <span className="text-slate-500 dark:text-slate-400">{row.label}</span>
                      <span className="text-right font-mono-tabular font-semibold text-blue-600 dark:text-cyan-300">
                        {row.a}
                      </span>
                      <span className="text-right font-mono-tabular font-semibold text-violet-600 dark:text-violet-300">
                        {row.b}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
