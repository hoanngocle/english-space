export const learningServicesConnected = false;

export function learningFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    if (typeof input === 'string' && input.startsWith('/api/learning?') && (!init?.method || init.method === 'GET')) {
        const headers = new Headers(init?.headers);
        headers.set('Accept', 'application/json');
        return fetch(input, { ...init, headers });
    }
    if (!learningServicesConnected) {
        const path = typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url;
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
