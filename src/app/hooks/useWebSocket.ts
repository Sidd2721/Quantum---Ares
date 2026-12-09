import { useState, useEffect } from 'react';
import api from '../../lib/api';

const ENGINES_ORDER = ['zero_trust', 'quantum', 'attack_path', 'supply_chain', 'compliance'];

export const useWebSocket = (sessionId: string | null) => {
    const [progress, setProgress] = useState(0);
    const [engineStatuses, setEngineStatuses] = useState<Record<string, string>>({});
    const [isComplete, setIsComplete] = useState(false);
    const [finalScore, setFinalScore] = useState<number | null>(null);
    useEffect(() => {
        if (!sessionId) return;
        let active = true;
        let timer: ReturnType<typeof setTimeout> | null = null;
        setProgress(0);
        setEngineStatuses(Object.fromEntries(ENGINES_ORDER.map((engine) => [engine, 'PENDING'])));
        setIsComplete(false);
        setFinalScore(null);

        const poll = async () => {
            try {
                const response = await api.get(`/sessions/${sessionId}/status`);
                if (!active) return;
                const status = response.data.status as string;
                const complete = status === 'COMPLETE';
                setProgress(response.data.progress ?? (complete ? 100 : 0));
                setEngineStatuses(Object.fromEntries(ENGINES_ORDER.map((engine) => [engine, complete ? 'COMPLETE' : status])));
                setIsComplete(complete);
                if (!complete) timer = setTimeout(poll, 1200);
            } catch {
                if (active) timer = setTimeout(poll, 2500);
            }
        };

        void poll();

        return () => {
            active = false;
            if (timer) clearTimeout(timer);
        };
    }, [sessionId]);

    return { progress, engineStatuses, isComplete, finalScore };
};
