import { Link } from 'react-router'
import { vi } from '../i18n/vi'

export function KhongTimThay() {
  const t = vi.pages.notFound
  return (
    <div className="flex flex-col items-start gap-3">
      <h1 className="text-2xl font-bold">{t.title}</h1>
      <Link to="/" className="rounded-xl bg-cta px-4 py-3 font-semibold text-white hover:bg-cta-strong">
        {t.back}
      </Link>
    </div>
  )
}
