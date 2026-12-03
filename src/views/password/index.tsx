import type { FC } from 'react'
import ChangePasswordForm from '@/components/change-password-form'

/** 独立修改密码页：个人中心提供 Tab 入口后保留此直达路由 */
const PasswordPage: FC = () => (
  <div className="page-shell">
    <div className="page-header">
      <div>
        <h1 className="page-header__title">修改密码</h1>
        <p className="page-header__desc">定期更换高强度密码以保障账号安全</p>
      </div>
    </div>
    <div className="surface-card mx-auto w-full max-w-[540px]">
      <ChangePasswordForm />
    </div>
  </div>
)

export default PasswordPage
