import type { ReactNode } from 'react'
import type { TabId } from '../store'

export function ViewTransition({ tab, children }: { tab: TabId; children: ReactNode }) {
  return (
    <div key={tab} className="view-transition h-full min-h-0">
      {children}
    </div>
  )
}
