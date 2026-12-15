import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { EstimateNote } from '../components/EstimateNote'
import { homNay, kho } from '../data'
import { anMon, nauCongThuc } from '../data/hanhDong'
import { BangNguyenLieu } from '../components/BangNguyenLieu'
import { vi } from '../i18n/vi'
import { baoDaGhiDong } from '../lib/suKien'
import { buaTheoGio } from '../lib/goiYMon'
import { trangThaiCongThuc } from '../lib/kho'
import { tapLuonCo } from '../lib/thietBi'
import { congNgay } from '../lib/nhatKy'
import type { Bua, CongThuc, LoKho, MonAn, MucThucDon } from '../types'

const t = vi.pages.lenMon
const tenBua = vi.pages.goiYMon.buaLuaChon
const so = (n: number) => Math.round(n).toLocaleString('vi-VN')

type DuLieu = { mon: MonAn[]; congThuc: CongThuc[]; lo: LoKho[]; thucDon: MucThucDon[] }
type LocPhut = 'tat_ca' | '15' | '30'

export function LenMon() {
  const ngay = homNay()
  const [tab, setTab] = useState<'tu_nau' | 'an_ngoai'>('tu_nau')
  const [ngayLen, setNgayLen] = useState<'hom_nay' | 'ngay_mai'>('hom_nay')
  const [bua, setBua] = useState<Bua>(() => buaTheoGio(new Date().getHours()))
  const [loaiDam, setLoaiDam] = useState('tat_ca')
  const [phut, setPhut] = useState<LocPhut>('tat_ca')
  const [tim, setTim] = useState('')
  const [dl, setDl] = useState<DuLieu | null>(null)
  const [loi, setLoi] = useState('')
  const [bao, setBao] = useState('')
  const [lanTai, setLanTai] = useState(0)

  useEffect(() => {
    let huy = false
    Promise.all([kho.danhSachMon(), kho.danhSachCongThuc(), kho.danhSachLo(), kho.thucDon()])
      .then(([mon, congThuc, lo, thucDon]) => !huy && (setDl({ mon, congThuc, lo, thucDon }), setLoi('')))
      .catch(() => !huy && setLoi(t.loiTai))
    return () => {
      huy = true
    }
  }, [lanTai])

  const monTheoId = useMemo(() => new Map((dl?.mon ?? []).map((m) => [m.id, m])), [dl])
  const ctTheoId = useMemo(() => new Map((dl?.congThuc ?? []).map((c) => [c.id, c])), [dl])
  const coSan = useMemo(() => tapLuonCo(dl?.mon ?? []), [dl])
  const ngayChon = ngayLen === 'hom_nay' ? ngay : congNgay(ngay, 1)

  const lam = async (viec: () => Promise<string>) => {
    try {
      setBao(await viec())
      setLanTai((n) => n + 1)
    } catch {
      setLoi(t.loiGhi)
    }
  }
  const len = (muc: Omit<MucThucDon, 'id' | 'ngay' | 'bua'>, ten: string) =>
    lam(async () => {
      await kho.themThucDon({ ngay: ngayChon, bua, ...muc })
      return t.daLen(ten, ngayLen === 'hom_nay' ? t.homNay : t.ngayMai, tenBua[bua].ten.toLowerCase())
    })

  const loaiDamCo = [...new Set((dl?.congThuc ?? []).map((c) => c.loaiDam))]
  const dsCongThuc = (dl?.congThuc ?? [])
    .filter((c) => loaiDam === 'tat_ca' || c.loaiDam === loaiDam)
    .filter((c) => phut === 'tat_ca' || c.soPhut <= Number(phut))
    .map((c) => ({ c, tt: trangThaiCongThuc(c, dl!.lo, coSan, ngay) }))
    .sort((a, b) => a.tt.thieu.length - b.tt.thieu.length || b.tt.cuuDo - a.tt.cuuDo)
  const tuKhoa = tim.trim().toLowerCase()
  const dsAnNgoai = (dl?.mon ?? []).filter(
    (m) => m.loai === 'mon_an' && m.khuVuc === 'an_ngoai' && m.ten.toLowerCase().includes(tuKhoa),
  )
  const sapToi = (dl?.thucDon ?? []).filter((m) => m.ngay >= ngay)

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold lg:text-3xl">{t.title}</h1>
        <p className="mt-1 text-sm text-muted">{t.subtitle}</p>
      </div>

      {loi && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {loi}
        </p>
      )}
      {bao && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-brand-soft px-4 py-3 text-sm lg:max-w-3xl">
          <span className="flex-1">{bao}</span>
          <button type="button" onClick={() => setBao('')} aria-label={t.dong} className="text-lg text-muted">
            ×
          </button>
        </p>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 rounded-2xl bg-white p-4 shadow-sm">
            <span className="text-sm font-semibold">{t.lenCho}</span>
            <Chips
              ten={t.lenCho}
              giaTri={ngayLen}
              luaChon={{ hom_nay: t.homNay, ngay_mai: t.ngayMai }}
              onChon={setNgayLen}
            />
            <Chips
              ten={vi.pages.goiYMon.bua}
              giaTri={bua}
              luaChon={Object.fromEntries(Object.entries(tenBua).map(([k, v]) => [k, v.ten])) as Record<Bua, string>}
              onChon={setBua}
            />
          </div>

          <div role="tablist" aria-label={t.title} className="flex gap-2">
            {(['tu_nau', 'an_ngoai'] as const).map((k) => (
              <button
                key={k}
                role="tab"
                type="button"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={`rounded-full border px-4 py-2 text-sm font-medium ${
                  tab === k ? 'border-brand bg-brand text-white' : 'border-line bg-white'
                }`}
              >
                {vi.pages.goiYMon.cachAnLuaChon[k]}
              </button>
            ))}
          </div>

          {!dl && !loi && <p className="text-sm text-muted">{t.dangTai}</p>}

          {dl && tab === 'tu_nau' && (
            <>
              <div className="flex flex-col gap-2">
                <Chips
                  ten={t.loaiDam}
                  giaTri={loaiDam}
                  luaChon={{
                    tat_ca: t.tatCa,
                    ...Object.fromEntries(loaiDamCo.map((k) => [k, t.tenDam[k as keyof typeof t.tenDam] ?? k])),
                  }}
                  onChon={setLoaiDam}
                />
                <Chips ten={t.thoiGian} giaTri={phut} luaChon={t.phutLuaChon} onChon={setPhut} />
              </div>
              {!dsCongThuc.length && <p className="text-sm text-muted">{t.khongCo}</p>}
              <ul className="flex flex-col gap-2">
                {dsCongThuc.map(({ c, tt }) => (
                  <li key={c.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{c.ten}</p>
                      <p className="text-xs text-muted">
                        {so(c.kcal)} kcal · P {so(c.proteinG)} g · {t.phut(c.soPhut)}
                      </p>
                      <span
                        className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs ${
                          tt.thieu.length ? 'bg-[#FCEFD6]' : 'bg-brand-soft'
                        }`}
                      >
                        {tt.thieu.length
                          ? vi.pages.goiYMon.thieu(
                              tt.thieu.map((x) => (monTheoId.get(x.monId)?.ten ?? x.monId).toLowerCase()).join(', '),
                            )
                          : vi.pages.goiYMon.duDo}
                      </span>
                    </div>
                    <NutThem onClick={() => len({ congThucId: c.id, monId: null }, c.ten)} />
                  </li>
                ))}
              </ul>
            </>
          )}

          {dl && tab === 'an_ngoai' && (
            <>
              <input
                type="search"
                value={tim}
                onChange={(e) => setTim(e.target.value)}
                placeholder={t.timMon}
                aria-label={t.timMon}
                className="rounded-xl border border-line bg-white px-3 py-2.5"
              />
              {!dsAnNgoai.length && <p className="text-sm text-muted">{t.khongCo}</p>}
              <ul className="flex flex-col gap-2">
                {dsAnNgoai.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{m.ten}</p>
                      <p className="text-xs text-muted">
                        {so(m.kcal)} kcal · P {so(m.proteinG)} g · {m.khauPhan}
                      </p>
                    </div>
                    <NutThem onClick={() => len({ congThucId: null, monId: m.id }, m.ten)} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <section aria-labelledby="thuc-don" className="flex flex-col gap-2 lg:sticky lg:top-10">
          <h2 id="thuc-don" className="text-lg font-bold">
            {t.thucDon}
          </h2>
          {dl && !sapToi.length && <p className="text-sm text-muted">{t.chuaCo}</p>}
          {dl && (
            <ul className="flex flex-col gap-2">
              {sapToi.map((m) => {
                const ct = m.congThucId ? ctTheoId.get(m.congThucId) : undefined
                const ten = ct?.ten ?? (m.monId ? (monTheoId.get(m.monId)?.ten ?? m.monId) : '')
                const homNayLa = m.ngay === ngay
                return (
                  <li key={m.id} className="flex items-center gap-2 rounded-2xl bg-white p-3 text-sm shadow-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{ten}</p>
                      <p className="text-xs text-muted">
                        {homNayLa ? t.homNay : t.ngayMai}, {tenBua[m.bua].ten.toLowerCase()}
                      </p>
                      {ct && dl && (
                        <details className="mt-1">
                          <summary className="cursor-pointer text-xs font-semibold">
                            {vi.pages.troLy.xemNguyenLieu}
                          </summary>
                          <div className="mt-1">
                            <BangNguyenLieu
                              nho
                              nguyenLieu={ct.nguyenLieu}
                              monTheoId={monTheoId}
                              lo={dl.lo}
                              coSan={coSan}
                              ngay={m.ngay}
                            />
                          </div>
                        </details>
                      )}
                    </div>
                    {homNayLa && (
                      <button
                        type="button"
                        onClick={() =>
                          lam(async () => {
                            if (ct) {
                              const daGhi = await nauCongThuc(kho, ct, ngay, m.bua)
                              await kho.xoaThucDon(m.id)
                              return daGhi ? t.daNau(ten) : vi.pages.goiYMon.daNauChuaGhi(ten)
                            }
                            const d = await anMon(kho, m.monId!, ngay, m.bua)
                            baoDaGhiDong(vi.khung.daGhi(ten), [d.id], (id) => kho.xoaNhatKy(id))
                            await kho.xoaThucDon(m.id)
                            return t.daAn(ten)
                          })
                        }
                        className="rounded-xl bg-brand px-3 py-2 font-semibold text-white hover:bg-brand-strong"
                      >
                        {ct ? t.nau : t.an}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        lam(async () => {
                          await kho.xoaThucDon(m.id)
                          return t.daBo(ten)
                        })
                      }
                      aria-label={t.boKhoiThucDon(ten)}
                      className="px-2 text-lg text-muted"
                    >
                      ×
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          <Link to="/kho" className="text-sm font-medium text-brand underline">
            {t.xemDiCho}
          </Link>
        </section>
      </div>

      <EstimateNote />
    </>
  )
}

function NutThem({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 rounded-xl border border-brand px-3 py-2 text-sm font-semibold text-brand hover:bg-brand-soft"
    >
      {t.them}
    </button>
  )
}

function Chips<T extends string>(props: {
  ten: string
  giaTri: T
  luaChon: Record<T, string>
  onChon: (v: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={props.ten} className="flex flex-wrap gap-2">
      {(Object.entries(props.luaChon) as [T, string][]).map(([k, nhan]) => (
        <label
          key={k}
          className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm has-focus-visible:outline-2 has-focus-visible:outline-brand ${
            props.giaTri === k ? 'border-brand bg-brand text-white' : 'border-line bg-white'
          }`}
        >
          <input type="radio" className="sr-only" checked={props.giaTri === k} onChange={() => props.onChon(k)} />
          {nhan}
        </label>
      ))}
    </div>
  )
}
