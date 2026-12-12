import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Modal } from '../components/Modal'
import { homNay, kho } from '../data'
import { vi } from '../i18n/vi'
import { lapDanhSachDiCho } from '../lib/diCho'
import { hanDungMacDinh, nhomHan, soNgayGiua, tapCoSan, xepTheoHan, type NhomHan } from '../lib/kho'
import type { CongThuc, LoKho, MonAn, MucThucDon } from '../types'

const t = vi.pages.kho
type DuLieu = {
  mon: MonAn[]
  lo: LoKho[]
  congThuc: CongThuc[]
  thucDon: MucThucDon[]
}

const mauNhom: Record<NhomHan, string> = {
  qua_han: 'bg-red-50 text-red-800',
  dung_ngay: 'bg-[#FCEFD6] text-[#8A5A00]',
  trong_3_ngay: 'bg-brand-soft text-brand',
  con_dai: 'bg-cream text-muted',
}

export function Kho() {
  const ngay = homNay()
  const [tab, setTab] = useState<'co' | 'mua'>('co')
  const [dl, setDl] = useState<DuLieu | null>(null)
  const [loi, setLoi] = useState('')
  const [lanTai, setLanTai] = useState(0)
  const [moThem, setMoThem] = useState(false)
  const [suaHan, setSuaHan] = useState<LoKho | null>(null)

  useEffect(() => {
    let huy = false
    Promise.all([kho.danhSachMon(), kho.danhSachLo(), kho.danhSachCongThuc(), kho.thucDon()])
      .then(([mon, lo, congThuc, thucDon]) => !huy && (setDl({ mon, lo, congThuc, thucDon }), setLoi('')))
      .catch(() => !huy && setLoi(t.loiTai))
    return () => {
      huy = true
    }
  }, [lanTai])

  const monTheoId = useMemo(() => new Map((dl?.mon ?? []).map((m) => [m.id, m])), [dl])
  const ten = (id: string) => monTheoId.get(id)?.ten ?? id

  const lam = async (viec: () => Promise<unknown>) => {
    try {
      await viec()
      setLanTai((n) => n + 1)
    } catch {
      setLoi(t.loiGhi)
    }
  }

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold lg:text-3xl">{t.title}</h1>
          <p className="mt-1 text-sm text-muted">{t.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setMoThem(true)}
          className="shrink-0 rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-strong"
        >
          {t.them}
        </button>
      </div>
      <Link
        to="/nhap-kho-anh"
        className="self-start rounded-xl border border-brand bg-white px-4 py-2 text-sm font-semibold text-brand hover:bg-brand-soft"
      >
        {t.nhapAnh}
      </Link>

      <div role="tablist" aria-label={t.title} className="flex gap-2">
        {(['co', 'mua'] as const).map((k) => (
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
            {k === 'co' ? t.dangCo : t.diCho}
          </button>
        ))}
      </div>

      {loi && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {loi}
        </p>
      )}
      {!dl && !loi && <p className="text-sm text-muted">{t.dangTai}</p>}

      {dl && tab === 'co' && (
        <DangCo dl={dl} ngay={ngay} ten={ten} monTheoId={monTheoId} lam={lam} onSuaHan={setSuaHan} />
      )}
      {dl && tab === 'mua' && <DiCho dl={dl} ngay={ngay} ten={ten} monTheoId={monTheoId} lam={lam} />}

      <HopThem
        open={moThem}
        onDong={() => setMoThem(false)}
        nguyenLieu={(dl?.mon ?? []).filter((m) => m.loai === 'nguyen_lieu' && m.nhom !== 'co_san')}
        ngay={ngay}
        onThem={(lo) =>
          lam(async () => {
            await kho.themLo(lo)
            setMoThem(false)
          })
        }
      />
      <Modal open={!!suaHan} onClose={() => setSuaHan(null)} title={suaHan ? t.suaHanCua(ten(suaHan.monId)) : ''}>
        {suaHan && (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              const han = new FormData(e.currentTarget).get('han') as string
              if (!han) return
              lam(async () => {
                await kho.suaLo(suaHan.id, { hanDung: han })
                setSuaHan(null)
              })
            }}
          >
            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t.hanDung}
              <input
                name="han"
                type="date"
                defaultValue={suaHan.hanDung}
                required
                className="rounded-xl border border-line px-3 py-2.5 font-normal"
              />
            </label>
            <button
              type="submit"
              className="rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-strong"
            >
              {t.luu}
            </button>
          </form>
        )}
      </Modal>
    </>
  )
}

