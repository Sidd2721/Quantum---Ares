import React, { createContext, useContext, useState, useCallback } from 'react';
import { normalizeApiError } from '../../services/api';
import { scanService } from '../../services/scan.service';

interface GraphState {
    sessionName: string;
    sessionId: string | null;
    nodes: any[];
    edges: any[];
    violations: any[];
    violationDetails: any[];
    qviDetails: any[];
    scores: {
        zeroTrust: number;
        quantumVuln: number;
        attackPath: number;
        supplyChain: number;
        compliance: number;
    };
    metadata: any;
    loading: boolean;
    error: string | null;
}

interface GraphContextType extends GraphState {
    loadSession: (sessionId: string) => Promise<void>;
    refreshScores: () => Promise<void>;
    loadScenario: (name: string) => void;
}

const GraphContext = createContext<GraphContextType | undefined>(undefined);

export function GraphProvider({ children }: { children: React.ReactNode }) {
    const [state, setState] = useState<GraphState>({
        sessionName: 'No Session Selected',
        sessionId: null,
        nodes: [],
        edges: [],
        violations: [],
        violationDetails: [],
        qviDetails: [],
        scores: { zeroTrust: 0, quantumVuln: 0, attackPath: 0, supplyChain: 0, compliance: 0 },
        metadata: {},
        loading: false,
        error: null
    });

    const loadSession = useCallback(async (id: string) => {
        setState((current) => ({ ...current, loading: true, error: null }));
        try {
            const data = await scanService.detail(id);
            const raw = data as any;
            setState({
                sessionId: id,
                sessionName: data.name || 'Validation Session',
                nodes: (data.graph_json?.nodes || []).map((node: any) => ({ ...node, label: node.label || node.name, cvss: node.cvss_live || 0 })),
                edges: (data.graph_json?.edges || []).map((edge: any) => ({
                    ...edge,
                    source: edge.source || edge.source_id,
                    target: edge.target || edge.target_id,
                    attackPath: (raw.attack_paths || []).some((attack: any) =>
                        attack.path?.includes(edge.source || edge.source_id) && attack.path?.includes(edge.target || edge.target_id)
                    ),
                })),
                violations: data.findings || [],
                violationDetails: data.findings?.map((v: any) => ({
                    id: v.rule_id,
                    title: v.title || v.description || v.rule_id,
                    description: v.description || '',
                    severity: v.severity,
                    mitreId: v.mitre_technique_id || v.mitre_id || '—',
                    mitreName: v.mitre_name || '—',
                    node: v.node_id || v.affected_node_ids?.[0],
                    complianceClauses: v.compliance_clauses || v.standard_mappings || [],
                    engine: v.engine,
                    remediation: v.remediation_steps || v.remediation
                })) || [],
                qviDetails: (raw.ai_opinions?.qvi_results || []).map((q: any) => ({
                    node: q.node_id,
                    algo: q.algorithm,
                    qvi: q.qvi_score,
                    rec: q.recommendation,
                    priority: q.priority
                })) || [],
                scores: {
                    zeroTrust: data.score_breakdown?.zt_score || 0,
                    quantumVuln: data.score_breakdown?.qvi || 0,
                    attackPath: data.score_breakdown?.attack_path_score || 0,
                    supplyChain: data.score_breakdown?.supply_chain_score || 0,
                    compliance: data.score_breakdown?.compliance_score || 0,
                },
                metadata: { ...data.risk_summary, ...data.ai_opinions },
                loading: false,
                error: null,
            });
        } catch (error) {
            setState((current) => ({ ...current, loading: false, error: normalizeApiError(error).message }));
            throw error;
        }
    }, []);

    const refreshScores = useCallback(async () => {
        if (state.sessionId) {
            await loadSession(state.sessionId);
        }
    }, [state.sessionId, loadSession]);

    const loadScenario = useCallback((name: string) => {
        void name;
    }, []);

    return (
        <GraphContext.Provider value={{ ...state, loadSession, refreshScores, loadScenario }}>
            {children}
        </GraphContext.Provider>
    );
}

export function useGraphContext() {
    const context = useContext(GraphContext);
    if (context === undefined) {
        throw new Error('useGraphContext must be used within a GraphProvider');
    }
    return context;
}
