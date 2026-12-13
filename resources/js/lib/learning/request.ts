export const learningServicesConnected = false;

export function learningFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const method = init?.method ?? 'GET';
    const path = typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url;
    const learningRead =
        typeof input === 'string' &&
        method === 'GET' &&
        (input.startsWith('/api/learning?') || input.startsWith('/api/essential?'));
    const learningWrite = method === 'POST' && (input === '/api/learning' || input === '/api/essential');
    if (learningRead || learningWrite) {
        const headers = new Headers(init?.headers);
        headers.set('Accept', 'application/json');
        if (learningWrite) {
            const prefix = 'XSRF-TOKEN=';
            const cookie = document.cookie.split('; ').find((item) => item.startsWith(prefix));
            if (cookie) headers.set('X-XSRF-TOKEN', decodeURIComponent(cookie.slice(prefix.length)));
        }
        return fetch(input, { ...init, headers });
    }
    if (!learningServicesConnected) {
        const account = path.startsWith('/api/admin/') || path.startsWith('/api/auth/');
        return Promise.reject(
            new Error(
                account
                    ? 'Chưa kết nối dịch vụ tài khoản. Vui lòng thử lại sau.'
                    : 'Chưa kết nối được dữ liệu học. Vui lòng thử lại sau.',
            ),
        );
    }
    return fetch(input, init);
}
