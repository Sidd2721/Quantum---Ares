import { useCallback, useEffect, useState } from 'react';
import { normalizeApiError } from '../../services/api';
import { scanService } from '../../services/scan.service';

export interface SessionRow {
    id: string;
    name: string;
    status: string;
    score: number;
    security_index: number;
    date: string | null;
    violations_count: number;
    report_id?: string;
}

export const useSessions = () => {
    const [sessions, setSessions] = useState<SessionRow[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchSessions = useCallback(async (query?: string) => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await scanService.list(1, 50, query);
            setSessions((response.scans || []).map((session) => ({
                id: session.id,
                name: session.name,
                status: session.status,
                score: session.security_index || 0,
                security_index: session.security_index || 0,
                date: session.created_at,
                violations_count: 0,
            })));
        } catch (error) {
            setError(normalizeApiError(error).message);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const validateInfra = async (formData: FormData) => {
        const response = await scanService.queue(formData);
        return response.scan_id;
    };

    const getSessionDetails = async (id: string) => {
        return scanService.detail(id);
    };

    useEffect(() => {
        void fetchSessions();
    }, [fetchSessions]);

    return { sessions, isLoading, error, fetchSessions, validateInfra, getSessionDetails };
};
