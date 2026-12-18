#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
  "id": "137",
  "slug": "dvo-prometheus-grafana-slo-alerts",
  "title": "SLO-Driven Monitoring with Prometheus, Grafana, and Low-Noise Alerts",
  "description": "Implements Prometheus metrics instrumentation, recording rules, Grafana RED/USE dashboards, and multi-window burn-rate SLO alerts that eliminate alert fatigue.",
  "category": "Cloud, DevOps & Platform",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Service SLIs & Targets",
      "detail": "Availability and latency thresholds (e.g., 99.9% non-5xx, 99% < 300ms over 30d)."
    },
    {
      "field": "Metrics Endpoints",
      "detail": "Scrape targets, /metrics ports, and histogram bucket definitions."
    },
    {
      "field": "Alert Routing",
      "detail": "Alertmanager receivers (PagerDuty/Opsgenie for page, Slack for ticket) and grouping keys."
    },
    {
      "field": "Retention & Scale",
      "detail": "Scrape interval, retention period, and whether Thanos/Mimir/VictoriaMetrics is used."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Standardize RED Metrics and Cardinality",
      "actions": [
        "Instrument Rate, Errors, and Duration histograms (with route templates like /users/:id, never raw /users/123).",
        "Configure Prometheus scrape_configs with relabel_configs and metric_relabel_configs to drop noisy metrics."
      ]
    },
    {
      "stepTitle": "Create Recording Rules for Expensive Queries",
      "actions": [
        "Pre-compute 5m, 30m, 1h, and 6h error ratios and P95/P99 latencies via Prometheus recording rules.",
        "Reference recording rules in Grafana dashboards and Alertmanager rules for fast evaluation."
      ]
    },
    {
      "stepTitle": "Author Multi-Window Burn-Rate Alerts",
      "actions": [
        "Implement fast-burn page alerts (e.g., 14.4x burn rate over 1h AND 5m) and slow-burn ticket alerts (3x over 6h AND 30m).",
        "Include runbook_url, summary, and dashboard_url annotations on every alert."
      ]
    },
    {
      "stepTitle": "Build Actionable Grafana Dashboards",
      "actions": [
        "Create a top-level SLO & Error Budget row, followed by RED metrics (RPS, Error %, Latency percentiles) and USE (CPU, Mem, Disk, Network).",
        "Use template variables ($cluster, $namespace, $service) for drill-down."
      ]
    },
    {
      "stepTitle": "Validate Rules with promtool and Alert Injection",
      "actions": [
        "Run promtool check rules and promtool test rules with unit test YAML fixtures.",
        "Verify Alertmanager routing, deduplication, and inhibition rules deliver to the right Slack/PagerDuty channels."
      ]
    }
  ],
  "rules": [
    "Error budget for 99.9% SLO over 30 days = 0.1% = 43.2 minutes of total downtime equivalent.",
    "Fast-burn page threshold: burn_rate = 14.4 consumes 2% of 30d budget in 1 hour.",
    "Never put unbounded values (UUID, IP, email, full query string) in Prometheus metric labels."
  ],
  "pitfalls": [
    "Paging on static CPU > 80% alerts that auto-resolve in 2 minutes and train engineers to ignore pages.",
    "Computing histogram_quantile() over raw counters with misaligned rate() windows in Grafana without recording rules.",
    "Missing 'for:' or short-window confirmation on burn-rate alerts, causing transient 1-scrape glitches to page."
  ],
  "checklist": [
    "Prometheus scrape config and cardinality-safe relabeling rules",
    "Recording rules and multi-window burn-rate alerting rules",
    "promtool unit test suite passing for alert firing and non-firing cases",
    "Grafana JSON dashboard covering SLO burn, RED, and USE panels"
  ]
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
