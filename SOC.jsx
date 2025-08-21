import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, ShieldCheck, Zap, Activity, Clock, Play, Pause, RefreshCcw, Filter, Search, Siren } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell } from "recharts";

/**
 * SOC Command Center – Big Screen Dashboard
 * ------------------------------------------------------
 * • Beautiful, production-ready React + Tailwind + shadcn/ui.
 * • Dynamically updates with a simulated event stream (setInterval/WebSocket-ready).
 * • Visual workflow of TP (Triage/Playbook) Automation, KPIs, heatmaps, feeds, and more.
 * • Designed for wall displays: large typography, dense info, dark theme.
 *
 * How to use (in ChatGPT canvas):
 * 1) This file is a single React component; just render the default export.
 * 2) In your own app, drop this into a route like /soc and ensure Tailwind + shadcn/ui set up.
 * 3) Replace the mock stream with a real WebSocket/Server-Sent Events/REST polling.
 */

// ------ Utilities -----------------------------------------------------------
const fmt = (n) => new Intl.NumberFormat("en-IN").format(n);
const nowIso = () => new Date().toISOString();
const rr = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ------ Mock Data Generators (swap with live feed) --------------------------
const SOURCES = ["EDR", "Email GW", "WAF", "SIEM", "NDR", "CASB", "IAM", "Threat Intel"];
const SEVERITIES = ["Low", "Medium", "High", "Critical"];
const ATTACK_TECHNIQUES = [
  { id: "T1059", name: "Command & Scripting" },
  { id: "T1027", name: "Obfuscated/Compressed" },
  { id: "T1078", name: "Valid Accounts" },
  { id: "T1047", name: "WMI" },
  { id: "T1055", name: "Process Injection" },
  { id: "T1041", name: "Exfil over C2" },
  { id: "T1204", name: "User Execution" },
  { id: "T1566", name: "Phishing" },
  { id: "T1190", name: "Exploit Public-Facing" },
  { id: "T1210", name: "Exploitation of Remote Services" },
];

const PLAYBOOKS = [
  { id: "PB-EDR-Contain", label: "EDR: Isolate Host", color: "bg-emerald-500" },
  { id: "PB-EMAIL-Quarantine", label: "Email: Quarantine Sender", color: "bg-sky-500" },
  { id: "PB-FW-BlockIOC", label: "FW: Block IOC", color: "bg-fuchsia-500" },
  { id: "PB-IAM-ResetCreds", label: "IAM: Force Reset", color: "bg-amber-500" },
];

function genIncident(idSeed = rr(1000, 9999)) {
  const sev = pick(SEVERITIES);
  const src = pick(SOURCES);
  const t = pick(ATTACK_TECHNIQUES);
  const pb = pick(PLAYBOOKS);
  return {
    id: `INC-${idSeed}`,
    time: nowIso(),
    title: `${sev} alert from ${src}`,
    source: src,
    severity: sev,
    technique: t.id,
    techniqueName: t.name,
    asset: `HOST-${rr(101, 999)}`,
    user: `user${rr(1, 99)}@example.com`,
    status: "Triage",
    playbook: pb.id,
    playbookLabel: pb.label,
    sla: rr(15, 60), // minutes to close
  };
}

function bump(val, max = 100) {
  const n = val + rr(-5, 9);
  return Math.min(Math.max(n, 0), max);
}

