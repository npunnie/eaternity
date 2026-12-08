import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { EstimateNote } from '../components/EstimateNote'
import { homNay, kho } from '../data'
import { vi } from '../i18n/vi'
import { tongDinhDuong } from '../lib/nhatKy'
import { tinhMucTieu, type KetQuaMucTieu } from '../lib/nutrition'
import type { DinhDuong, NuocUong } from '../types'

const t = vi.pages.tongQuan
const so = (n: number) => Math.round(n).toLocaleString('vi-VN')

type DuLieu = { muc: KetQuaMucTieu | null; daAn: DinhDuong; nuoc: NuocUong[] }

export function TongQuan() {
  const [dl, setDl] = useState<DuLieu | null>(null)
  const [loi, setLoi] = useState('')
  const [lanTai, setLanTai] = useState(0)
  const [gio] = useState(() => new Date().getHours())

  useEffect(() => {
    let huy = false
    const ngay = homNay()
    Promise.all([kho.docHoSo(), kho.nhatKyTheoNgay(ngay), kho.nuocTheoNgay(ngay)])
      .then(([hoSo, nhatKy, nuoc]) => {
        if (huy) return
        setDl({ muc: hoSo && tinhMucTieu(hoSo), daAn: tongDinhDuong(nhatKy), nuoc })
        setLoi('')
      })
      .catch(() => !huy && setLoi(t.loi))
    return () => {
      huy = true
    }
  }, [lanTai])

  const docLai = () => setLanTai((n) => n + 1)
  const themNuoc = () => kho.themNuoc(250).then(docLai, () => setLoi(t.loi))
  const boNuocCuoi = () => {
    const cuoi = dl?.nuoc.at(-1)
    if (cuoi) kho.xoaNuoc(cuoi.id).then(docLai, () => setLoi(t.loi))
  }

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold lg:text-3xl">{t.chao(gio)}</h1>
        <p className="mt-1 text-sm text-muted">{t.subtitle}</p>
      </div>

      {loi && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {loi}
        </p>
      )}
      {!dl && !loi && <p className="text-sm text-muted">{t.dangTai}</p>}

      {dl && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-6">
          <TheDinhDuong muc={dl.muc} daAn={dl.daAn} />

          <div className="flex flex-col gap-4 lg:gap-6">
            <section className="rounded-2xl bg-white p-4 shadow-sm lg:p-6">
              <h2 className="text-lg font-bold">{t.dia}</h2>
              <p className="mt-1 text-sm text-muted">{t.diaMoTa}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link
                  to="/chup-anh"
                  className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-strong"
                >
                  {t.chupMon}
                </Link>
                <Link to="/nhat-ky" className="text-sm font-medium text-brand underline">
                  {t.ghiTay}
                </Link>
              </div>
            </section>

            <TheNuoc nuoc={dl.nuoc} mucTieuMl={dl.muc?.mucTieu.nuocMl ?? null} onThem={themNuoc} onBo={boNuocCuoi} />
          </div>
        </div>
      )}

      <EstimateNote />
    </>
  )
}

function TheDinhDuong({ muc, daAn }: { muc: KetQuaMucTieu | null; daAn: DinhDuong }) {
  if (!muc) {
    return (
      <section className="rounded-2xl bg-white p-4 shadow-sm lg:p-6">
        <h2 className="text-lg font-bold">{t.dinhDuong}</h2>
        <p className="mt-2">
          <span className="text-3xl font-bold">{so(daAn.kcal)}</span> <span className="text-sm text-muted">kcal</span>
        </p>
        <p className="mt-3 text-sm text-muted">{t.chuaCoHoSo}</p>
        <Link
          to="/ho-so"
          className="mt-3 inline-block rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-strong"
        >
          {t.taoHoSo}
        </Link>
      </section>
    )
  }

  const m = muc.mucTieu
  const con = m.kcal - daAn.kcal
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm lg:p-6">
      <h2 className="text-lg font-bold">{t.dinhDuong}</h2>
      <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
        <div className="flex flex-col items-center gap-3">
          <VongKcal daAn={daAn.kcal} mucTieu={m.kcal} />
          <span
            className={`rounded-full px-3 py-1 text-sm font-semibold ${con >= 0 ? 'bg-brand-soft text-brand' : 'bg-[#FBE5DF] text-[#8F2A06]'}`}
          >
            {con >= 0 ? t.con(so(con)) : t.vuot(so(-con))}
          </span>
        </div>
        <div className="flex w-full flex-1 flex-col gap-4">
          <Thanh nhan="Protein" da={daAn.proteinG} muc={m.proteinG} mau="bg-brand" />
          <Thanh nhan="Carb" da={daAn.carbG} muc={m.carbG} mau="bg-carb" />
          <Thanh nhan="Fat" da={daAn.fatG} muc={m.fatG} mau="bg-fat" />
          <p className="text-xs text-muted">{t.theoNhatKy}</p>
        </div>
      </div>
    </section>
  )
}

function VongKcal({ daAn, mucTieu }: { daAn: number; mucTieu: number }) {
  const r = 52
  const chuVi = 2 * Math.PI * r
  const tiLe = mucTieu > 0 ? Math.min(daAn / mucTieu, 1) : 0
  return (
    <div className="relative size-40">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#F3E6CC" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={daAn > mucTieu ? '#E8833A' : '#C43A08'}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={chuVi}
          strokeDashoffset={chuVi * (1 - tiLe)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold">{so(daAn)}</span>
        <span className="text-sm text-muted">/ {so(mucTieu)} kcal</span>
      </div>
    </div>
  )
}

function Thanh(props: { nhan: string; da: number; muc: number; mau: string }) {
  const tiLe = props.muc > 0 ? Math.min(props.da / props.muc, 1) : 0
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="font-semibold">{props.nhan}</span>
        <span className="text-muted">
          {so(props.da)} / {so(props.muc)} g
        </span>
      </div>
      <div
        className="mt-1.5 h-2 rounded-full bg-[#F0E8D6]"
        role="progressbar"
        aria-label={props.nhan}
        aria-valuemin={0}
        aria-valuemax={props.muc}
        aria-valuenow={Math.round(props.da)}
      >
        <div className={`h-full rounded-full ${props.mau}`} style={{ width: `${tiLe * 100}%` }} />
      </div>
    </div>
  )
}

function TheNuoc(props: { nuoc: NuocUong[]; mucTieuMl: number | null; onThem: () => void; onBo: () => void }) {
  const da = props.nuoc.reduce((tong, n) => tong + n.ml, 0)
  const muc = props.mucTieuMl
  const tiLe = muc ? Math.min(da / muc, 1) : 0
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm lg:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{t.nuoc}</h2>
        <button
          type="button"
          onClick={props.onThem}
          className="rounded-full border border-brand px-3 py-1.5 text-sm font-semibold text-brand hover:bg-brand-soft"
        >
          {t.themNuoc}
        </button>
      </div>
      <p className="mt-2 text-sm" aria-live="polite">
        {muc ? t.nuocMucTieu(so(da), so(muc)) : `${so(da)} ml`}
      </p>
      {muc && (
        <div className="mt-1.5 h-2 rounded-full bg-[#F0E8D6]">
          <div className="h-full rounded-full bg-[#5B9BC4]" style={{ width: `${tiLe * 100}%` }} />
        </div>
      )}
      {props.nuoc.length > 0 && (
        <button type="button" onClick={props.onBo} className="mt-3 text-xs font-medium text-muted underline">
          {t.hoanTac}
        </button>
      )}
    </section>
  )
}
