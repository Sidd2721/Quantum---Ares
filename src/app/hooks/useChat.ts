import { useState } from 'react';
import { api, normalizeApiError } from '../../services/api';

export const useChat = (sessionId: string) => {
    const [messages, setMessages] = useState([
        { role: 'assistant', content: 'AI Security Advisor active. How can I help with this validation session?' }
    ]);
    const [isTyping, setIsTyping] = useState(false);

    const sendMessage = async (question: string) => {
        setMessages(prev => [...prev, { role: 'user', content: question }]);
        setIsTyping(true);

        try {
            const res = await api.post<{ answer: string; badge?: string; tier?: number; sources?: string[] }>('/chat', { question, session_id: sessionId });
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: res.answer,
                badge: res.badge,
                tier: res.tier,
                sources: res.sources
            }]);
        } catch (error) {
            setMessages(prev => [...prev, { role: 'assistant', content: normalizeApiError(error).message }]);
        } finally {
            setIsTyping(false);
        }
    };

    return { messages, isTyping, sendMessage };
};
