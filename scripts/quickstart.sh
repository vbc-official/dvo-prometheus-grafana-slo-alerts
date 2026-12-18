#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="137"
SKILL_SLUG="dvo-prometheus-grafana-slo-alerts"
REPO_URL="https://github.com/vbc-official/dvo-prometheus-grafana-slo-alerts.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Service SLIs & Targets" "Availability and latency thresholds (e.g., 99.9% non-5xx, 99% < 300ms over 30d)."
  printf '  - %s: %s\n' "Metrics Endpoints" "Scrape targets, /metrics ports, and histogram bucket definitions."
  printf '  - %s: %s\n' "Alert Routing" "Alertmanager receivers (PagerDuty/Opsgenie for page, Slack for ticket) and grouping keys."
  printf '  - %s: %s\n' "Retention & Scale" "Scrape interval, retention period, and whether Thanos/Mimir/VictoriaMetrics is used."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Prometheus scrape config and cardinality-safe relabeling rules"
  printf '%s\n' "2. [ ] Recording rules and multi-window burn-rate alerting rules"
  printf '%s\n' "3. [ ] promtool unit test suite passing for alert firing and non-firing cases"
  printf '%s\n' "4. [ ] Grafana JSON dashboard covering SLO burn, RED, and USE panels"
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