// ------ Main Component ------------------------------------------------------
export default function SOCDashboard() {
  const [kpi, setKpi] = useState({
    mttd: 11, // minutes
    mttr: 47, // minutes
    alerts: 1324,
    automationRate: 78, // % auto-closed or auto-enriched
    riskScore: 62, // blended risk index
  });

  const [throughputSeries, setThroughputSeries] = useState(
    Array.from({ length: 24 }).map((_, i) => ({ hour: `${i}:00`, alerts: rr(20, 120), closed: rr(10, 100) }))
  );

  const [sourceMix, setSourceMix] = useState(
    SOURCES.map((name) => ({ name, value: rr(2, 18) }))
  );

  const [heat, setHeat] = useState(
    ATTACK_TECHNIQUES.map((t) => ({ ...t, hits: rr(0, 30) }))
  );

  const [incidents, setIncidents] = useState(
    Array.from({ length: 10 }).map((_, i) => genIncident(6000 + i))
  );

  const [playbookRuns, setPlaybookRuns] = useState([]);
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState("");

  // Simulated live stream (swap with WebSocket/SSE)
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      // 1) KPI drift
      setKpi((p) => ({
        mttd: bump(p.mttd, 25),
        mttr: bump(p.mttr, 120),
        alerts: p.alerts + rr(1, 8),
        automationRate: bump(p.automationRate, 95),
        riskScore: bump(p.riskScore, 100),
      }));

      // 2) Throughput
      setThroughputSeries((prev) => {
        const next = prev.slice(1);
        next.push({ hour: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), alerts: rr(30, 140), closed: rr(15, 120) });
        return next;
      });

      // 3) Source mix
      setSourceMix((prev) => prev.map((p) => ({ ...p, value: bump(p.value, 30) })));

      // 4) Heatmap
      setHeat((prev) => prev.map((h) => ({ ...h, hits: bump(h.hits, 40) })));

      // 5) New incident occasionally
      if (Math.random() < 0.6) {
        const inc = genIncident();
        setIncidents((prev) => [inc, ...prev].slice(0, 25));

        // Auto-run a playbook with some probability
        if (Math.random() < 0.75) {
          setPlaybookRuns((r) => [{
            id: `RUN-${rr(10000,99999)}`,
            time: nowIso(),
            playbook: inc.playbookLabel,
            incident: inc.id,
            result: pick(["Containment Applied", "Quarantine Success", "IOC Blocked", "Creds Reset", "Pending Human Approval"]),
          }, ...r].slice(0, 30));

          // Update incident status to Automated or Contained
          setIncidents((prev) => prev.map((x) => x.id === inc.id ? { ...x, status: pick(["Automated", "Contained", "Escalated"]) } : x));
        }
      }
    }, 1800);
    return () => clearInterval(t);
  }, [paused]);

  // Derived metrics
  const sevCounts = useMemo(() => {
    const base = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    incidents.forEach((i) => (base[i.severity]++));
    return base;
  }, [incidents]);

  const filteredIncidents = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return incidents;
    return incidents.filter((i) =>
      [i.id, i.title, i.source, i.severity, i.technique, i.techniqueName, i.asset, i.user, i.status, i.playbookLabel]
        .some((f) => String(f).toLowerCase().includes(q))
    );
  }, [filter, incidents]);

  // Colors (recharts Cells consume these)
  const PIE_COLORS = ["#60a5fa", "#22d3ee", "#34d399", "#f472b6", "#f59e0b", "#a78bfa", "#ef4444", "#14b8a6"];

  return (
    <div className="min-h-screen w-full bg-zinc-950 text-zinc-100 p-4 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Siren className="w-8 h-8 text-rose-400" />
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">SOC Command Center</h1>
          <Badge variant="outline" className="border-emerald-500 text-emerald-400">Live</Badge>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2 pr-2">
            <Search className="w-4 h-4 text-zinc-400" />
            <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter incidents, users, hosts, techniques…" className="h-9 w-[280px] bg-zinc-900 border-zinc-800" />
          </div>
          <Button variant="secondary" size="sm" onClick={() => setPaused((p) => !p)} className="bg-zinc-900 border border-zinc-800 hover:bg-zinc-800">
            {paused ? <><Play className="w-4 h-4 mr-2" />Resume</> : <><Pause className="w-4 h-4 mr-2" />Pause</>}
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4 mb-4">
        <KpiCard title="MTTD" value={`${kpi.mttd}m`} icon={<Activity />} hint="Mean Time to Detect (lower is better)" />
        <KpiCard title="MTTR" value={`${kpi.mttr}m`} icon={<Clock />} hint="Mean Time to Respond (lower is better)" />
        <KpiCard title="Alerts Today" value={fmt(kpi.alerts)} icon={<AlertTriangle />} hint="Total alerts ingested in the last 24h" />
        <KpiCard title="Automation" value={`${kpi.automationRate}%`} icon={<Zap />} hint="% of alerts auto-triaged/closed by playbooks" />
        <KpiCard title="Risk Index" value={kpi.riskScore} icon={<ShieldCheck />} hint="Blended enterprise risk score" />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Column 1 */}
        <div className="space-y-4">
          <Card className="bg-zinc-900/60 border-zinc-800">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between">
                <span>Alert Throughput</span>
                <Badge className="bg-sky-600">Realtime</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={throughputSeries} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="hour" stroke="#a1a1aa" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#a1a1aa" tick={{ fontSize: 12 }} />
                  <RTooltip contentStyle={{ background: '#0a0a0a', border: '1px solid #27272a', color: '#fafafa' }} />
                  <Area type="monotone" dataKey="alerts" name="Alerts" stroke="#60a5fa" fill="#1d4ed8" fillOpacity={0.25} />
                  <Area type="monotone" dataKey="closed" name="Closed" stroke="#34d399" fill="#065f46" fillOpacity={0.25} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/60 border-zinc-800">
            <CardHeader className="pb-2">
              <CardTitle>TP Automation – Playbooks</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              {PLAYBOOKS.map((p) => (
                <div key={p.id} className="rounded-2xl bg-zinc-950 border border-zinc-800 p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-zinc-300 font-medium">{p.label}</span>
                    <span className={`w-2.5 h-2.5 rounded-full ${p.color} shadow`} />
                  </div>
                  <div className="text-xs text-zinc-400">Last run: {rr(1,59)} min ago</div>
                  <Button size="sm" variant="secondary" className="mt-2 w-full bg-zinc-900 border border-zinc-800 hover:bg-zinc-800">
                    <Play className="w-4 h-4 mr-2" /> Run Now
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/60 border-zinc-800">
            <CardHeader className="pb-2">
              <CardTitle>Att&ck Heatmap</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-5 gap-2">
                {heat.map((h) => (
                  <div key={h.id} className="rounded-xl bg-zinc-950 border border-zinc-800 p-2">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>{h.id}</span>
                      <Badge variant="secondary" className="bg-zinc-900 border-zinc-800 text-zinc-300">{h.hits}</Badge>
                    </div>
                    <div className="mt-2 h-2 rounded w-full" style={{ background: `linear-gradient(90deg, #27272a ${Math.min(h.hits*2,100)}%, #18181b 0%)` }} />
                    <div className="mt-1 text-[11px] text-zinc-400 truncate">{h.name}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Column 2 */}
        <div className="space-y-4">
          <Card className="bg-zinc-900/60 border-zinc-800">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between">
                <span>Incidents</span>
                <div className="flex gap-2 text-xs">
                  <Badge className="bg-emerald-700">{sevCounts.Low} Low</Badge>
                  <Badge className="bg-sky-700">{sevCounts.Medium} Medium</Badge>
                  <Badge className="bg-amber-700">{sevCounts.High} High</Badge>
                  <Badge className="bg-rose-700">{sevCounts.Critical} Critical</Badge>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 max-h-[28rem] overflow-auto pr-1 custom-scroll">
              {filteredIncidents.map((i) => (
                <div key={i.id} className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 hover:bg-zinc-900/60 transition">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <SeverityPill sev={i.severity} />
                      <span className="font-medium">{i.title}</span>
                    </div>
                    <div className="text-xs text-zinc-400">{new Date(i.time).toLocaleTimeString()}</div>
                  </div>
                  <div className="mt-1 grid grid-cols-2 md:grid-cols-4 text-xs gap-2 text-zinc-300">
                    <span><b>INC:</b> {i.id}</span>
                    <span><b>Host:</b> {i.asset}</span>
                    <span><b>User:</b> {i.user}</span>
                    <span><b>Src:</b> {i.source}</span>
                    <span className="col-span-2"><b>MITRE:</b> {i.technique} — {i.techniqueName}</span>
                    <span><b>Status:</b> {i.status}</span>
                    <span><b>Playbook:</b> {i.playbookLabel}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/60 border-zinc-800">
            <CardHeader className="pb-2">
              <CardTitle>Workflow Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between text-xs text-zinc-300">
                {[
                  { icon: <AlertTriangle className="w-4 h-4" />, label: "Alert" },
                  { icon: <Search className="w-4 h-4" />, label: "Enrich" },
                  { icon: <Filter className="w-4 h-4" />, label: "Triage" },
                  { icon: <Zap className="w-4 h-4" />, label: "Contain" },
                  { icon: <ShieldCheck className="w-4 h-4" />, label: "Recover" },
                ].map((s, idx) => (
                  <div key={idx} className="flex-1 flex items-center">
                    <div className="flex flex-col items-center w-20">
                      <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center mb-1 border border-zinc-700">{s.icon}</div>
                      <div className="text-[11px] uppercase tracking-wide text-zinc-400">{s.label}</div>
                    </div>
                    {idx < 4 && <div className="h-[2px] flex-1 bg-gradient-to-r from-zinc-800 to-zinc-700" />}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Column 3 */}
        <div className="space-y-4">
          <Card className="bg-zinc-900/60 border-zinc-800">
            <CardHeader className="pb-2">
              <CardTitle>Source Mix</CardTitle>
            </CardHeader>
            <CardContent className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sourceMix} dataKey="value" nameKey="name" outerRadius={88}>
                    {sourceMix.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <RTooltip contentStyle={{ background: '#0a0a0a', border: '1px solid #27272a', color: '#fafafa' }} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/60 border-zinc-800">
            <CardHeader className="pb-2">
              <CardTitle>Playbook Run Log</CardTitle>
            </CardHeader>
            <CardContent className="max-h-[16rem] overflow-auto pr-1 custom-scroll">
              {playbookRuns.length === 0 && (
                <div className="text-sm text-zinc-400">No runs yet…</div>
              )}
              <div className="space-y-2">
                {playbookRuns.map((r) => (
                  <div key={r.id} className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{r.playbook}</span>
                      <span className="text-zinc-400">{new Date(r.time).toLocaleTimeString()}</span>
                    </div>
                    <div className="text-xs text-zinc-400">{r.result}</div>
                    <div className="text-xs text-zinc-500">Linked: {r.incident}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-zinc-900/60 border-zinc-800">
            <CardHeader className="pb-2">
              <CardTitle>SLA Gauge</CardTitle>
            </CardHeader>
            <CardContent>
              <SlaGauge value={Math.min(100, Math.max(0, 100 - kpi.mttr))} />
            </CardContent>
          </Card>
        </div>
      </div>

      <style jsx global>{`
        .custom-scroll::-webkit-scrollbar { height: 10px; width: 10px; }
        .custom-scroll::-webkit-scrollbar-thumb { background: #3f3f46; border-radius: 999px; }
        .custom-scroll::-webkit-scrollbar-track { background: #18181b; }
      `}</style>
    </div>
  );
}

function KpiCard({ title, value, icon, hint }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Card className="bg-zinc-900/60 border-zinc-800 hover:bg-zinc-900 transition">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wider text-zinc-400">{title}</div>
                  <div className="text-2xl font-semibold mt-1">{value}</div>
                </div>
                <div className="w-10 h-10 rounded-2xl bg-zinc-800 flex items-center justify-center border border-zinc-700">
                  {React.cloneElement(icon, { className: "w-5 h-5 text-zinc-200" })}
                </div>
              </div>
            </CardContent>
          </Card>
        </TooltipTrigger>
        <TooltipContent className="bg-zinc-900 border-zinc-800 text-zinc-200">
          {hint}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function SeverityPill({ sev }) {
  const map = {
    Low: "bg-zinc-800 text-zinc-200 border-zinc-700",
    Medium: "bg-sky-900/40 text-sky-300 border-sky-800",
    High: "bg-amber-900/40 text-amber-300 border-amber-800",
    Critical: "bg-rose-900/40 text-rose-300 border-rose-800",
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full border ${map[sev]}`}>{sev}</span>
  );
}

function SlaGauge({ value = 72 }) {
  // simple radial gauge using conic-gradient
  const angle = Math.round((value / 100) * 270); // 270deg sweep
  return (
    <div className="flex items-center justify-center py-6">
      <div className="relative w-40 h-40">
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: `conic-gradient(#22c55e ${angle}deg, #27272a ${angle}deg 270deg, transparent 0)`,
            mask: "radial-gradient(circle at 50% 50%, transparent 58%, black 59%)",
            WebkitMask: "radial-gradient(circle at 50% 50%, transparent 58%, black 59%)",
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center flex-col">
          <div className="text-3xl font-semibold">{value}%</div>
          <div className="text-xs text-zinc-400 uppercase tracking-wider">SLAs Met</div>
        </div>
      </div>
    </div>
  );
}
