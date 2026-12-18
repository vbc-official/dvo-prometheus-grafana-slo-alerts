<#
.SYNOPSIS
PowerShell runner for standalone skill repository dvo-prometheus-grafana-slo-alerts.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/dvo-prometheus-grafana-slo-alerts'
)

$ErrorActionPreference = 'Stop'
$SkillId = '137'
$SkillSlug = 'dvo-prometheus-grafana-slo-alerts'
$RepoUrl = 'https://github.com/vbc-official/dvo-prometheus-grafana-slo-alerts.git'

$RequiredInputs = @(
    @{ Field = 'Service SLIs & Targets'; Detail = 'Availability and latency thresholds (e.g., 99.9% non-5xx, 99% < 300ms over 30d).' },
    @{ Field = 'Metrics Endpoints'; Detail = 'Scrape targets, /metrics ports, and histogram bucket definitions.' },
    @{ Field = 'Alert Routing'; Detail = 'Alertmanager receivers (PagerDuty/Opsgenie for page, Slack for ticket) and grouping keys.' },
    @{ Field = 'Retention & Scale'; Detail = 'Scrape interval, retention period, and whether Thanos/Mimir/VictoriaMetrics is used.' }
)
$Checklist = @(
    'Prometheus scrape config and cardinality-safe relabeling rules',
    'Recording rules and multi-window burn-rate alerting rules',
    'promtool unit test suite passing for alert firing and non-firing cases',
    'Grafana JSON dashboard covering SLO burn, RED, and USE panels'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'SLO-Driven Monitoring with Prometheus, Grafana, and Low-Noise Alerts'
            Category = 'Cloud, DevOps & Platform'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
