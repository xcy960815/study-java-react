import React, { useEffect, useState } from 'react'
import { Avatar, Button, Descriptions, Form, Input, message, Tabs, Upload } from 'antd'
import type { UploadProps } from 'antd'
import { UploadOutlined } from '@ant-design/icons'
import { updateUser, updateUserAvatar } from '@/apis/system/user'
import { useLoginStore } from '@/store'
import { hasPermission } from '@/utils/permission'
import ChangePasswordForm from '@/components/change-password-form'

interface ProfileFormValues {
  nickName: string
  introduceSign: string
  address: string
}

const AVATAR_MAX_SIZE = 2 * 1024 * 1024
const AVATAR_TYPES = ['image/jpeg', 'image/png']

/** 个人中心：左侧资料卡（头像可上传），右侧基本资料 / 修改密码 */
const UserInfoPage: React.FC = () => {
  const user = useLoginStore((state) => state.user)
  const loadCurrentUser = useLoginStore((state) => state.loadCurrentUser)
  const [profileForm] = Form.useForm<ProfileFormValues>()
  const [profileSubmitting, setProfileSubmitting] = useState(false)

  useEffect(() => {
    profileForm.setFieldsValue({
      nickName: user?.nickName || '',
      introduceSign: user?.introduceSign || '',
      address: user?.address || '',
    })
    // 仅在进入页面时按当前用户初始化一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const beforeAvatarUpload: UploadProps['beforeUpload'] = (file) => {
    if (!AVATAR_TYPES.includes(file.type)) {
      message.error('头像仅支持 jpg / png 格式')
      return false
    }
    if (file.size > AVATAR_MAX_SIZE) {
      message.error('头像大小不能超过 2MB')
      return false
    }
    return true
  }

  const handleUploadAvatar: UploadProps['customRequest'] = async (options) => {
    if (!user?.id) {
      message.error('无法获取当前登录用户，请重新登录后重试')
      return
    }
    const formData = new FormData()
    formData.append('userId', String(user.id))
    formData.append('file', options.file)
    const avatar = await updateUserAvatar(formData)
    if (avatar) {
      message.success('头像更新成功')
      await loadCurrentUser()
    }
  }

  const handleSaveProfile = async () => {
    if (profileSubmitting) return
    const values = await profileForm.validateFields()
    setProfileSubmitting(true)
    try {
      const result = await updateUser({
        id: user?.id,
        nickName: values.nickName,
        introduceSign: values.introduceSign,
        address: values.address,
      })
      if (result) {
        message.success('资料保存成功')
        await loadCurrentUser()
      }
    } finally {
      setProfileSubmitting(false)
    }
  }

  const canEditProfile = hasPermission(user?.permissions, 'system:user:edit')

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-header__title">个人中心</h1>
          <p className="page-header__desc">管理个人资料、头像与账号安全</p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[320px_1fr]">
        <div className="surface-card text-center">
          <Upload
            showUploadList={false}
            accept="image/jpeg,image/png"
            beforeUpload={beforeAvatarUpload}
            customRequest={handleUploadAvatar}
          >
            <div className="group relative mx-auto inline-block cursor-pointer">
              <Avatar shape="square" size={120} src={user?.avatar} style={{ borderRadius: 16 }}>
                {user?.nickName?.charAt(0)}
              </Avatar>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-2xl bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
                <UploadOutlined className="text-2xl text-white" />
              </div>
            </div>
          </Upload>
          <h3 className="mb-1 mt-4 text-xl font-semibold text-[var(--app-text-primary)]">
            {user?.nickName}
          </h3>
          <p className="mb-5 text-sm text-[var(--app-text-secondary)]">
            {user?.introduceSign || '这个人很懒，什么都没有留下'}
          </p>
          <Descriptions column={1} bordered size="small" styles={{ label: { width: 90 } }}>
            <Descriptions.Item label="登录账号">{user?.loginName}</Descriptions.Item>
            <Descriptions.Item label="注册时间">{user?.createTime || '-'}</Descriptions.Item>
            <Descriptions.Item label="收货地址">{user?.address || '暂无'}</Descriptions.Item>
          </Descriptions>
        </div>

        <div className="surface-card">
          <Tabs
            items={[
              {
                key: 'profile',
                label: '基本资料',
                children: (
                  <Form form={profileForm} layout="vertical" className="max-w-[480px]">
                    <Form.Item
                      name="nickName"
                      label="昵称"
                      rules={[{ required: true, message: '请输入昵称' }]}
                    >
                      <Input placeholder="请输入昵称" />
                    </Form.Item>
                    <Form.Item name="introduceSign" label="个性签名">
                      <Input.TextArea
                        rows={2}
                        maxLength={100}
                        showCount
                        placeholder="请输入个性签名"
                      />
                    </Form.Item>
                    <Form.Item name="address" label="收货地址">
                      <Input placeholder="请输入收货地址" />
                    </Form.Item>
                    <Form.Item>
                      {canEditProfile && (
                        <Button
                          type="primary"
                          loading={profileSubmitting}
                          onClick={() => void handleSaveProfile()}
                        >
                          保存修改
                        </Button>
                      )}
                    </Form.Item>
                  </Form>
                ),
              },
              {
                key: 'password',
                label: '修改密码',
                children: <ChangePasswordForm />,
              },
            ]}
          />
        </div>
      </div>
    </div>
  )
}

export default UserInfoPage
