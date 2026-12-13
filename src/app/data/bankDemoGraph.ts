/** Stable graph fixture mirrored from saas_platform/backend/demo/demo_bank.json. */
export const BANK_DEMO_GRAPH = {
  name: 'Global Bank Infrastructure',
  nodes: [
    { id: 'fw-ext', label: 'External Firewall', type: 'firewall', zone: 'PUBLIC', cvss: 0 },
    { id: 'lb-web', label: 'Web Load Balancer', type: 'webserver', zone: 'DMZ', cvss: 2.1 },
    { id: 'web-main', label: 'Online Banking Portal', type: 'webserver', zone: 'DMZ', cvss: 4.5 },
    { id: 'app-core', label: 'Core Banking App', type: 'appserver', zone: 'PRIVATE', cvss: 0 },
    { id: 'db-prod', label: 'High-Value Transaction DB', type: 'database', zone: 'PRIVATE', cvss: 0 },
    { id: 'cache-redis', label: 'Session Cache', type: 'appserver', zone: 'PRIVATE', cvss: 8.1 },
  ],
  edges: [
    { source: 'fw-ext', target: 'lb-web', riskLevel: 'LOW' },
    { source: 'lb-web', target: 'web-main', riskLevel: 'LOW' },
    { source: 'web-main', target: 'app-core', riskLevel: 'MEDIUM' },
    { source: 'app-core', target: 'db-prod', riskLevel: 'LOW' },
    { source: 'app-core', target: 'cache-redis', riskLevel: 'HIGH' },
  ],
} as const;
