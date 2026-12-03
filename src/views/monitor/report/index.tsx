import React, { useState, useEffect } from 'react'
import { Statistic, Row, Col, Spin, Button, theme } from 'antd'
import { ShoppingCartOutlined, DollarOutlined } from '@ant-design/icons'
import { getDailyReportData, type DailyReportVo } from '@/apis/monitor/report'

const ReportPage: React.FC = () => {
  /** 报表数据 */
  const [reportData, setReportData] = useState<DailyReportVo>({ totalOrders: 0, totalRevenue: 0 })
  /** 加载状态 */
  const [loading, setLoading] = useState(false)
  const { token } = theme.useToken()

  /** 获取报表数据 */
  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await getDailyReportData()
      if (res) setReportData(res)
    } catch (err) {
      console.error('获取报表数据失败:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  return (
    <div className="page-shell">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">经营报表（昨日数据）</h1>
          <p className="page-header__desc">汇总昨日订单量与销售额</p>
        </div>
        <Button onClick={() => void fetchData()} loading={loading}>
          刷新
        </Button>
      </header>
      <Spin spinning={loading}>
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <div className="surface-card">
              <Statistic
                title="昨日订单总数"
                value={reportData.totalOrders}
                prefix={<ShoppingCartOutlined style={{ color: token.colorPrimary }} />}
                styles={{
                  content: {
                    color: token.colorPrimary,
                    fontSize: 32,
                    fontWeight: 'bold',
                    fontVariantNumeric: 'tabular-nums',
                  },
                }}
              />
            </div>
          </Col>
          <Col xs={24} md={12}>
            <div className="surface-card">
              <Statistic
                title="昨日销售总额"
                value={reportData.totalRevenue}
                prefix={<DollarOutlined style={{ color: token.colorSuccess }} />}
                suffix="元"
                precision={2}
                styles={{
                  content: {
                    color: token.colorSuccess,
                    fontSize: 32,
                    fontWeight: 'bold',
                    fontVariantNumeric: 'tabular-nums',
                  },
                }}
              />
            </div>
          </Col>
        </Row>
      </Spin>
    </div>
  )
}

export default ReportPage
