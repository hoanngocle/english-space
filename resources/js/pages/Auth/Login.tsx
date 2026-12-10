import { Form } from '@inertiajs/react';
import { useState } from 'react';
import AuthBrand from '../../components/auth/auth-brand';
import '../../../css/login.css';

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);
    const [notice, setNotice] = useState('');

    return (
        <main className="login-page">
            <section className="login-panel" aria-labelledby="login-title">
                <div className="login-panel-frame" aria-hidden="true" />
                <img className="login-panel-cloud" src="/login/assets/cloud.png" alt="" aria-hidden="true" />
                <div className="login-content">
                    <AuthBrand />
                    <header className="login-intro">
                        <p className="login-tagline">KHÔNG GIAN HỌC TẬP CỦA BẠN</p>
                        <h1 id="login-title">Chào mừng trở lại.</h1>
                        <p>Đăng nhập để tiếp tục hành trình học tiếng Anh.</p>
                    </header>
                    <Form
                        action="/login"
                        method="post"
                        className="login-form"
                        onBefore={() => {
                            setNotice('Đăng nhập hiện chưa khả dụng. Vui lòng thử lại sau.');
                            return false;
                        }}
                        onInput={() => setNotice('')}
                    >
                        <div className="login-field">
                            <label htmlFor="email">Email</label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="username"
                                placeholder="Nhập địa chỉ email"
                                required
                                spellCheck={false}
                                autoCapitalize="none"
                            />
                        </div>
                        <div className="login-field">
                            <label htmlFor="password">Mật khẩu</label>
                            <div className="login-password">
                                <input
                                    id="password"
                                    name="password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    placeholder="Nhập mật khẩu"
                                    required
                                />
                                <button
                                    type="button"
                                    className="login-password-toggle"
                                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                                    aria-pressed={showPassword}
                                    aria-controls="password"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                                        <circle cx="12" cy="12" r="3" />
                                        {showPassword && <path d="m4 3 16 18" />}
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <button
                            type="submit"
                            className="login-submit"
                            aria-describedby={notice ? 'login-notice' : undefined}
                        >
                            <span>Đăng nhập</span>
                            <svg viewBox="0 0 32 24" fill="none" aria-hidden="true">
                                <path d="M2 12h27M22 5l7 7-7 7" />
                            </svg>
                        </button>
                        <p id="login-notice" className="login-notice" role="status">
                            {notice}
                        </p>
                    </Form>
                </div>
                <img
                    className="login-footer-art"
                    src="/login/assets/book-landscape.png"
                    width="2172"
                    height="724"
                    alt=""
                    aria-hidden="true"
                />
            </section>
        </main>
    );
}
