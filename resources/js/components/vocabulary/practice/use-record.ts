import { savePractice } from '../../../lib/learning/save-practice';
import { router } from '@inertiajs/react';
import { useRef, useState } from 'react';
import type { SaveRequest, Session } from '../../../lib/learning/types';

export function useRecord(onComplete: (result: Session) => void, onSaved: () => void) {
    const lock = useRef(false);
    const [saving, setSaving] = useState(false);
    const [failed, setFailed] = useState<SaveRequest | null>(null);
    const [error, setError] = useState('');
    async function submit(payload: SaveRequest) {
        if (lock.current) return;
        lock.current = true;
        setSaving(true);
        setError('');
        try {
            const result = await savePractice(payload);
            setFailed(null);
            onComplete(result);
            onSaved();
            if (payload.mode !== 'writing' || result.writing?.counts) router.reload();
        } catch (error) {
            setFailed(payload);
            setError(error instanceof Error ? error.message : 'Chưa lưu được kết quả.');
        } finally {
            lock.current = false;
            setSaving(false);
        }
    }
    return {
        submit,
        saving,
        error,
        blocked: saving || !!failed,
        retry: () => {
            if (failed) void submit(failed);
        },
    };
}
export function elapsed(start: number) {
    return Math.min(86400000, Math.max(0, Date.now() - start));
}
