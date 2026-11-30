const fs = require("fs");
const path = require("path");

const RESULTS_DIR = path.join(__dirname, "..", ".lighthouseci");
const HISTORY_FILE = path.join(__dirname, "history.json");
const REPORT_FILE = path.join(__dirname, "history.html");
const MAX_CHART_BARS = 20;
const BAR_WIDTH = 14;
const BAR_GAP = 3;

function extractScores(report) {
    const url = new URL(report.finalUrl || report.requestedUrl);
    const page = url.pathname + url.search;
    const perf = report.categories.performance.score;
    const fcp = report.audits["first-contentful-paint"].numericValue;
    const lcp = report.audits["largest-contentful-paint"].numericValue;
    const tbt = report.audits["total-blocking-time"].numericValue;
    const cls = report.audits["cumulative-layout-shift"].numericValue;
    const si = report.audits["speed-index"].numericValue;

    return {
        page,
        perf: Math.round(perf * 100),
        fcp: Math.round(fcp),
        lcp: Math.round(lcp),
        tbt: Math.round(tbt),
        cls: parseFloat(cls.toFixed(3)),
        si: Math.round(si),
    };
}

const files = fs.readdirSync(RESULTS_DIR).filter((f) => f.startsWith("lhr-") && f.endsWith(".json"));

if (files.length === 0) {
    console.log("No Lighthouse JSON reports found in .lighthouseci/");
    process.exit(0);
}

const history = fs.existsSync(HISTORY_FILE)
    ? JSON.parse(fs.readFileSync(HISTORY_FILE, "utf8"))
    : [];

const date = new Date().toISOString().slice(0, 19).replace("T", " ");
const results = [];

for (const file of files) {
    const report = JSON.parse(fs.readFileSync(path.join(RESULTS_DIR, file), "utf8"));
    results.push(extractScores(report));
}

history.push({ date, results });
fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));

