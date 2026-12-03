import { useEffect, useRef, useState } from 'react'

import { CheckOne, CloseOne, Copy, Loading } from '@icon-park/react'

import { copyToClipboard } from '@/utils/clipboard'

type ChatCopyStatus = 'copy' | 'loading' | 'success' | 'error'

const BUTTON_STATUS_TIPS: Record<ChatCopyStatus, string> = {
  copy: '复制全文',
  loading: '',
  success: '已复制到剪贴板！',
  error: '复制失败！',
}

const COPY_BUTTON_CLASS =
  'flex cursor-pointer items-center border-0 bg-transparent p-0 text-[var(--app-text-muted)] hover:text-[var(--app-text-primary)]'

/**
 * 消息全文复制按钮：复制 → 加载 → 成功/失败 → 复位 的状态轮换。
 */
const ChatCopy = ({ content }: { content: string }) => {
  const [status, setStatus] = useState<ChatCopyStatus>('copy')
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    },
    []
  )

  const scheduleStatus = (nextStatus: ChatCopyStatus, delay: number) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    timeoutRef.current = setTimeout(() => {
      setStatus(nextStatus)
    }, delay)
  }

  const handleCopy = () => {
    setStatus('loading')

    copyToClipboard(content)
      .then(() => scheduleStatus('success', 150))
      .catch(() => scheduleStatus('error', 0))
      .finally(() => scheduleStatus('copy', 1500))
  }

  if (status === 'loading') {
    return (
      <button type="button" className={COPY_BUTTON_CLASS} onClick={handleCopy}>
        <Loading theme="outline" size={14} fill="currentColor" spin />
      </button>
    )
  }

  if (status === 'success') {
    return (
      <button type="button" className={COPY_BUTTON_CLASS} onClick={handleCopy}>
        <CheckOne theme="filled" size={14} fill="currentColor" />
        <span className="ml-0.5 text-xs leading-none">{BUTTON_STATUS_TIPS[status]}</span>
      </button>
    )
  }

  if (status === 'error') {
    return (
      <button type="button" className={COPY_BUTTON_CLASS} onClick={handleCopy}>
        <CloseOne theme="filled" size={14} fill="currentColor" />
        <span className="ml-0.5 text-xs leading-none">{BUTTON_STATUS_TIPS[status]}</span>
      </button>
    )
  }

  return (
    <button type="button" className={COPY_BUTTON_CLASS} onClick={handleCopy}>
      <Copy theme="outline" size={14} fill="currentColor" />
      <span className="ml-0.5 text-xs leading-none">{BUTTON_STATUS_TIPS[status]}</span>
    </button>
  )
}

export default ChatCopy
