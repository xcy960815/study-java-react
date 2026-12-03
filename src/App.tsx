import { Suspense, useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { Alert, Button, ConfigProvider, theme as antdTheme } from 'antd'
import { RouterProvider } from 'react-router-dom'
import { createAppRouter, setCurrentRouter } from '@/router'
import { ensureDynamicRoutes, resetDynamicRoutes } from '@/router/ensure-dynamic-routes'
import { eventEmitter } from '@/utils/event-emits'
import { getToken } from '@/utils/token'
import type { AppRouter } from '@/router/instance'
import { RouteLoading } from '@/router/route-helpers'
import { useLoginStore, useSystemStore, useThemeStore } from '@/store'
import { useResolvedIsDark } from '@/hooks/useResolvedTheme'

/**
 * 根组件：持有可重建的 router，并在登录后 / 已有 token 时主动注册动态路由。
 * 登出或 token 失效时重置状态并重建路由表，保证下次能再次 ensure。
 */
const App = ({ initialRouter }: { initialRouter: AppRouter }) => {
  const [{ router, version }, setSession] = useState({ router: initialRouter, version: 0 })
  const [failedRouter, setFailedRouter] = useState<AppRouter | null>(null)
  const hasAddedRoutes = useSystemStore((state) => state.hasAddedRoutes)
  const primaryColors = useThemeStore((state) => state.primaryColors)
  const isDark = useResolvedIsDark()
  const resolvedPrimaryColor = isDark ? primaryColors.dark : primaryColors.light
  const ensureRoutes = useCallback(() => {
    void ensureDynamicRoutes({ router }).catch(() => setFailedRouter(router))
  }, [router])

  // 单例只用于外部观察；所有注册都显式传入 Provider 持有的实例。
  useLayoutEffect(() => {
    setCurrentRouter(router)
  }, [router])

  // 同步 html 根元素暗色类，供 Tailwind dark: 变体与全局 CSS 使用
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  // 双值主色取当前模式侧后写入 CSS 变量，供头像描边、hover 反馈等原生样式引用
  useEffect(() => {
    document.documentElement.style.setProperty('--sjr-primary', resolvedPrimaryColor)
  }, [resolvedPrimaryColor])

  useEffect(() => {
    if (getToken()) {
      ensureRoutes()
    }

    let sessionEnded = false
    const handleSessionEnded = () => {
      if (sessionEnded) return
      sessionEnded = true
      setFailedRouter(null)
      router.dispose()
      resetDynamicRoutes()
      useLoginStore.getState().resetUser()
      const next = createAppRouter()
      void next.navigate('/login', { replace: true })
      setSession((current) => ({ router: next, version: current.version + 1 }))
    }

    eventEmitter.on('login', ensureRoutes)
    eventEmitter.on('logout', handleSessionEnded)
    eventEmitter.on('token-invalid', handleSessionEnded)

    return () => {
      eventEmitter.off('login', ensureRoutes)
      eventEmitter.off('logout', handleSessionEnded)
      eventEmitter.off('token-invalid', handleSessionEnded)
    }
  }, [router, ensureRoutes])

  // RouterProvider 用 useState 保存首次 router.state，换实例必须一并重挂载。
  return (
    <ConfigProvider
      theme={{
        algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: resolvedPrimaryColor,
          borderRadius: 8,
          fontFamily: 'var(--app-font-sans)',
          colorBgLayout: isDark ? '#0b0d12' : '#f8fafc',
          colorBgContainer: isDark ? '#11141b' : '#ffffff',
          colorBgElevated: isDark ? '#161a24' : '#ffffff',
          colorBorderSecondary: isDark ? 'rgba(255,255,255,0.09)' : '#e2e8f0',
        },
        components: {
          Menu: {
            itemBorderRadius: 8,
            subMenuItemBorderRadius: 8,
            itemHeight: 38,
            activeBarBorderWidth: 0,
          },
          Table: {
            headerBg: isDark ? '#181c26' : '#f8fafc',
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
          },
          Card: { borderRadiusLG: 12 },
        },
      }}
    >
      <Suspense fallback={<RouteLoading />}>
        <RouterProvider key={version} router={router} />
      </Suspense>
      {failedRouter === router && !hasAddedRoutes && !router.state.errors && getToken() && (
        <div className="fixed top-4 left-1/2 z-1000 -translate-x-1/2">
          <Alert
            type="error"
            showIcon
            title="菜单加载失败"
            action={
              <Button size="small" onClick={ensureRoutes}>
                重试
              </Button>
            }
          />
        </div>
      )}
    </ConfigProvider>
  )
}

export default App
