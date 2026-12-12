import { Form } from '@inertiajs/react';
import { useState } from 'react';
import AuthBrand from '../../components/auth/auth-brand';
import LoginFrame from '../../components/auth/login-frame';
import '../../../css/login.css';

export default function Login() {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <main className="login-page">
            <section className="login-panel" aria-labelledby="login-title">
                <LoginFrame />
                <img className="login-panel-cloud" src="/login/assets/cloud.png" alt="" aria-hidden="true" />
                <div className="login-content">
                    <AuthBrand />
                    <header className="login-intro">
                        <h1 id="login-title">Chào mừng trở lại.</h1>
                    </header>
                    <Form
                        action="/login"
                        method="post"
                        className="login-form"
                        resetOnError={['password']}
                        resetOnSuccess={['password']}
                        onError={(errors) => {
                            setShowPassword(false);
                            document.getElementById(errors.password ? 'password' : 'email')?.focus();
                        }}
                    >
                        {({ errors, processing }) => (
                            <>
                                <div className="login-field">
                                    <label htmlFor="email">Email</label>
                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        autoComplete="username"
                                        placeholder="Nhập địa chỉ email"
                                        required
                                        maxLength={254}
                                        aria-invalid={Boolean(errors.email)}
                                        aria-describedby={errors.email ? 'login-email-error' : undefined}
                                        spellCheck={false}
                                        autoCapitalize="none"
                                    />
                                    {errors.email && (
                                        <p id="login-email-error" className="login-notice" role="alert">
                                            {errors.email}
                                        </p>
                                    )}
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
                                            aria-invalid={Boolean(errors.password)}
                                            aria-describedby={errors.password ? 'login-password-error' : undefined}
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
                                    {errors.password && (
                                        <p id="login-password-error" className="login-notice" role="alert">
                                            {errors.password}
                                        </p>
                                    )}
                                </div>
                                <button
                                    type="submit"
                                    className="login-submit"
                                    disabled={processing}
                                    aria-busy={processing}
                                >
                                    <span>{processing ? 'Đang đăng nhập…' : 'Đăng nhập'}</span>
                                    <svg viewBox="0 0 32 24" fill="none" aria-hidden="true">
                                        <path d="M2 12h27M22 5l7 7-7 7" />
                                    </svg>
                                </button>
                            </>
                        )}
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
