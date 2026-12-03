import React from 'react'

/**
 * 通用悬浮按钮组件属性。
 */
interface InteractiveHoverButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** 按钮主文案 */
  text: string
  /** 右侧图标，默认使用箭头 */
  icon?: React.ReactNode
  /** 悬浮覆盖层样式 */
  overlayClassName?: string
}

/**
 * 带有双层文案和悬浮切换动画的交互按钮。
 * 适合登录、注册等强调点击反馈的场景。
 */
export const InteractiveHoverButton = React.forwardRef<
  HTMLButtonElement,
  InteractiveHoverButtonProps
>(({ text, icon, className = '', overlayClassName = '', disabled, ...props }, ref) => {
  const baseClassName = [
    'group relative inline-flex h-12 w-full items-center justify-center overflow-hidden rounded-xl border',
    'px-5 text-sm font-semibold tracking-[0.24em] uppercase transition-all duration-300',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-primary)]/30',
    disabled
      ? 'cursor-not-allowed border-[var(--app-border)] bg-[var(--app-bg-subtle)] text-[var(--app-text-muted)]'
      : 'cursor-pointer border-[var(--app-border)] bg-[var(--app-bg-surface)] text-[var(--app-text-primary)] shadow-[var(--app-shadow-card)] hover:-translate-y-0.5',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const overlayClasses = [
    'absolute inset-0 flex items-center justify-center gap-2 rounded-xl',
    'transition-all duration-300',
    disabled
      ? 'opacity-0'
      : 'translate-y-full opacity-0 group-hover:translate-y-0 group-hover:opacity-100',
    overlayClassName || 'bg-[var(--app-primary)] text-white',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button ref={ref} className={baseClassName} disabled={disabled} {...props}>
      <span
        className={
          disabled
            ? 'transition-all duration-300'
            : 'transition-all duration-300 group-hover:-translate-y-8 group-hover:opacity-0'
        }
      >
        {text}
      </span>
      <span className={overlayClasses}>
        <span>{text}</span>
        {icon ?? (
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M5 12h14m-5-5 5 5-5 5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
            />
          </svg>
        )}
      </span>
    </button>
  )
})

InteractiveHoverButton.displayName = 'InteractiveHoverButton'
