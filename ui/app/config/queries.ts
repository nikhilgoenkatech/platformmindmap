// Foundation
export const DQL_OA_VERSION = `
smartscapeNodes "ONEAGENT"
| fields id, name, dt.agent.module.version, k8s.cluster.name
`;

export const DQL_AG_VERSION = `
smartscapeNodes "ACTIVEGATE"
| fields id, name, dt.active_gate.version, os.version, k8s.cluster.uid
`;

export const DQL_K8S_PRESENCE = `
smartscapeNodes "K8S_CLUSTER"
| summarize k8sClusters = count()
`;

export const DQL_OA_COVERAGE = `
fetch dt.entity.host, from: now()-1d, to: now()
| summarize totalHosts = count(), monitoredHosts = countIf(isNotNull(installerVersion))
| fieldsAdd coveragePct = round(toDouble(monitoredHosts)/toDouble(totalHosts)*100, decimals:1)
`;

export const DQL_HOST_GROUPS = `
smartscapeNodes "HOST"
| summarize total = count()
`;

export const DQL_TOPOLOGY_BREADTH = `
smartscapeNodes "*"
| summarize total = count(), byType = countDistinct(type)
`;

export const DQL_TAGGING = `
smartscapeNodes "HOST"
| fieldsAdd name, \`tags:environment\`, dt.cost.costcenter, dt.cost.product
| fields name, \`tags:environment\`, dt.cost.costcenter, dt.cost.product
| sort name asc
`;

export const DQL_SERVICE_DETECTION_V2 = `
smartscapeNodes SERVICE
| summarize yesServiceDetectionv2 = countIf(dt.service_detection.version == 2),
            noServiceDetectionv2 = countIf(dt.service_detection.version == 1)
| fieldsAdd hasServiceDetectionv2 = if(yesServiceDetectionv2 > 0, true, else: false)
`;

// Incident Lifecycle
export const DQL_RESOLUTION_TIME = `
fetch dt.davis.problems, from: now()-30d
| filter event.status == "CLOSED" and not(dt.davis.is_duplicate)
| summarize avgDurationMin = avg(toLong(resolved_problem_duration)) / 60000000000,
            total = count()
| fieldsAdd avgDurationMin = round(avgDurationMin, decimals:1),
            avgDurationHours = round(avgDurationMin / 60, decimals:2)
`;

export const DQL_RESOLUTION_TIME_BY_CATEGORY = `
fetch dt.davis.problems, from: now()-30d
| filter event.status == "CLOSED" and not(dt.davis.is_duplicate)
| summarize avgDurationMin = avg(toLong(resolved_problem_duration)) / 60000000000,
            total = count(),
  by: {event.category}
| fieldsAdd avgDurationMin = round(avgDurationMin, decimals:1),
            avgDurationHours = round(avgDurationMin / 60, decimals:2)
| sort avgDurationMin desc
`;

export const DQL_AI_CONTEXT = `
fetch dt.davis.problems, from: now()-30d
| filter not(dt.davis.is_duplicate)
| summarize total = count(),
            withRootCause = countIf(isNotNull(root_cause_entity_id)),
            withUserImpact = countIf(isNotNull(dt.davis.affected_users_count))
| fieldsAdd rootCauseRate = round(toDouble(withRootCause) / toDouble(total) * 100, decimals:1),
            userContextRate = round(toDouble(withUserImpact) / toDouble(total) * 100, decimals:1)
`;

export const DQL_RCA_BY_CATEGORY = `
fetch dt.davis.problems, from: now()-30d
| filter not(dt.davis.is_duplicate)
| summarize total = count(),
    withRootCause = countIf(isNotNull(root_cause_entity_id)),
    withUserImpact = countIf(isNotNull(dt.davis.affected_users_count)),
    by: {event.category}
| fieldsAdd rootCauseRate = round(toDouble(withRootCause) / toDouble(total) * 100, decimals:1),
    userContextRate = round(toDouble(withUserImpact) / toDouble(total) * 100, decimals:1)
| sort rootCauseRate asc
`;

