import { useNavigate } from '@tanstack/react-router'
import { useMockStore } from '@/mocks/mock-db'
import { ConfirmDialog } from '@/components/confirm-dialog'

interface SignOutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SignOutDialog({ open, onOpenChange }: SignOutDialogProps) {
  const navigate = useNavigate()
  const logout = useMockStore((s) => s.logout)

  const handleSignOut = () => {
    logout()
    onOpenChange(false)
    navigate({
      to: '/sign-in',
      replace: true,
    })
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title='退出管理后台'
      desc='确定退出当前管理员预览会话并前往极简登录页吗？'
      cancelBtnText='取消'
      confirmText='确认退出'
      destructive
      handleConfirm={handleSignOut}
      className='data-[size=default]:sm:max-w-sm'
    />
  )
}