type PhanChung = {
  dl: DuLieu
  ngay: string
  ten: (id: string) => string
  monTheoId: ReadonlyMap<string, MonAn>
  lam: (viec: () => Promise<unknown>) => Promise<void>
}

function DangCo({ dl, ngay, ten, monTheoId, lam, onSuaHan }: PhanChung & { onSuaHan: (lo: LoKho) => void }) {
  if (!dl.lo.length) return <p className="text-sm text-muted">{t.trong}</p>
  const nhom = new Map<NhomHan, LoKho[]>()
  for (const lo of xepTheoHan(dl.lo)) {
    const k = nhomHan(lo, ngay)
    nhom.set(k, [...(nhom.get(k) ?? []), lo])
  }
  return (
    <div className="flex flex-col gap-4 lg:max-w-3xl">
      {(Object.keys(t.nhom) as NhomHan[])
        .filter((k) => nhom.has(k))
        .map((k) => (
          <section key={k} aria-labelledby={`nhom-${k}`}>
            <h2 id={`nhom-${k}`} className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <span className={`rounded-full px-2 py-0.5 text-xs ${mauNhom[k]}`}>{t.nhom[k]}</span>
              <span className="text-muted">{nhom.get(k)!.length}</span>
            </h2>
            <ul className="flex flex-col gap-2">
              {nhom.get(k)!.map((lo) => {
                const con = soNgayGiua(ngay, lo.hanDung)
                return (
                  <li
                    key={lo.id}
                    className="flex flex-col gap-2 rounded-2xl bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:gap-3"
                  >
                    <div className="flex min-w-0 flex-1 flex-col items-start">
                      <p className="font-semibold">{ten(lo.monId)}</p>
                      <button
                        type="button"
                        onClick={() => onSuaHan(lo)}
                        className={`text-xs underline decoration-dotted ${con <= 1 ? 'font-semibold text-red-700' : 'text-muted'}`}
                      >
                        {t.conNgay(con)}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-1" role="group" aria-label={t.soLuongCua(ten(lo.monId))}>
                        <NutTron
                          nhan={t.bot}
                          onClick={() =>
                            lam(() =>
                              kho.suaLo(lo.id, {
                                soLuong: Math.max(lo.soLuong - 1, 0),
                              }),
                            )
                          }
                        >
                          −
                        </NutTron>
                        <span className="min-w-16 text-center text-sm">
                          {lo.soLuong} × {monTheoId.get(lo.monId)?.khauPhan.replace(/^1\s+/, '') ?? ''}
                        </span>
                        <NutTron
                          nhan={t.them1}
                          onClick={() => lam(() => kho.suaLo(lo.id, { soLuong: lo.soLuong + 1 }))}
                        >
                          +
                        </NutTron>
                      </div>
                      <div className="flex gap-1 text-xs">
                        <button
                          type="button"
                          onClick={() => lam(() => kho.xoaLo(lo.id))}
                          className="rounded-lg px-2 py-1.5 font-medium text-brand hover:bg-brand-soft"
                        >
                          {t.dungHet}
                        </button>
                        <button
                          type="button"
                          onClick={() => lam(() => kho.xoaLo(lo.id))}
                          className="rounded-lg px-2 py-1.5 font-medium text-red-700 hover:bg-red-50"
                        >
                          {t.boDi}
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
    </div>
  )
}

function DiCho({ dl, ngay, ten, monTheoId, lam }: PhanChung) {
  const sapToi = dl.thucDon.filter((m) => m.ngay >= ngay)
  const ct = new Map(dl.congThuc.map((c) => [c.id, c]))
  const { canMua } = lapDanhSachDiCho(sapToi, ct, dl.lo, tapCoSan(dl.mon))
  return (
    <div className="flex flex-col gap-5 lg:max-w-3xl">
      <section aria-labelledby="can-mua">
        <h2 id="can-mua" className="mb-2 text-sm font-semibold">
          {t.canMua(canMua.length)}
        </h2>
        {!canMua.length ? (
          <p className="text-sm text-muted">
            {sapToi.length ? t.duDo : t.chuaLenMon}{' '}
            <Link to="/len-mon" className="font-semibold text-brand underline">
              {t.diLenMon}
            </Link>
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {canMua.map((d) => {
              const m = monTheoId.get(d.monId)
              const soLuong = Math.max(d.luong, 1)
              return (
                <li key={d.monId} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {ten(d.monId)}
                      {d.luong > 0 && (
                        <span className="font-normal text-muted">
                          {' '}
                          × {d.luong} {m?.khauPhan.replace(/^1\s+/, '')}
                        </span>
                      )}
                    </p>
                    <ul className="list-disc pl-5 text-xs text-muted">
                      {d.choMon.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      lam(() =>
                        kho.themLo({
                          monId: d.monId,
                          soLuong,
                          ngayNhap: ngay,
                          hanDung: hanDungMacDinh(ngay, m?.soNgayBaoQuan),
                          nguonNhap: 'tay',
                        }),
                      )
                    }
                    className="shrink-0 rounded-xl border border-brand px-3 py-2 text-sm font-semibold text-brand hover:bg-brand-soft"
                  >
                    {t.daMua}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {sapToi.length > 0 && (
        <section aria-labelledby="thuc-don">
          <h2 id="thuc-don" className="mb-2 text-sm font-semibold">
            {t.thucDon}
          </h2>
          <ul className="flex flex-col gap-2">
            {sapToi.map((m) => (
              <li key={m.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-sm shadow-sm">
                <span className="flex-1">
                  {m.congThucId ? (ct.get(m.congThucId)?.ten ?? m.congThucId) : ten(m.monId ?? '')}
                  <span className="text-muted">
                    {' '}
                    · {t.ngayBua(m.ngay === ngay, vi.pages.goiYMon.buaLuaChon[m.bua].ten)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => lam(() => kho.xoaThucDon(m.id))}
                  aria-label={t.xoaKhoiThucDon}
                  className="px-2 text-lg text-muted"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function NutTron(props: { nhan: string; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      aria-label={props.nhan}
      className="flex size-8 items-center justify-center rounded-full border border-line text-lg hover:bg-cream"
    >
      {props.children}
    </button>
  )
}

function HopThem(props: {
  open: boolean
  onDong: () => void
  nguyenLieu: MonAn[]
  ngay: string
  onThem: (lo: Omit<LoKho, 'id'>) => void
}) {
  const [monId, setMonId] = useState('')
  const [soLuong, setSoLuong] = useState(1)
  const [han, setHan] = useState('')
  const chon = props.nguyenLieu.find((m) => m.id === monId)
  const hanMacDinh = hanDungMacDinh(props.ngay, chon?.soNgayBaoQuan)
  return (
    <Modal open={props.open} onClose={props.onDong} title={t.themDo}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!chon || soLuong <= 0) return
          props.onThem({
            monId,
            soLuong,
            ngayNhap: props.ngay,
            hanDung: han || hanMacDinh,
            nguonNhap: 'tay',
          })
          setMonId('')
          setSoLuong(1)
          setHan('')
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t.nguyenLieu}
          <select
            value={monId}
            onChange={(e) => {
              setMonId(e.target.value)
              setHan('')
            }}
            required
            className="rounded-xl border border-line bg-white px-3 py-2.5 font-normal"
          >
            <option value="">{t.chon}</option>
            {props.nguyenLieu.map((m) => (
              <option key={m.id} value={m.id}>
                {m.ten} ({m.khauPhan})
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t.soLuong}
          <input
            type="number"
            min={1}
            step={1}
            value={soLuong}
            onChange={(e) => setSoLuong(Number(e.target.value))}
            className="rounded-xl border border-line px-3 py-2.5 font-normal"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t.hanDung}
          <input
            type="date"
            value={han || (chon ? hanMacDinh : '')}
            onChange={(e) => setHan(e.target.value)}
            disabled={!chon}
            className="rounded-xl border border-line px-3 py-2.5 font-normal"
          />
        </label>
        <button
          type="submit"
          disabled={!chon}
          className="rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
        >
          {t.themVaoKho}
        </button>
      </form>
    </Modal>
  )
}
