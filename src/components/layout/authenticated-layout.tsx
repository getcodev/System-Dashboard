import { Outlet } from '@tanstack/react-router'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { cn } from '@/lib/utils'
import { useUiPrefsStore } from '@/stores/ui-prefs-store'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { SkipToMain } from '@/components/skip-to-main'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const collapsed = useUiPrefsStore((s) => s.collapsed)
  const setCollapsed = useUiPrefsStore((s) => s.setCollapsed)

  return (
    <SearchProvider>
      <LayoutProvider>
        <SidebarProvider
          open={!collapsed}
          onOpenChange={(open) => setCollapsed(!open)}
        >
          <SkipToMain />
          <AppSidebar />
          <SidebarInset
            className={cn(
              '@container/content min-w-0 bg-[var(--background)]',
              'has-data-[layout=fixed]:h-svh'
            )}
          >
            {children ?? <Outlet />}
          </SidebarInset>
        </SidebarProvider>
      </LayoutProvider>
    </SearchProvider>
  )
}
