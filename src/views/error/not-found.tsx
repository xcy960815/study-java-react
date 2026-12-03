import { Button, Result } from 'antd'
import { useNavigate } from 'react-router-dom'

const NotFoundPage = () => {
  const navigate = useNavigate()

  return (
    <div
      className="flex h-screen items-center justify-center"
      style={{ background: 'var(--app-bg-canvas)' }}
    >
      <Result
        status="404"
        title="404"
        subTitle="抱歉，您访问的页面不存在或已被删除"
        extra={
          <Button type="primary" onClick={() => navigate('/')}>
            返回首页
          </Button>
        }
      />
    </div>
  )
}

export default NotFoundPage
