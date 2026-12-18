import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

export function buildDetailedAuditReport(payload: Record<string, unknown>): string {
  const summary = validateSkillInput(payload);
  const lines: string[] = [
    `# Audit Report: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `- Ready: ${summary.ready}`,
    `- Readiness: ${summary.readinessPercent}%`,
    `- Missing: ${summary.missingFields.join(", ") || "None"}`,
    "",
    "## Workflow Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((step, idx) => {
    lines.push(`${idx + 1}. **${step.stepTitle}**`);
    step.actions.forEach((a) => lines.push(`   - ${a}`));
  });
  lines.push("", "## Guardrails");
  SKILL_SPEC.rules.forEach((r) => lines.push(`- ${r}`));
  return lines.join("\n");
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