export const DQL_WORKFLOW_RELIABILITY = `
fetch dt.system.events, from: now()-30d
| filter event.kind == "WORKFLOW_EVENT"
    and event.type == "WORKFLOW_EXECUTION"
    and dt.automation_engine.state.is_final == true
| summarize total = count(),
            successful = countIf(dt.automation_engine.state == "SUCCESS"),
            failed = countIf(dt.automation_engine.state == "ERROR")
| fieldsAdd successRate = round(toDouble(successful) / toDouble(total) * 100, decimals:1)
`;

// Experience & Security
export const DQL_SYNTHETIC = `
fetch dt.synthetic.events, from: now()-7d
| filter in(event.type, {"http_monitor_execution","browser_monitor_execution","clickpath_monitor_execution"})
| filter execution.type == "STANDARD"
| summarize count = count()
`;

export const DQL_VULN_VOLUME = `
fetch security.events, from: now()-7d
| filter event.type == "VULNERABILITY_STATE_REPORT_EVENT"
| summarize vulnTotal = count()
`;

export const DQL_VULN_SEVERITY = `
fetch security.events, from: now()-7d
| filter event.type == "VULNERABILITY_STATE_REPORT_EVENT"
| summarize total = count(), by: { vulnerability.risk.level }
`;

export const DQL_RUNTIME_PROTECTION = `
fetch security.events, from: now()-7d
| filter product.name == "Runtime Vulnerability Analytics"
| summarize runtimeEvents = count()
`;

// Cost & Optimisation
export const DQL_CONSUMPTION = `
fetch dt.system.events, from: now()-7d
| filter event.kind == "BILLING_USAGE_EVENT"
| filter not in(event.type, {"Automation Workflow","Security Posture Management",
    "Metrics - Ingest & Process","Traces - Ingest & Process"})
| fieldsAdd usage = coalesce(billed_gibibyte_hours, billed_host_hours, billed_msu_hours,
    billed_container_hours, billed_bytes, billed_sessions, billed_replay_sessions,
    billed_property_sessions, billed_pod_hours, billed_synthetic_action_count,
    billed_http_request_count, billed_test_result_ingestion_count, billed_invocations,
    \`database-instance-hours\`)
| fieldsAdd usage_unit = if(isNotNull(billed_gibibyte_hours), "GiB-hours",
    else: if(isNotNull(billed_host_hours), "host-hours",
    else: if(isNotNull(billed_bytes), "bytes", else: "other")))
| dedup {event.id, event.type}
| summarize billable_usage = sum(usage), by: {event.type, usage_unit}
| sort usage_unit asc, billable_usage desc
`;

export const DQL_QUERY_USAGE = `
fetch dt.system.events, from: -7d
| filter event.kind == "BILLING_USAGE_EVENT"
| filter in(event.type,
    "Log Management & Analytics - Query", "Events - Query", "Traces - Query", "Files - Query")
| dedup {event.id, event.type}
| fieldsAdd has_source = isNotNull(client.source)
| fieldsAdd has_app_ctx = isNotNull(client.application_context)
| summarize
    total_gib = sum(toDouble(billed_bytes) / 1073741824),
    with_source_gib = sum(if(has_source, toDouble(billed_bytes) / 1073741824, else: 0)),
    with_app_ctx_gib = sum(if(has_app_ctx, toDouble(billed_bytes) / 1073741824, else: 0)),
    by: {event.type}
| fieldsAdd source_coverage_pct = round(with_source_gib / total_gib * 100, decimals: 1)
| fieldsAdd app_ctx_coverage_pct = round(with_app_ctx_gib / total_gib * 100, decimals: 1)
| sort event.type asc
`;

export const DQL_LOG_INGEST = `
fetch dt.system.events, from: -7d
| filter event.kind == "BILLING_USAGE_EVENT"
| filter event.type == "Log Management & Analytics - Ingest & Process"
| dedup event.id
| summarize total_gib = sum(toDouble(billed_bytes) / 1073741824), by: { usage.bucket }
| sort total_gib desc
`;
