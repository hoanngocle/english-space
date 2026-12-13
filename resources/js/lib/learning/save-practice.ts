import type { SaveRequest, Session } from './types';
import type { ExerciseRequest, ExerciseResult } from '../essential/types';
import { learningFetch } from './request.ts';

export function savePractice(payload: SaveRequest, send?: typeof learningFetch): Promise<Session>;
export function savePractice(payload: ExerciseRequest, send?: typeof learningFetch): Promise<ExerciseResult>;
export async function savePractice(
    payload: SaveRequest | ExerciseRequest,
    send = learningFetch,
): Promise<Session | ExerciseResult> {
    // Reuse the exact attempt ID and answers when the server may have committed before the connection dropped.
    const body = JSON.stringify(payload);
    const essential = 'unitId' in payload;
    const retryable = essential ? payload.unitId.endsWith('-listening') : payload.mode === 'test';
    const unavailable = 'Chưa nhận được xác nhận từ máy chủ. Giữ trang này và thử lưu lại.';
    for (let attempt = 0; ; attempt++) {
        let response: Response;
        let result;
        try {
            response = await send(essential ? '/api/essential' : '/api/learning', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body,
                signal: retryable ? AbortSignal.timeout(8000) : undefined,
            });
            if ([408, 502, 503, 504].includes(response.status)) throw new Error(unavailable);
            if (response.headers.get('content-type')?.includes('application/json')) result = await response.json();
        } catch {
            if (!retryable || attempt > 0) throw new Error(unavailable);
            await new Promise((resolve) => setTimeout(resolve, 750));
            continue;
        }
        if (response.status === 401 || response.status === 419)
            throw new Error('Phiên đăng nhập đã hết hạn. Đăng nhập lại ở tab khác rồi thử lưu lại.');
        if (!response.ok) throw new Error(result?.error || result?.message || unavailable);
        if (result?.id !== payload.id || !Array.isArray(result.results)) throw new Error(unavailable);
        return result;
    }
}
