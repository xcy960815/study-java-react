import React, { useCallback, useEffect, useState } from 'react'
import {
  Table,
  Button,
  Form,
  Input,
  InputNumber,
  Select,
  TreeSelect,
  Space,
  Tag,
  Modal,
  Pagination,
  Image,
  message,
} from 'antd'
import { useNavigate } from 'react-router-dom'
import type { ColumnsType } from 'antd/es/table'
import {
  getGoodsCategoryTree,
  getGoodsList,
  insertGoods,
  updateGoods,
  deleteGoods,
  type GoodsCategoryVo,
  type GoodsVo,
} from '@/apis/goods'
import type { GoodsDto } from '@/apis/goods'
import { getDataDictList, type DataDictionaryVo } from '@/apis/system/dataDict'
import type { CheckoutDraftItem } from '@/apis/order'
import { useLoginStore } from '@/store'
import { hasPermission } from '@/utils/permission'
import { saveCheckoutDraft } from '@/utils/order-workflow'

type GoodsSearchValues = Pick<GoodsDto, 'goodsName' | 'goodsCategoryId' | 'goodsSellStatus'>

type GoodsFormValues = GoodsDto

interface CategoryTreeNode {
  title: string
  value: number
  children?: CategoryTreeNode[]
}

const toCategoryTree = (nodes: GoodsCategoryVo[]): CategoryTreeNode[] =>
  nodes.map((node) => ({
    title: node.categoryName,
    value: node.categoryId,
    children: node.children?.length ? toCategoryTree(node.children) : undefined,
  }))

