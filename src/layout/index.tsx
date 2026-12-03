import React, { Suspense, useEffect, useMemo, useState } from 'react'
import { Avatar, Breadcrumb, Button, Dropdown, Layout, Menu, Spin, Tag, Tooltip } from 'antd'
import {
  BgColorsOutlined,
  DownOutlined,
  ExpandOutlined,
  LockOutlined,
  LogoutOutlined,
  MenuUnfoldOutlined,
  MenuFoldOutlined,
  MoonOutlined,
  SettingOutlined,
  ShrinkOutlined,
  SunOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { Outlet, useNavigate, useLocation, useMatches } from 'react-router-dom'
import { useLoginStore, useSystemStore, useThemeStore } from '@/store'
import { staticLayoutRoutes } from '@/router/static-routes'
import type { ItemType } from 'antd/es/menu/interface'
import { useFullscreen } from '@/hooks/useFullscreen'
import { useOrderNotifications } from '@/hooks/useOrderNotifications'
import { useResolvedIsDark } from '@/hooks/useResolvedTheme'
import { hasPermission } from '@/utils/permission'
import NotificationBell from '@/components/notification-bell'
import UpdateIndicator from '@/components/update-indicator'
import ThemeSettingsDrawer from '@/components/theme-settings'
import { buildMenuItems } from './menu-items'

const { Header, Sider, Content } = Layout

const envTitle = import.meta.env.VITE_APP_TITLE
const appTitle = typeof envTitle === 'string' && envTitle ? envTitle : 'Study Java React'
const appInitials = appTitle
  .split(/[\s_-]+/)
  .map((part) => part.charAt(0).toUpperCase())
  .join('')
  .slice(0, 3)

const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const matches = useMatches()
  const { logout, user, loadCurrentUser } = useLoginStore()
  const setMode = useThemeStore((state) => state.setMode)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const isDark = useResolvedIsDark()
  const { fullscreen, toggleFullscreen } = useFullscreen()

  const backendRoutes = useSystemStore((state) => state.routes)

  useEffect(() => {
    // 失败提示由 request 拦截器统一弹出，这里无需重复提示。
    void loadCurrentUser().catch(() => undefined)
  }, [loadCurrentUser])

  useOrderNotifications(user?.id)

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key)
  }

  const handleLogout = async () => {
    await logout()
  }

  /** 头像下拉菜单：个人中心 / 修改密码 / 个性化设置 / 退出登录 */
  const handleUserMenuClick = ({ key }: { key: string }) => {
    if (key === 'user-info') {
      navigate('/user/info')
    } else if (key === 'change-password') {
      navigate('/password')
    } else if (key === 'theme-settings') {
      setSettingsOpen(true)
    } else if (key === 'login-out') {
      void handleLogout()
    }
  }

  const isAdmin = hasPermission(user?.permissions || [], '*:*:*')

  /** 下拉菜单首项：用户名片（头像 + 展示名 + 登录账号 + 角色），不可点击 */
  const userMenuItems: ItemType[] = [
    {
      key: 'user-profile-card',
      disabled: true,
      label: (
        <div className="flex items-center gap-3 py-1 pr-6">
          <Avatar size={40} src={user?.avatar} shape="square" style={{ borderRadius: 8 }}>
            {user?.nickName?.charAt(0)}
          </Avatar>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-sm font-semibold">{user?.nickName ?? '未登录用户'}</span>
            <span className="truncate text-xs text-gray-400">@{user?.loginName}</span>
          </div>
          <Tag color={isAdmin ? 'volcano' : 'default'} className="ml-auto shrink-0">
            {isAdmin ? '管理员' : '普通用户'}
          </Tag>
        </div>
      ),
    },
    { type: 'divider' as const },
    { key: 'user-info', icon: <UserOutlined />, label: '个人中心' },
    { key: 'change-password', icon: <LockOutlined />, label: '修改密码' },
    { key: 'theme-settings', icon: <SettingOutlined />, label: '个性化设置' },
    { type: 'divider' as const },
    { key: 'login-out', icon: <LogoutOutlined />, label: '退出登录', danger: true },
  ]

  /** 常驻系统模块 + 后端业务菜单，目录和子页分别按完整路径合并。 */
  const menuItems = useMemo(
    () => buildMenuItems(staticLayoutRoutes, backendRoutes, user?.permissions || []),
    [backendRoutes, user?.permissions]
  )

  const breadcrumbItems: { title: string }[] = []
  for (const match of matches) {
    const handle = match.handle
    if (typeof handle !== 'object' || handle === null) continue
    if (!('title' in handle) || typeof handle.title !== 'string' || !handle.title) continue
    if (breadcrumbItems.at(-1)?.title === handle.title) continue
    breadcrumbItems.push({ title: handle.title })
  }

  return (
    <>
      <Layout className="h-screen w-screen overflow-hidden">
        <Sider
          trigger={null}
          collapsible
          collapsed={collapsed}
          width={240}
          collapsedWidth={64}
          theme={isDark ? 'dark' : 'light'}
          style={{
            background: 'var(--app-bg-surface)',
            borderRight: '1px solid var(--app-border)',
          }}
        >
          <div
            className={`flex h-14 items-center border-b border-[var(--app-border-subtle)] ${
              collapsed ? 'justify-center' : 'gap-2.5 px-4'
            }`}
          >
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold text-white"
              style={{ background: 'var(--app-primary)' }}
            >
              {appInitials}
            </span>
            {!collapsed && (
              <span
                className="truncate text-[15px] font-semibold"
                style={{ color: 'var(--app-text-primary)' }}
              >
                {appTitle}
              </span>
            )}
          </div>
          <Menu
            theme={isDark ? 'dark' : 'light'}
            mode="inline"
            selectedKeys={[location.pathname]}
            defaultOpenKeys={['/' + location.pathname.split('/')[1]]}
            onClick={handleMenuClick}
            items={menuItems}
            className="sjr-sider-menu"
            style={{ background: 'transparent', borderInlineEnd: 0, padding: '8px 4px' }}
          />
        </Sider>
        <Layout>
          <Header
            className="flex items-center justify-between"
            style={{
              height: 56,
              lineHeight: 'normal',
              padding: '0 20px',
              background: 'var(--app-bg-surface)',
              borderBottom: '1px solid var(--app-border)',
            }}
          >
            <div className="flex min-w-0 items-center gap-3">
              <Button
                type="text"
                icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                onClick={() => setCollapsed(!collapsed)}
                className="h-8 w-8"
              />
              <Breadcrumb items={breadcrumbItems} />
            </div>
            <div className="flex items-center gap-1.5">
              <UpdateIndicator />
              <NotificationBell />
              <Tooltip title={fullscreen ? '退出全屏' : '全屏'}>
                <Button
                  type="text"
                  className="h-8 w-8"
                  aria-label={fullscreen ? '退出全屏' : '全屏'}
                  icon={fullscreen ? <ShrinkOutlined /> : <ExpandOutlined />}
                  onClick={() => void toggleFullscreen()}
                />
              </Tooltip>
              <Tooltip title={isDark ? '切换到亮色' : '切换到暗色'}>
                <Button
                  type="text"
                  className="h-8 w-8"
                  aria-label={isDark ? '切换到亮色' : '切换到暗色'}
                  icon={isDark ? <SunOutlined /> : <MoonOutlined />}
                  onClick={() => setMode(isDark ? 'light' : 'dark')}
                />
              </Tooltip>
              <Tooltip title="个性化设置">
                <Button
                  type="text"
                  className="h-8 w-8"
                  aria-label="个性化设置"
                  icon={<BgColorsOutlined />}
                  onClick={() => setSettingsOpen(true)}
                />
              </Tooltip>
              <span
                aria-hidden
                className="mx-1 inline-block"
                style={{ width: 1, height: 18, background: 'var(--app-border)' }}
              />
              <Dropdown
                menu={{ items: userMenuItems, onClick: handleUserMenuClick }}
                trigger={['click']}
              >
                <button type="button" className="user-trigger" aria-label="用户菜单">
                  <Avatar
                    size={28}
                    shape="square"
                    src={user?.avatar}
                    className="user-avatar"
                    style={{ borderRadius: 6 }}
                  >
                    {user?.nickName?.charAt(0)}
                  </Avatar>
                  <span className="user-name">{user?.nickName}</span>
                  <DownOutlined style={{ fontSize: 10 }} />
                </button>
              </Dropdown>
            </div>
          </Header>
          <Content
            className="flex-1 overflow-auto p-6"
            style={{ background: 'var(--app-bg-canvas)' }}
          >
            <Suspense
              fallback={
                <div className="flex h-64 items-center justify-center">
                  <Spin size="large" />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </Content>
        </Layout>
      </Layout>
      <ThemeSettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  )
}

export default MainLayout
