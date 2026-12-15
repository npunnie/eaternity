import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { EstimateNote } from '../components/EstimateNote'
import { homNay, kho } from '../data'
import { vi } from '../i18n/vi'
import { baoDaGhi, useNhatKyDoi } from '../lib/suKien'
import { soLoCanhBao, soNgayGiua, xepTheoHan } from '../lib/kho'
import { thuTuBua, tongDinhDuong } from '../lib/nhatKy'
import { tinhMucTieu, type KetQuaMucTieu } from '../lib/nutrition'
import type { Bua, DinhDuong, LoKho, NuocUong } from '../types'

const t = vi.pages.tongQuan
const so = (n: number) => Math.round(n).toLocaleString('vi-VN')

type DuLieu = {
  muc: KetQuaMucTieu | null
  daAn: DinhDuong
  soBua: number
  nuoc: NuocUong[]
  lo: LoKho[]
  tenMon: Map<string, string>
  homNayNau: { ten: string; bua: Bua }[]
}

const the = 'rounded-[18px] bg-white shadow-sm'

export function TongQuan() {
  const [dl, setDl] = useState<DuLieu | null>(null)
  const [loi, setLoi] = useState('')
  const [lanTai, setLanTai] = useState(0)
  const [meo, setMeo] = useState(false)
  const doiNgoai = useNhatKyDoi()
  const [gio] = useState(() => new Date().getHours())

  useEffect(() => {
    let huy = false
    const ngay = homNay()
    Promise.all([
      kho.docHoSo(),
      kho.nhatKyTheoNgay(ngay),
      kho.nuocTheoNgay(ngay),
      kho.danhSachLo(),
      kho.thucDon(),
      kho.danhSachMon(),
      kho.danhSachCongThuc(),
    ])
      .then(([hoSo, nhatKy, nuoc, lo, thucDon, mon, congThuc]) => {
        if (huy) return
        const tenMon = new Map(mon.map((m) => [m.id, m.ten]))
        const tenCt = new Map(congThuc.map((c) => [c.id, c.ten]))
        const homNayNau = thucDon
          .filter((m) => m.ngay === ngay)
          .sort((a, b) => thuTuBua.indexOf(a.bua) - thuTuBua.indexOf(b.bua))
          .map((m) => ({
            ten: (m.congThucId ? tenCt.get(m.congThucId) : m.monId ? tenMon.get(m.monId) : undefined) ?? '',
            bua: m.bua,
          }))
          .filter((m) => m.ten)
        setDl({
          muc: hoSo && tinhMucTieu(hoSo),
          daAn: tongDinhDuong(nhatKy),
          soBua: nhatKy.length,
          nuoc,
          lo,
          tenMon,
          homNayNau,
        })
        setLoi('')
      })
      .catch(() => !huy && setLoi(t.loi))
    return () => {
      huy = true
    }
  }, [lanTai, doiNgoai])

  const themNuoc = () =>
    kho.themNuoc(250).then(
      (n) => {
        setLanTai((x) => x + 1)
        baoDaGhi({ nhan: vi.khung.daThemNuoc, lam: () => kho.xoaNuoc(n.id) })
      },
      () => setLoi(t.loi),
    )

  return (
    <>
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold lg:text-[26px]">
          {t.chao(gio)}
          <button
            type="button"
            onClick={() => setMeo((m) => !m)}
            aria-expanded={meo}
            aria-label={t.meo}
            className="flex size-[34px] shrink-0 items-center justify-center rounded-full border border-[#E8DFA8] bg-white text-base"
          >
            💡
          </button>
        </h1>
        <p className="mt-1 text-sm text-muted">{t.subtitle}</p>
        {meo && (
          <ul className="mt-2 list-disc rounded-xl bg-cream px-6 py-3 text-sm">
            {t.meoNoiDung.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        )}
      </div>

      {loi && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {loi}
        </p>
      )}
      {!dl && !loi && <p className="text-sm text-muted">{t.dangTai}</p>}

      {dl && dl.homNayNau.length > 0 && (
        <section className="flex flex-col rounded-[18px] border border-[#F5CDB2] bg-[#FFF6EE] px-3.5 py-3">
          <div className="flex items-center justify-between pb-1">
            <h2 className="text-[15px] font-bold">{t.homNayNau}</h2>
            <Link to="/len-mon" className="flex min-h-9 items-center rounded-full px-3 text-sm font-semibold text-brand hover:bg-white">
              {t.lenMon}
            </Link>
          </div>
          <ul className="flex flex-col gap-1">
            {dl.homNayNau.map((m, i) => (
              <li key={i} className="flex items-center gap-2 text-sm">
                <span className="w-16 shrink-0 text-xs text-muted">{vi.pages.goiYMon.buaLuaChon[m.bua].ten}</span>
                <span className="font-semibold">{m.ten}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {dl && <TheKho lo={dl.lo} tenMon={dl.tenMon} />}

      {dl && (
        <div className="grid items-start gap-3.5 lg:grid-cols-2">
          <TheDinhDuong muc={dl.muc} daAn={dl.daAn} />

          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2.5">
              <TheNuoc nuoc={dl.nuoc} mucTieuMl={dl.muc?.mucTieu.nuocMl ?? null} onThem={themNuoc} />
              <TheKhoNho lo={dl.lo} />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link to="/chup-anh" className={`${the} flex flex-col gap-2 p-3 hover:ring-2 hover:ring-brand/30`}>
                <span className="flex size-9 items-center justify-center rounded-xl bg-[#FFF0DC] text-lg" aria-hidden="true">
                  📷
                </span>
                <span className="text-sm font-bold">{t.chupMon}</span>
              </Link>
              <Link to="/goi-y-mon" className={`${the} flex flex-col gap-2 p-3 hover:ring-2 hover:ring-brand/30`}>
                <span className="flex size-9 items-center justify-center rounded-xl bg-[#F1E8FC] text-lg" aria-hidden="true">
                  ✦
                </span>
                <span className="text-sm font-bold">{t.anGi}</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {dl && (
        <div className="flex items-start gap-2.5 rounded-2xl bg-[#EEF5FA] p-3 text-[13px] leading-normal">
          <span aria-hidden="true">💬</span>
          <span className="flex-1">
            <b>{t.nhanXet}</b> {nhanXet(dl)}{' '}
            <Link to="/what-if" className="font-semibold text-brand underline">
              {t.thuNeu}
            </Link>
          </span>
        </div>
      )}

      <EstimateNote />
    </>
  )
}

function nhanXet(dl: DuLieu): string {
  if (!dl.muc) return t.nhanXetChuaHoSo
  if (!dl.soBua) return t.nhanXetChuaAn
  if (dl.daAn.kcal > dl.muc.mucTieu.kcal) return t.nhanXetVuot
  const thieuDam = dl.muc.mucTieu.proteinG - dl.daAn.proteinG
  return thieuDam >= 15 ? t.nhanXetDam(so(thieuDam)) : t.nhanXetOn
}

/** Thẻ lớn về Kho theo demo: đồ cần dùng ngay, hoặc Kho có bao nhiêu món, hoặc Kho trống. */
function TheKho({ lo, tenMon }: { lo: LoKho[]; tenMon: Map<string, string> }) {
  const ngay = homNay()
  const con = lo.filter((l) => l.soLuong > 0)
  const gap = xepTheoHan(con).filter((l) => soNgayGiua(ngay, l.hanDung) <= 1)
  const coGap = soLoCanhBao(lo, ngay) > 0 && gap.length > 0
  const soMon = new Set(con.map((l) => l.monId)).size
  return (
    <section
      role={coGap ? 'alert' : undefined}
      className={`flex items-center gap-3 overflow-hidden rounded-[22px] py-3.5 pl-2 pr-[18px] ${coGap ? 'bg-[#FFF1EA]' : 'bg-[#EEF5FA]'}`}
    >
      <span className="flex w-[88px] shrink-0 justify-center text-6xl" aria-hidden="true">
        🧊
      </span>
      <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <span className={`rounded-full px-2 py-[3px] text-[11px] font-bold ${coGap ? 'bg-[#C43A08] text-white' : 'bg-white text-[#235673]'}`}>
            {coGap ? t.khoCan : t.khoCo}
          </span>
          <h2 className="mt-1 text-lg font-bold leading-tight">
            {coGap ? t.khoHead(gap.length) : soMon ? t.khoCoN(soMon) : t.khoTrong}
          </h2>
          {coGap ? (
            <ul className="mt-1 text-sm">
              {gap.slice(0, 4).map((l) => (
                <li key={l.id}>
                  • {tenMon.get(l.monId) ?? l.monId} ({vi.pages.kho.conNgay(soNgayGiua(ngay, l.hanDung)).toLowerCase()})
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-muted">{soMon ? t.khoCoPhu : t.khoTrongPhu}</p>
          )}
        </div>
        <Link
          to={soMon ? '/goi-y-mon?kho=1' : '/kho'}
          className={`flex min-h-11 items-center justify-center whitespace-nowrap rounded-full px-[22px] text-sm font-bold text-white ${coGap ? 'bg-[#C43A08] hover:bg-[#A33006]' : 'bg-brand hover:bg-brand-strong'}`}
        >
          {coGap ? t.nauGi : soMon ? t.goiYTuKho : t.nhapKho}
        </Link>
      </div>
    </section>
  )
}

/** Ô nhỏ Kho cạnh ô Nước: số đồ sắp hết hạn, số món trong Kho. */
function TheKhoNho({ lo }: { lo: LoKho[] }) {
  const ngay = homNay()
  const con = lo.filter((l) => l.soLuong > 0)
  const sap = con.filter((l) => soNgayGiua(ngay, l.hanDung) <= 3).length
  return (
    <Link to="/kho" className={`${the} flex flex-col gap-1.5 p-3 text-left hover:ring-2 hover:ring-brand/30`}>
      <span className="flex items-center gap-1.5">
        <span className="flex size-[26px] items-center justify-center rounded-lg bg-[#E1EEF7] text-sm" aria-hidden="true">
          🧊
        </span>
        <span className="text-sm font-bold">{t.khoCo}</span>
      </span>
      <span className={`text-sm font-semibold ${sap ? 'text-[#C43A08]' : ''}`}>{t.khoSap(sap)}</span>
      <span className="text-xs text-muted">{t.khoTong(new Set(con.map((l) => l.monId)).size)}</span>
    </Link>
  )
}

function TheDinhDuong({ muc, daAn }: { muc: KetQuaMucTieu | null; daAn: DinhDuong }) {
  if (!muc) {
    return (
      <section className={`${the} px-4 py-3.5`}>
        <h2 className="text-base font-bold">{t.dinhDuong}</h2>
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
    <section className={`${the} px-4 py-3.5`}>
      <h2 className="text-base font-bold">{t.dinhDuong}</h2>
      <div className="mt-3 flex items-center gap-4">
        <VongKcal daAn={daAn.kcal} mucTieu={m.kcal} />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <Thanh nhan="Protein" da={daAn.proteinG} muc={m.proteinG} mau="bg-brand" />
          <Thanh nhan="Carb" da={daAn.carbG} muc={m.carbG} mau="bg-carb" />
          <Thanh nhan="Fat" da={daAn.fatG} muc={m.fatG} mau="bg-fat" />
        </div>
      </div>
      <p
        className={`mt-3 rounded-full px-3 py-[7px] text-center text-[13px] font-semibold ${con >= 0 ? 'bg-brand-soft text-brand' : 'bg-[#FBE5DF] text-[#9A3B25]'}`}
      >
        {con >= 0 ? t.con(so(con)) : t.vuot(so(-con))}
      </p>
    </section>
  )
}

function VongKcal({ daAn, mucTieu }: { daAn: number; mucTieu: number }) {
  const r = 52
  const chuVi = 2 * Math.PI * r
  const tiLe = mucTieu > 0 ? Math.min(daAn / mucTieu, 1) : 0
  return (
    <div className="relative size-28 shrink-0">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#E9EFE4" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={daAn > mucTieu ? '#E08A74' : '#1E5B3A'}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={chuVi}
          strokeDashoffset={chuVi * (1 - tiLe)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold">{so(daAn)}</span>
        <span className="text-[11px] text-muted">/ {so(mucTieu)} kcal</span>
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
        className="mt-1.5 h-2 rounded-full bg-[#EEEDE6]"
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

function TheNuoc(props: { nuoc: NuocUong[]; mucTieuMl: number | null; onThem: () => void }) {
  const da = props.nuoc.reduce((tong, n) => tong + n.ml, 0)
  const muc = props.mucTieuMl
  const tiLe = muc ? Math.min(da / muc, 1) : 0
  return (
    <section className={`${the} p-3`}>
      <h2 className="flex items-center gap-1.5 text-sm font-bold">
        <span className="flex size-[26px] items-center justify-center rounded-lg bg-[#E1EEF7] text-sm" aria-hidden="true">
          💧
        </span>
        {t.nuoc}
      </h2>
      <p className="mt-1.5 text-sm font-semibold" aria-live="polite">
        {muc ? t.nuocMucTieu(so(da), so(muc)) : `${so(da)} ml`}
      </p>
      <div className="mt-1.5 h-1.5 rounded-full bg-[#EEEDE6]">
        <div className="h-full rounded-full bg-[#4BA3D9]" style={{ width: `${tiLe * 100}%` }} />
      </div>
      <button
        type="button"
        onClick={props.onThem}
        className="mt-2.5 min-h-10 w-full rounded-full bg-[#E1EEF7] text-sm font-bold text-[#235673] hover:bg-[#CFE3F0]"
      >
        {t.themNuoc}
      </button>
    </section>
  )
}