const GoodsPage: React.FC = () => {
  const defaultPageSize = 10
  const [searchForm] = Form.useForm<GoodsSearchValues>()
  const [editForm] = Form.useForm<GoodsFormValues>()
  const navigate = useNavigate()
  const canPlaceOrder = useLoginStore((state) =>
    hasPermission(state.user?.permissions, 'order:add')
  )
  /** 表格数据 */
  const [tableData, setTableData] = useState<GoodsVo[]>([])
  /** 总条数 */
  const [total, setTotal] = useState(0)
  /** 当前页码 */
  const [pageNum, setPageNum] = useState(1)
  /** 每页条数 */
  const [pageSize, setPageSize] = useState(10)
  /** 加载状态 */
  const [loading, setLoading] = useState(false)
  /** 弹窗可见 */
  const [modalVisible, setModalVisible] = useState(false)
  /** 弹窗标题 */
  const [modalTitle, setModalTitle] = useState('')
  /** 当前编辑记录 */
  const [editRecord, setEditRecord] = useState<GoodsVo | null>(null)
  /** 上架状态字典 */
  const [sellStatusOptions, setSellStatusOptions] = useState<DataDictionaryVo[]>([])
  const [categoryTree, setCategoryTree] = useState<GoodsCategoryVo[]>([])
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])

  /** 获取商品列表 */
  const fetchList = useCallback(
    async (pn: number, ps: number) => {
      setLoading(true)
      try {
        const values = searchForm.getFieldsValue()
        const res = await getGoodsList({ ...values, pageNum: pn, pageSize: ps })
        setTableData(res.data)
        setTotal(res.total)
      } finally {
        setLoading(false)
      }
    },
    [searchForm]
  )

  /** 获取上架状态字典 */
  const fetchSellStatusDict = useCallback(async () => {
    // 失败提示由 request 拦截器统一弹出
    await getDataDictList({
      dictType: 'goods_sell_status',
      status: 1,
      pageNum: 1,
      pageSize: 100,
    })
      .then((res) => setSellStatusOptions(res.data))
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    void fetchSellStatusDict()
    void getGoodsCategoryTree()
      .then(setCategoryTree)
      .catch(() => undefined)
    void fetchList(1, defaultPageSize)
  }, [fetchList, fetchSellStatusDict])

  /** 字典渲染辅助 */
  const getDictName = (val: number) => {
    const item = sellStatusOptions.find((o) => Number(o.dictValue) === val)
    return item?.dictName || String(val)
  }

  const handleSearch = () => {
    setPageNum(1)
    void fetchList(1, pageSize)
  }

  const handleReset = () => {
    searchForm.resetFields()
    setPageNum(1)
    void fetchList(1, pageSize)
  }

  /** 新增 */
  const handleAdd = () => {
    setModalTitle('新增商品')
    setEditRecord(null)
    editForm.resetFields()
    setModalVisible(true)
  }

  /** 编辑 */
  const handleEdit = (record: GoodsVo) => {
    setModalTitle('编辑商品')
    setEditRecord(record)
    editForm.setFieldsValue({ ...record })
    setModalVisible(true)
  }

  /** 删除 */
  const handleDelete = (record: GoodsVo) => {
    Modal.confirm({
      title: '确认删除该商品？',
      onOk: async () => {
        await deleteGoods(record.goodsId)
        message.success('删除成功')
        await fetchList(pageNum, pageSize)
      },
    })
  }

  /** 提交表单 */
  const handleSubmit = async () => {
    const values = await editForm.validateFields()
    if (editRecord) {
      await updateGoods({ ...values, goodsId: editRecord.goodsId })
    } else {
      await insertGoods(values)
    }
    message.success(editRecord ? '更新成功' : '新增成功')
    setModalVisible(false)
    await fetchList(pageNum, pageSize)
  }

  /** 分页 */
  const handlePageChange = (page: number, size: number) => {
    setPageNum(page)
    setPageSize(size)
    void fetchList(page, size)
  }

  /** 仅上架且有库存的商品可进入结算 */
  const canBuyGoods = (goods: GoodsVo) => goods.goodsSellStatus === 1 && goods.stockNum > 0

  const toCheckoutItem = (goods: GoodsVo): CheckoutDraftItem => ({
    goodsId: goods.goodsId,
    goodsName: goods.goodsName,
    sellingPrice: goods.sellingPrice,
    stockNum: goods.stockNum,
    quantity: 1,
  })

  /** 存结算草稿后跳转订单页，由订单页弹窗完成提交 */
  const openCheckout = (goods: GoodsVo[]) => {
    const purchasableGoods = goods.filter(canBuyGoods)
    if (!purchasableGoods.length) {
      message.warning('请选择有库存的上架商品')
      return
    }
    if (purchasableGoods.length > 50) {
      message.warning('一个订单最多包含50种商品')
      return
    }
    saveCheckoutDraft(purchasableGoods.map(toCheckoutItem))
    setSelectedRowKeys([])
    navigate('/order?checkout=1')
  }

  /** 表格列 */
  const columns: ColumnsType<GoodsVo> = [
    { title: '商品ID', dataIndex: 'goodsId', align: 'center', width: 80 },
    { title: '商品名称', dataIndex: 'goodsName', align: 'center', width: 150 },
    { title: '商品简介', dataIndex: 'goodsIntro', align: 'center', width: 200, ellipsis: true },
    {
      title: '商品分类',
      dataIndex: 'categoryName',
      align: 'center',
      width: 120,
      render: (value: string | undefined) => value || '未分类',
    },
    {
      title: '封面图',
      dataIndex: 'goodsCoverImg',
      align: 'center',
      width: 100,
      render: (val: string) =>
        val ? <Image src={val} width={60} height={60} style={{ objectFit: 'cover' }} /> : '无图片',
    },
    { title: '原价', dataIndex: 'originalPrice', align: 'center', width: 80 },
    { title: '售价', dataIndex: 'sellingPrice', align: 'center', width: 80 },
    { title: '库存', dataIndex: 'stockNum', align: 'center', width: 80 },
    { title: '标签', dataIndex: 'tag', align: 'center', width: 100 },
    {
      title: '上架状态',
      dataIndex: 'goodsSellStatus',
      align: 'center',
      width: 100,
      render: (val: number) => (
        <Tag color={val === 1 ? 'success' : 'default'}>{getDictName(val)}</Tag>
      ),
    },
    { title: '创建人', dataIndex: 'createUser', align: 'center', width: 100 },
    { title: '创建时间', dataIndex: 'createTime', align: 'center', width: 180 },
    {
      title: '操作',
      align: 'center',
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          {canPlaceOrder && (
            <Button
              type="link"
              size="small"
              disabled={record.goodsSellStatus !== 1 || record.stockNum < 1}
              onClick={() => openCheckout([record])}
            >
              立即购买
            </Button>
          )}
          <Button type="link" size="small" onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Button type="link" size="small" danger onClick={() => handleDelete(record)}>
            删除
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div className="page-shell goods-page">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">商品管理</h1>
          <p className="page-header__desc">维护商品信息、库存与上架状态</p>
        </div>
      </header>
      <div className="filter-bar">
        <Form form={searchForm} layout="inline" className="gap-y-3">
          <Form.Item name="goodsName" label="商品名称">
            <Input placeholder="商品名称" allowClear style={{ width: 200 }} />
          </Form.Item>
          <Form.Item name="goodsCategoryId" label="商品分类">
            <TreeSelect
              allowClear
              treeDefaultExpandAll
              placeholder="商品分类"
              treeData={toCategoryTree(categoryTree)}
              style={{ width: 200 }}
            />
          </Form.Item>
          <Form.Item name="goodsSellStatus" label="上架状态">
            <Select placeholder="上架状态" allowClear style={{ width: 200 }}>
              {sellStatusOptions.map((item) => (
                <Select.Option key={item.id} value={Number(item.dictValue)}>
                  {item.dictName}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" onClick={handleSearch}>
                搜索
              </Button>
              <Button onClick={handleReset}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
      </div>

      <div className="table-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Space wrap>
            {canPlaceOrder && (
              <Button
                type="primary"
                disabled={!selectedRowKeys.length}
                onClick={() =>
                  openCheckout(tableData.filter((item) => selectedRowKeys.includes(item.goodsId)))
                }
              >
                购买已选商品（{selectedRowKeys.length}）
              </Button>
            )}
            <Button type="primary" onClick={handleAdd}>
              新增商品
            </Button>
          </Space>
        </div>
        <Table
          rowKey="goodsId"
          columns={columns}
          dataSource={tableData}
          loading={loading}
          pagination={false}
          scroll={{ x: 1700 }}
          rowSelection={
            canPlaceOrder
              ? {
                  selectedRowKeys,
                  onChange: setSelectedRowKeys,
                  getCheckboxProps: (record) => ({
                    disabled: record.goodsSellStatus !== 1 || record.stockNum < 1,
                  }),
                }
              : undefined
          }
        />
        {total > 0 && (
          <div className="flex justify-end" style={{ marginTop: 16 }}>
            <Pagination
              current={pageNum}
              pageSize={pageSize}
              total={total}
              showSizeChanger
              showTotal={(t) => `共 ${t} 条`}
              onChange={handlePageChange}
            />
          </div>
        )}
      </div>

      {/* 新增/编辑弹窗 */}
      <Modal
        title={modalTitle}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={600}
      >
        <Form form={editForm} layout="vertical">
          <Form.Item
            name="goodsName"
            label="商品名称"
            rules={[{ required: true, message: '请输入商品名称' }]}
          >
            <Input placeholder="请输入商品名称" />
          </Form.Item>
          <Form.Item name="goodsIntro" label="商品简介">
            <Input placeholder="请输入商品简介" />
          </Form.Item>
          <Form.Item
            name="goodsCategoryId"
            label="商品分类"
            rules={[{ required: true, message: '请选择商品分类' }]}
          >
            <TreeSelect
              treeDefaultExpandAll
              placeholder="请选择商品分类"
              treeData={toCategoryTree(categoryTree)}
            />
          </Form.Item>
          <Form.Item name="goodsCoverImg" label="封面图">
            <Input placeholder="请输入封面图URL" />
          </Form.Item>
          <Form.Item name="goodsCarousel" label="轮播图">
            <Input placeholder="请输入轮播图URL" />
          </Form.Item>
          <Form.Item name="goodsDetailContent" label="商品详情">
            <Input.TextArea placeholder="请输入商品详情" rows={3} />
          </Form.Item>
          <Form.Item name="originalPrice" label="原价">
            <InputNumber placeholder="请输入原价" min={0} precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="sellingPrice"
            label="售价"
            rules={[{ required: true, message: '请输入售价' }]}
          >
            <InputNumber placeholder="请输入售价" min={0} precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="stockNum"
            label="库存"
            rules={[{ required: true, message: '请输入库存' }]}
          >
            <InputNumber
              placeholder="请输入库存数量"
              min={0}
              precision={0}
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item name="tag" label="标签">
            <Input placeholder="请输入标签" />
          </Form.Item>
          <Form.Item
            name="goodsSellStatus"
            label="上架状态"
            rules={[{ required: true, message: '请选择上架状态' }]}
          >
            <Select placeholder="请选择上架状态">
              {sellStatusOptions.map((item) => (
                <Select.Option key={item.id} value={Number(item.dictValue)}>
                  {item.dictName}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default GoodsPage
