export const learningServicesConnected = false;

export function learningFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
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
