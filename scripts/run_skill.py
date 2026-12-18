#!/usr/bin/env python3
"""Python runner and input validator for dvo-prometheus-grafana-slo-alerts."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
