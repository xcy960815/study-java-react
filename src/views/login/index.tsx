import React, { useEffect, useState } from 'react'
import { Checkbox, Form, Input, message } from 'antd'
import {
  UserOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  ArrowRightOutlined,
  MoonOutlined,
  SunOutlined,
} from '@ant-design/icons'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useLoginStore, useThemeStore } from '@/store'
import { useResolvedIsDark } from '@/hooks/useResolvedTheme'
import { loginModule } from '@/apis'
import type { LoginRequestDto } from '@/apis/login'
import { AnimatedCharacters } from '@/components/ui/animated-characters'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'

const Login: React.FC = () => {
  const [form] = Form.useForm<LoginRequestDto>()
  const navigate = useNavigate()
  const location = useLocation()
  const [logining, setLogining] = useState(false)
  const [captchaUrl, setCaptchaUrl] = useState('')
  const [captchaId, setCaptchaId] = useState('')
  const [captchaLoading, setCaptchaLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const { login } = useLoginStore()
  const setMode = useThemeStore((state) => state.setMode)
  const isDark = useResolvedIsDark()
  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard'

  const usernameValue = Form.useWatch('username', form)
  const passwordValue = Form.useWatch('password', form)
  const captchaValue = Form.useWatch('captcha', form)

  const isFormIncomplete =
    !usernameValue || !passwordValue || !captchaValue || captchaValue.length !== 4

  useEffect(() => {
    void handleGetCaptcha()
  }, [])

  useEffect(() => {
    if (errorMessage && (usernameValue || passwordValue || captchaValue)) {
      setErrorMessage('')
    }
  }, [captchaValue, errorMessage, passwordValue, usernameValue])

  const handleGetCaptcha = async () => {
    setCaptchaLoading(true)
    try {
      const captchaRes = await loginModule.getCaptcha()
      setCaptchaId(captchaRes.captchaId)
      setCaptchaUrl(captchaRes.captchaImage)
    } catch {
      message.error('验证码获取失败，请稍后重试。')
    } finally {
      setCaptchaLoading(false)
    }
  }

  const handleLogin = async (values: LoginRequestDto) => {
    setLogining(true)
    setErrorMessage('')
    try {
      await login({ ...values, captchaId })
      navigate(redirectTo, { replace: true })
    } catch {
      setErrorMessage('登录失败，请检查账号、密码和验证码后重试。')
      void handleGetCaptcha()
    } finally {
      setLogining(false)
    }
  }

  const applicationTitle = import.meta.env.VITE_APP_TITLE || 'Study Java React'
  const titleMark =
    applicationTitle
      .split(/\s+/)
      .map((part: string) => part.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 3) || applicationTitle.charAt(0).toUpperCase()

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_0.95fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0f1420] p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-white"
            style={{ background: 'var(--app-primary)' }}
          >
            {titleMark}
          </div>
          <span className="text-lg font-semibold">{applicationTitle}</span>
        </div>

        <div className="max-w-md">
          <h2 className="text-3xl font-semibold leading-tight">统一后台管理与智能工作台</h2>
          <p className="mt-3 text-base leading-7 text-white/70">
            集权限管理、业务流转、实时监控与 AI 对话于一体的研发工作台。
          </p>
        </div>

        <AnimatedCharacters
          isTyping={isTyping}
          showPassword={showPassword}
          passwordLength={passwordValue?.length ?? 0}
        />
      </aside>

      <section
        className="relative flex flex-col items-center justify-center p-6 sm:p-10"
        style={{ background: 'var(--app-bg-canvas)' }}
      >
        <button
          type="button"
          aria-label="切换亮暗模式"
          className="absolute top-5 right-5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] border border-[var(--app-border)] bg-[var(--app-bg-surface)] text-[var(--app-text-secondary)] transition hover:bg-[var(--app-bg-hover)]"
          onClick={() => setMode(isDark ? 'light' : 'dark')}
        >
          {isDark ? <SunOutlined /> : <MoonOutlined />}
        </button>

        <p className="page-header__title mb-6 text-center lg:hidden">{applicationTitle}</p>

        <div className="surface-card max-w-[420px] w-full rounded-2xl p-8">
          <h3 className="page-header__title mb-6 text-[22px]">登录</h3>

          {errorMessage ? (
            <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-500 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-400">
              {errorMessage}
            </div>
          ) : null}

          <Form
            form={form}
            name="loginForm"
            onFinish={handleLogin}
            initialValues={{ username: '13700002703', password: '123456', rememberMe: false }}
            size="large"
            layout="vertical"
          >
            <Form.Item
              name="username"
              label="账号"
              rules={[{ required: true, message: '请输入账号' }]}
            >
              <Input
                prefix={<UserOutlined />}
                placeholder="请输入账号"
                autoComplete="username"
                onFocus={() => setIsTyping(true)}
                onBlur={() => setIsTyping(false)}
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="密码"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password
                prefix={<LockOutlined />}
                placeholder="请输入密码"
                autoComplete="current-password"
                visibilityToggle={{
                  visible: showPassword,
                  onVisibleChange: setShowPassword,
                }}
              />
            </Form.Item>

            <Form.Item
              name="captcha"
              label="验证码"
              rules={[
                { required: true, message: '请输入验证码' },
                { len: 4, message: '验证码长度应为 4 位' },
              ]}
            >
              <div className="grid grid-cols-[1fr_112px] gap-3">
                <Input
                  prefix={<SafetyCertificateOutlined />}
                  placeholder="请输入验证码"
                  autoComplete="off"
                  maxLength={4}
                />
                <button
                  type="button"
                  onClick={() => void handleGetCaptcha()}
                  className="flex h-10 items-center justify-center overflow-hidden rounded-[10px] border border-[var(--app-border)] bg-[var(--app-bg-subtle)] transition hover:bg-[var(--app-bg-hover)]"
                >
                  {captchaUrl ? (
                    <img src={captchaUrl} alt="captcha" className="h-full w-full object-fill" />
                  ) : (
                    <span className="text-xs text-[var(--app-text-muted)]">
                      {captchaLoading ? '加载中' : '点击重试'}
                    </span>
                  )}
                </button>
              </div>
            </Form.Item>

            <div className="mb-5 flex items-center justify-between gap-4 text-sm">
              <Form.Item name="rememberMe" valuePropName="checked" className="mb-0">
                <Checkbox>记住密码</Checkbox>
              </Form.Item>
              <button
                type="button"
                className="text-[var(--app-primary)] transition hover:opacity-80"
                onClick={() => message.info('找回密码功能可在后续接入。')}
              >
                忘记密码？
              </button>
            </div>

            <Form.Item className="mb-3">
              <InteractiveHoverButton
                type="submit"
                text={logining ? '登录中...' : '立即登录'}
                disabled={isFormIncomplete || logining}
                icon={<ArrowRightOutlined />}
              />
            </Form.Item>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--app-border)] bg-[var(--app-bg-subtle)] px-4 py-3 text-sm text-[var(--app-text-secondary)]">
              <span>还没有账号？</span>
              <Link to="/register" className="font-semibold text-[var(--app-primary)]">
                去注册
              </Link>
            </div>
          </Form>
        </div>
      </section>
    </div>
  )
}

export default Login
