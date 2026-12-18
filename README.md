# SLO-Driven Monitoring with Prometheus, Grafana, and Low-Noise Alerts (Giám sát theo SLO với Prometheus, Grafana và cảnh báo ít nhiễu)

> **Category / Danh mục:** Cloud, DevOps & Platform | **Repository:** `vbc-official/dvo-prometheus-grafana-slo-alerts` | **License:** MIT

- **EN:** Implements Prometheus metrics instrumentation, recording rules, Grafana RED/USE dashboards, and multi-window burn-rate SLO alerts that eliminate alert fatigue.
- **VI:** **Giám sát theo SLO với Prometheus, Grafana và cảnh báo ít nhiễu** - Thiết lập thu thập chỉ số Prometheus, recording rule, dashboard RED/USE trên Grafana và cảnh báo SLO burn-rate đa cửa sổ giúp loại bỏ mệt mỏi vì cảnh báo giả.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **SLO-Driven Monitoring with Prometheus, Grafana, and Low-Noise Alerts** (**Giám sát theo SLO với Prometheus, Grafana và cảnh báo ít nhiễu**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- On-call engineers suffer from noisy CPU/memory threshold alerts that page without user impact.
- Establishing formal SLIs (availability, latency) and SLOs (e.g., 99.9% monthly) with error-budget burn alerts.
- Prometheus queries time out on high-cardinality labels or long-range Grafana dashboards.

**Sample Prompts (EN / VI):**
- *"Use `dvo-prometheus-grafana-slo-alerts` to execute SLO-Driven Monitoring with Prometheus, Grafana, and Low-Noise Alerts for my current project."*
- *"Áp dụng skill `dvo-prometheus-grafana-slo-alerts` (Giám sát theo SLO với Prometheus, Grafana và cảnh báo ít nhiễu) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for SLO-Driven Monitoring with Prometheus, Grafana, and Low-Noise Alerts."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Alert on symptoms (user-facing SLO error budget burn), not causes (transient CPU spikes).
- Use multi-window, multi-burn-rate alerting (e.g., 2% budget in 1h + 5m, 5% budget in 6h + 30m) to balance fast detection and low false positives.
- Keep metric label cardinality strictly bounded (no user IDs, request IDs, or raw URLs with IDs in Prometheus labels).

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Service SLIs & Targets** | Availability and latency thresholds (e.g., 99.9% non-5xx, 99% < 300ms over 30d). |
| **Metrics Endpoints** | Scrape targets, /metrics ports, and histogram bucket definitions. |
| **Alert Routing** | Alertmanager receivers (PagerDuty/Opsgenie for page, Slack for ticket) and grouping keys. |
| **Retention & Scale** | Scrape interval, retention period, and whether Thanos/Mimir/VictoriaMetrics is used. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Service SLIs & Targets": "<Availability and latency thresholds (e.g., 99.9%>",
  "Metrics Endpoints": "<Scrape targets, /metrics ports, and histogram bu>",
  "Alert Routing": "<Alertmanager receivers (PagerDuty/Opsgenie for p>",
  "Retention & Scale": "<Scrape interval, retention period, and whether T>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Standardize RED Metrics and Cardinality
  - Instrument Rate, Errors, and Duration histograms (with route templates like /users/:id, never raw /users/123).
  - Configure Prometheus scrape_configs with relabel_configs and metric_relabel_configs to drop noisy metrics.

### Step 2: Create Recording Rules for Expensive Queries
  - Pre-compute 5m, 30m, 1h, and 6h error ratios and P95/P99 latencies via Prometheus recording rules.
  - Reference recording rules in Grafana dashboards and Alertmanager rules for fast evaluation.

### Step 3: Author Multi-Window Burn-Rate Alerts
  - Implement fast-burn page alerts (e.g., 14.4x burn rate over 1h AND 5m) and slow-burn ticket alerts (3x over 6h AND 30m).
  - Include runbook_url, summary, and dashboard_url annotations on every alert.

### Step 4: Build Actionable Grafana Dashboards
  - Create a top-level SLO & Error Budget row, followed by RED metrics (RPS, Error %, Latency percentiles) and USE (CPU, Mem, Disk, Network).
  - Use template variables ($cluster, $namespace, $service) for drill-down.

### Step 5: Validate Rules with promtool and Alert Injection
  - Run promtool check rules and promtool test rules with unit test YAML fixtures.
  - Verify Alertmanager routing, deduplication, and inhibition rules deliver to the right Slack/PagerDuty channels.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Error budget for 99.9% SLO over 30 days = 0.1% = 43.2 minutes of total downtime equivalent.
- Fast-burn page threshold: burn_rate = 14.4 consumes 2% of 30d budget in 1 hour.
- Never put unbounded values (UUID, IP, email, full query string) in Prometheus metric labels.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Paging on static CPU > 80% alerts that auto-resolve in 2 minutes and train engineers to ignore pages.
- [!] Computing histogram_quantile() over raw counters with misaligned rate() windows in Grafana without recording rules.
- [!] Missing 'for:' or short-window confirmation on burn-rate alerts, causing transient 1-scrape glitches to page.

### Verification Checklist
- [ ] Prometheus scrape config and cardinality-safe relabeling rules
- [ ] Recording rules and multi-window burn-rate alerting rules
- [ ] promtool unit test suite passing for alert firing and non-firing cases
- [ ] Grafana JSON dashboard covering SLO burn, RED, and USE panels

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/dvo-prometheus-grafana-slo-alerts.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\dvo-prometheus-grafana-slo-alerts` (Windows) or `~/.gemini/config/plugins/dvo-prometheus-grafana-slo-alerts` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/dvo-prometheus-grafana-slo-alerts/` into `.agents/skills/dvo-prometheus-grafana-slo-alerts` or `.claude/skills/dvo-prometheus-grafana-slo-alerts`.

### Repository Layout / Cấu trúc tệp
```text
dvo-prometheus-grafana-slo-alerts/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/dvo-prometheus-grafana-slo-alerts/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