function buildHtml(history) {
    const pages = [...new Set(history.flatMap((run) => run.results.map((r) => r.page)))].sort();

    const metrics = [
        { key: "perf", label: "Performance", unit: "/100", higherBetter: true, good: 90, warn: 50 },
        { key: "fcp", label: "FCP", unit: "ms", higherBetter: false, good: 1800, warn: 3000 },
        { key: "lcp", label: "LCP", unit: "ms", higherBetter: false, good: 2500, warn: 4000 },
        { key: "tbt", label: "TBT", unit: "ms", higherBetter: false, good: 200, warn: 600 },
        { key: "cls", label: "CLS", unit: "", higherBetter: false, good: 0.1, warn: 0.25 },
        { key: "si", label: "Speed Index", unit: "ms", higherBetter: false, good: 3400, warn: 4500 },
    ];

    function barColor(m, v) {
        if (m.higherBetter) {
            if (v >= m.good) return "#4ade80";
            if (v >= m.warn) return "#facc15";
            return "#f87171";
        }
        if (v <= m.good) return "#4ade80";
        if (v <= m.warn) return "#facc15";
        return "#f87171";
    }

    const chartWidth = MAX_CHART_BARS * (BAR_WIDTH + BAR_GAP);

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Lighthouse History — Phoniquest</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f0f17; color: #e0e0e0; padding: 32px; }
  h1 { font-size: 22px; font-weight: 600; margin-bottom: 4px; letter-spacing: 1px; }
  .subtitle { color: #888; font-size: 13px; margin-bottom: 32px; }
  .page-section { margin-bottom: 40px; }
  .page-title { font-size: 16px; font-weight: 600; color: #c0c0ff; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 1px solid #2a2a3a; }
  .metrics-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); gap: 16px; }
  .metric-card { background: #1a1a2e; border: 1px solid #2a2a3a; border-radius: 10px; padding: 16px; }
  .metric-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 12px; }
  .metric-label { font-size: 13px; color: #888; font-weight: 500; }
  .metric-value { font-size: 22px; font-weight: 700; }
  .metric-delta { font-size: 12px; margin-left: 6px; }
  .good { color: #4ade80; }
  .bad { color: #f87171; }
  .neutral { color: #888; }
  .spark-container { display: flex; gap: 4px; margin-top: 8px; height: 100px; }
  .spark-labels { display: flex; flex-direction: column; justify-content: space-between; align-items: flex-end; min-width: 36px; }
  .spark-gridline-label { font-size: 9px; color: #555; line-height: 1; }
  .spark-chart { position: relative; width: ${chartWidth}px; }
  .spark-gridlines { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between; pointer-events: none; }
  .spark-gridline-line { width: 100%; height: 1px; background: #2a2a3a; }
  .spark { display: flex; align-items: flex-end; gap: ${BAR_GAP}px; height: 100%; position: relative; z-index: 1; }
  .spark-bar { width: ${BAR_WIDTH}px; border-radius: 3px 3px 0 0; position: relative; }
  .spark-bar:hover::after { content: attr(data-tip); position: absolute; bottom: calc(100% + 4px); left: 50%; transform: translateX(-50%); background: #333; color: #fff; font-size: 11px; padding: 2px 6px; border-radius: 4px; white-space: nowrap; pointer-events: none; z-index: 2; }
  .chart-note { font-size: 10px; color: #555; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 32px; font-size: 13px; }
  th { text-align: left; padding: 8px 12px; color: #888; font-weight: 500; border-bottom: 1px solid #2a2a3a; }
  td { padding: 8px 12px; border-bottom: 1px solid #1a1a2e; }
  tr:hover td { background: #1a1a2e; }
  .run-date { color: #c0c0ff; }
  details { margin-top: 16px; }
  summary { cursor: pointer; color: #888; font-size: 13px; padding: 8px 0; user-select: none; }
  summary:hover { color: #c0c0ff; }
  summary::marker { color: #555; }
</style>
</head>
<body>
<h1>LIGHTHOUSE PERFORMANCE HISTORY</h1>
<p class="subtitle">${history.length} run${history.length !== 1 ? "s" : ""} recorded · Last run: ${history[history.length - 1].date}</p>

${pages.map((page) => {
    const pageRuns = history
        .map((run) => ({ date: run.date, scores: run.results.find((r) => r.page === page) }))
        .filter((r) => r.scores);

    const latest = pageRuns[pageRuns.length - 1]?.scores;
    const prev = pageRuns.length >= 2 ? pageRuns[pageRuns.length - 2].scores : null;
    const chartRuns = pageRuns.slice(-MAX_CHART_BARS);
    const truncated = pageRuns.length > MAX_CHART_BARS;

    return `<div class="page-section">
<div class="page-title">${page}</div>
<div class="metrics-grid">
${metrics.map((m) => {
    const values = chartRuns.map((r) => r.scores[m.key]);
    const max = Math.max(...values, 1);
    const curr = latest[m.key];
    const prevVal = prev ? prev[m.key] : null;
    const diff = prevVal !== null ? curr - prevVal : null;
    const deltaClass = diff === null || diff === 0 ? "neutral" : (m.higherBetter ? (diff > 0 ? "good" : "bad") : (diff < 0 ? "good" : "bad"));
    const deltaStr = diff === null ? "" : diff === 0 ? "=" : (diff > 0 ? "+" : "") + (m.key === "cls" ? diff.toFixed(3) : diff) + (m.unit === "/100" ? "" : m.unit);
    const displayVal = m.key === "cls" ? curr.toFixed(3) : (m.unit === "ms" && curr >= 1000 ? (curr / 1000).toFixed(1) + "s" : curr + (m.unit || ""));

    return `<div class="metric-card">
  <div class="metric-header">
    <span class="metric-label">${m.label}</span>
    <div>
      <span class="metric-value">${displayVal}</span>
      ${deltaStr ? `<span class="metric-delta ${deltaClass}">${deltaStr}</span>` : ""}
    </div>
  </div>
  <div class="spark-container">
    <div class="spark-labels">
      ${[1, 0.75, 0.5, 0.25, 0].map((frac) => {
          const val = max * frac;
          const label = m.key === "cls" ? val.toFixed(3) : (m.unit === "ms" && val >= 1000 ? (val / 1000).toFixed(1) + "s" : Math.round(val) + (m.unit === "/100" ? "" : (m.unit || "")));
          return `<span class="spark-gridline-label">${label}</span>`;
      }).join("")}
    </div>
    <div class="spark-chart">
      <div class="spark-gridlines">
        ${[0, 1, 2, 3, 4].map(() => `<div class="spark-gridline-line"></div>`).join("")}
      </div>
      <div class="spark">
        ${values.map((v, i) => {
            const h = Math.max(4, (v / max) * 100);
            const isLatest = i === values.length - 1;
            const baseColor = barColor(m, v);
            const color = isLatest ? baseColor : baseColor + "40";
            const tip = chartRuns[i].date + ": " + (m.key === "cls" ? v.toFixed(3) : v) + (m.unit === "/100" ? "" : m.unit);
            return `<div class="spark-bar" style="height:${h}px;background:${color}" data-tip="${tip}"></div>`;
        }).join("")}
      </div>
    </div>
  </div>
  ${truncated ? `<div class="chart-note">Showing last ${MAX_CHART_BARS} of ${pageRuns.length} runs</div>` : ""}
</div>`;
}).join("\n")}
</div>

<details>
<summary>Run history (${pageRuns.length} runs)</summary>
<table>
<thead><tr><th>Date</th><th>Perf</th><th>FCP</th><th>LCP</th><th>TBT</th><th>CLS</th><th>SI</th></tr></thead>
<tbody>
${pageRuns.slice().reverse().map((r) => {
    const s = r.scores;
    return `<tr><td class="run-date">${r.date}</td><td>${s.perf}</td><td>${s.fcp}ms</td><td>${s.lcp}ms</td><td>${s.tbt}ms</td><td>${s.cls.toFixed(3)}</td><td>${s.si}ms</td></tr>`;
}).join("\n")}
</tbody>
</table>
</details>
</div>`;
}).join("\n")}

</body>
</html>`;
}

fs.writeFileSync(REPORT_FILE, buildHtml(history));
console.log(`Logged ${results.length} result(s) — open lighthouse/history.html to view`);
