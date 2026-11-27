import { Link } from 'react-router-dom'
import { Empty } from '@/components/ui'
import { TopBar } from './TopBar'

/** Shown when a page's record doesn't exist (e.g. it was just deleted). */
export function NotFound({ back, what }: { back: string; what: string }) {
  return (
    <div className="screen">
      <TopBar back={back} title="" />
      <div className="section">
        <Empty title={`This ${what} isn't here`}>
          It may have been deleted. <Link to={back} replace>Go back</Link>
        </Empty>
      </div>
    </div>
  )
}
