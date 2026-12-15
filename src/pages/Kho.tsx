import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { homNay, kho } from '../data'
import { vi } from '../i18n/vi'
import { lapDanhSachDiCho } from '../lib/diCho'
import { dinhLuong } from '../lib/dinhLuong'
import { hanDungMacDinh, nhomHan, soNgayGiua, trangThaiCongThuc, xepTheoHan, type NhomHan } from '../lib/kho'
import { congNgay } from '../lib/nhatKy'
import { boDau } from '../data/ngay'
import { docLangPhi, doiLuonCo, ghiLangPhi, sapHetHan, tapCoSanMacDinh, tapLuonCo, docCongThucAI } from '../lib/thietBi'
import type { CongThuc, LoKho, MonAn, MucThucDon } from '../types'

// Bố cục theo bản demo v2: 2 cột trên máy tính (trái: cảnh báo, nhập kho, danh sách, Luôn có;
// phải: Chống lãng phí, Nấu được, Đi chợ). Điện thoại xếp 1 cột, cột phải lên trên.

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

const the = 'rounded-[18px] bg-white p-3.5 shadow-sm'
const nutChinh = 'bg-brand font-bold text-white hover:bg-brand-strong'
const ngayThang = (n: string) => `${n.slice(8, 10)}/${n.slice(5, 7)}`
const donVi = (m: MonAn | undefined) => m?.khauPhan.replace(/^1\s+/, '') ?? ''

export function Kho() {
  const ngay = homNay()
  const [thamSo] = useSearchParams()
  const [tab, setTab] = useState<'co' | 'mua'>(() => (thamSo.get('tab') === 'mua' ? 'mua' : 'co'))
  const [dl, setDl] = useState<DuLieu | null>(null)
  const [loi, setLoi] = useState('')
  const [lanTai, setLanTai] = useState(0)
  const [meo, setMeo] = useState(false)
  const [, setLanDoi] = useState(0)

  useEffect(() => {
    let huy = false
    Promise.all([kho.danhSachMon(), kho.danhSachLo(), kho.danhSachCongThuc(), kho.thucDon()])
      .then(([mon, lo, congThuc, thucDon]) => !huy && (setDl({ mon, lo, congThuc: [...congThuc, ...docCongThucAI()], thucDon }), setLoi('')))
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

  const soCanMua = useMemo(() => {
    if (!dl) return 0
    const ct = new Map(dl.congThuc.map((c) => [c.id, c]))
    return lapDanhSachDiCho(
      dl.thucDon.filter((m) => m.ngay >= ngay),
      ct,
      dl.lo,
      tapLuonCo(dl.mon),
    ).canMua.length
  }, [dl, ngay])

  return (
    <>
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold lg:text-3xl">
          {t.title}
          <button
            type="button"
            onClick={() => setMeo((x) => !x)}
            aria-expanded={meo}
            aria-label={vi.pages.troLy.meo}
            className="flex size-[34px] shrink-0 items-center justify-center rounded-full border border-line bg-white text-base"
          >
            💡
          </button>
        </h1>
        {meo && (
          <ul className="mt-2 list-disc rounded-xl bg-white px-6 py-3 text-sm lg:max-w-3xl">
            {t.meoNoiDung.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        )}
      </div>

      <div role="tablist" aria-label={t.title} className="flex gap-1 self-start rounded-full bg-cream p-1">
        {(['co', 'mua'] as const).map((k) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`min-h-9 rounded-full px-3.5 text-[13px] font-bold ${tab === k ? 'bg-brand text-white' : ''}`}
          >
            {k === 'co' ? t.dangCo : t.diChoSo(soCanMua)}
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
        <DangCo
          dl={dl}
          ngay={ngay}
          ten={ten}
          monTheoId={monTheoId}
          lam={lam}
          soCanMua={soCanMua}
          moDiCho={() => setTab('mua')}
          daDoi={() => setLanDoi((n) => n + 1)}
        />
      )}
      {dl && tab === 'mua' && <DiCho dl={dl} ngay={ngay} ten={ten} monTheoId={monTheoId} lam={lam} />}
      <p className="text-xs text-muted">{t.ghiChuHan}</p>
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

function NutNho(props: { onClick: () => void; children: ReactNode; tone?: 'chinh' | 'canh' ; nhan?: string }) {
  const mau =
    props.tone === 'canh'
      ? 'border-[#E9B4A6] bg-[#FBE1DA] text-[#8A2E12]'
      : 'border-line bg-white hover:bg-cream'
  return (
    <button
      type="button"
      onClick={props.onClick}
      aria-label={props.nhan}
      className={`min-h-8 rounded-full border px-2.5 text-xs font-semibold ${mau}`}
    >
      {props.children}
    </button>
  )
}

function DangCo({
  dl,
  ngay,
  ten,
  monTheoId,
  lam,
  soCanMua,
  moDiCho,
  daDoi,
}: PhanChung & { soCanMua: number; moDiCho: () => void; daDoi: () => void }) {
  const [loc, setLoc] = useState<'tat_ca' | 'sap'>('tat_ca')
  const [go, setGo] = useState('')
  const [chon, setChon] = useState<MonAn | null>(null)
  const [soLuong, setSoLuong] = useState(1)
  const [bao, setBao] = useState('')

  const conDung = dl.lo.filter((l) => l.soLuong > 0)
  const gap = conDung.filter((l) => {
    const n = soNgayGiua(ngay, l.hanDung)
    return n >= 0 && n <= 1
  })
  const sap = conDung.filter((l) => sapHetHan(l, ngay))
  const dsCanhBao = (gap.length ? gap : sap).slice(0, 4)

  const luonCo = tapLuonCo(dl.mon)
  const macDinh = tapCoSanMacDinh(dl.mon)
  const nguyenLieu = dl.mon.filter((m) => m.loai === 'nguyen_lieu')
  const nauDuoc = dl.congThuc.filter((c) => trangThaiCongThuc(c, dl.lo, luonCo, ngay).thieu.length === 0).length
  const lp = docLangPhi()

  const tu = boDau(go.trim())
  const khop = tu
    ? nguyenLieu.filter((m) => !luonCo.has(m.id) && boDau(m.ten).includes(tu)).slice(0, 8)
    : []

  const chonMon = (m: MonAn) => {
    setChon(m)
    setSoLuong(1)
    setBao('')
  }
  const themVaoKho = () =>
    chon &&
    lam(async () => {
      await kho.themLo({
        monId: chon.id,
        soLuong,
        ngayNhap: ngay,
        hanDung: hanDungMacDinh(ngay, chon.soNgayBaoQuan),
        nguonNhap: 'tay',
      })
      setBao(t.daThem(chon.ten))
      setChon(null)
      setGo('')
    })

  const dungLo = (lo: LoKho, het: boolean) =>
    lam(async () => {
      if (sapHetHan(lo, ngay)) ghiLangPhi('dungKip')
      if (het || lo.soLuong <= 1) await kho.xoaLo(lo.id)
      else await kho.suaLo(lo.id, { soLuong: lo.soLuong - 1 })
    })
  const boLo = (lo: LoKho) =>
    lam(async () => {
      ghiLangPhi('boDi', 1, undefined, ten(lo.monId))
      await kho.xoaLo(lo.id)
    })

  const hienThi = xepTheoHan(loc === 'sap' ? conDung.filter((l) => soNgayGiua(ngay, l.hanDung) <= 3) : conDung)
  const nhom = new Map<NhomHan, LoKho[]>()
  for (const lo of hienThi) {
    const k = nhomHan(lo, ngay)
    nhom.set(k, [...(nhom.get(k) ?? []), lo])
  }

  const cotPhai = (
    <div className="flex min-w-0 flex-col gap-3">
      <section className={`${the} flex flex-col gap-2`} aria-labelledby="chong-lang-phi">
        <h2 id="chong-lang-phi" className="text-sm font-bold">
          {t.chongLangPhi}
        </h2>
        <div className="grid grid-cols-3 gap-1.5 text-center">
          {(
            [
              [sap.length, t.sapHet],
              [lp.dungKip, t.dungKip],
              [lp.boDi, t.boDiSo],
            ] as const
          ).map(([so, nhan]) => (
            <div key={nhan} className="rounded-xl bg-cream px-1 py-2">
              <div className="text-xl font-bold">{so}</div>
              <div className="text-[11px] text-muted">{nhan}</div>
            </div>
          ))}
        </div>
        {lp.daBo.length > 0 && <p className="text-xs text-muted">{t.daBo(lp.daBo.join(', '))}</p>}
      </section>
      <Link to="/goi-y-mon?kho=1" className={`${the} flex min-h-[60px] items-center gap-3`}>
        <span className="text-2xl" aria-hidden="true">
          🍳
        </span>
        <span className="flex-1 text-[15px] font-bold">{t.nauDuoc(nauDuoc)}</span>
        <span className="text-xl text-muted" aria-hidden="true">
          ›
        </span>
      </Link>
      <button type="button" onClick={moDiCho} className={`${the} flex min-h-[60px] items-center gap-3 text-left`}>
        <span className="text-2xl" aria-hidden="true">
          🛒
        </span>
        <span className="flex-1 text-[15px] font-bold">{t.canMuaTong(soCanMua)}</span>
        <span className="text-xl text-muted" aria-hidden="true">
          ›
        </span>
      </button>
    </div>
  )

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="order-2 flex min-w-0 flex-col gap-3 lg:order-1">
        <section className={`${the} flex flex-col gap-2.5 bg-[#FFF1E6]`} aria-live="polite">
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-2xl" aria-hidden="true">
              🔔
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{t.canhBao(gap.length, sap.length)}</p>
              {!gap.length && !sap.length && <p className="text-xs text-muted">{t.canhBaoPhu}</p>}
              {dsCanhBao.length > 0 && (
                <ul className="mt-0.5 list-disc pl-[18px] text-xs">
                  {dsCanhBao.map((l) => (
                    <li key={l.id}>
                      {ten(l.monId)} · {t.conNgay(soNgayGiua(ngay, l.hanDung))}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <Link to="/goi-y-mon?kho=1" className={`flex min-h-11 items-center justify-center rounded-xl text-sm ${nutChinh}`}>
            {t.nauGi}
          </Link>
        </section>

        <section className={`${the} flex flex-col gap-2.5`} aria-labelledby="nhap-kho">
          <h2 id="nhap-kho" className="text-sm font-bold">
            {t.nhapKho}
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {t.kieuNhap.map((k) => (
              <Link
                key={k.che_do}
                to={`/nhap-kho-anh?che_do=${k.che_do}`}
                className="flex min-h-[76px] flex-col items-center justify-center gap-0.5 rounded-[14px] border border-line bg-cream px-1 py-1.5 text-center"
              >
                <span className="text-xl" aria-hidden="true">
                  {k.icon}
                </span>
                <span className="text-[13px] font-bold">{k.ten}</span>
                <span className="text-[10.5px] leading-tight text-muted">{k.phu}</span>
              </Link>
            ))}
          </div>
          <form
            className="flex gap-1.5"
            onSubmit={(e) => {
              e.preventDefault()
              if (khop[0]) chonMon(khop[0])
            }}
          >
            <input
              type="text"
              value={go}
              onChange={(e) => {
                setGo(e.target.value)
                setBao('')
              }}
              placeholder={t.goTen}
              aria-label={t.goTen}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-line px-3 text-[15px] font-semibold"
            />
            <button type="submit" className={`min-h-11 whitespace-nowrap rounded-xl px-3.5 text-[13px] ${nutChinh}`}>
              {t.themNut}
            </button>
          </form>
          {tu && <p className="text-xs text-muted">{khop.length ? t.khop(khop.length, khop[0].ten) : t.khongKhop}</p>}
          {khop.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {khop.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => chonMon(m)}
                  className="min-h-[34px] rounded-full border border-dashed border-line bg-white px-3 text-xs font-semibold text-brand"
                >
                  + {m.ten}
                </button>
              ))}
            </div>
          )}
          {chon && (
            <div className="flex flex-col gap-2 rounded-[14px] bg-cream px-3 py-2.5">
              <span className="text-sm font-bold">{t.muaBaoNhieu(chon.ten)}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={t.bot}
                  onClick={() => setSoLuong((n) => Math.max(1, n - 1))}
                  className="size-11 rounded-xl border border-line bg-white text-xl"
                >
                  −
                </button>
                <input
                  type="number"
                  min={1}
                  value={soLuong}
                  onChange={(e) => setSoLuong(Math.max(1, Number(e.target.value) || 1))}
                  aria-label={t.soLuong}
                  className="min-h-11 w-20 rounded-xl border border-line text-center text-base font-bold"
                />
                <span className="text-sm">{donVi(chon)}</span>
                <button
                  type="button"
                  aria-label={t.them1}
                  onClick={() => setSoLuong((n) => n + 1)}
                  className="size-11 rounded-xl border border-line bg-white text-xl"
                >
                  +
                </button>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={themVaoKho} className={`min-h-11 flex-1 rounded-xl text-sm ${nutChinh}`}>
                  {t.themVaoKho}
                </button>
                <button
                  type="button"
                  onClick={() => setChon(null)}
                  className="min-h-11 rounded-xl border border-line bg-white px-3.5 text-[13px] font-semibold"
                >
                  {t.huy}
                </button>
              </div>
            </div>
          )}
          {bao && (
            <p role="status" className="rounded-[10px] bg-brand-soft px-2.5 py-2 text-xs">
              {bao}
            </p>
          )}
        </section>

        <div className="flex flex-wrap gap-1.5">
          {(['tat_ca', 'sap'] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={loc === k}
              onClick={() => setLoc(k)}
              className={`min-h-10 rounded-full border px-3 text-[13px] font-semibold ${
                loc === k ? 'border-brand bg-brand text-white' : 'border-line bg-white'
              }`}
            >
              {t.loc[k]}
            </button>
          ))}
        </div>

        {!hienThi.length && <p className="rounded-xl bg-white p-3 text-[13px]">{conDung.length ? t.khongCoMuc : t.trong}</p>}
        {(Object.keys(t.tieuDeNhom) as NhomHan[])
          .filter((k) => nhom.has(k))
          .map((k) => (
            <section key={k} className="flex flex-col gap-1.5" aria-labelledby={`nhom-${k}`}>
              <h2 id={`nhom-${k}`} className="text-xs font-bold tracking-wide">
                {t.tieuDeNhom[k]}
              </h2>
              {nhom.get(k)!.map((lo) => {
                const con = soNgayGiua(ngay, lo.hanDung)
                const m = monTheoId.get(lo.monId)
                return (
                  <div key={lo.id} className="flex flex-col gap-1.5 rounded-[14px] bg-white px-3 py-2.5 shadow-sm">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-bold">{ten(lo.monId)}</span>
                      <span className="whitespace-nowrap text-sm font-bold">
                        {lo.soLuong} {donVi(m)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ${mauNhom[k]}`}>
                        {t.conNgay(con)} · {ngayThang(lo.hanDung)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <NutNho nhan={t.bot} onClick={() => dungLo(lo, false)}>
                        − 1 {donVi(m)}
                      </NutNho>
                      <NutNho nhan={t.them1} onClick={() => lam(() => kho.suaLo(lo.id, { soLuong: lo.soLuong + 1 }))}>
                        +
                      </NutNho>
                      {con < 0 ? (
                        <NutNho tone="canh" onClick={() => boLo(lo)}>
                          {t.boDi}
                        </NutNho>
                      ) : (
                        <>
                          <NutNho onClick={() => dungLo(lo, true)}>{t.dungHet}</NutNho>
                          <NutNho tone="canh" onClick={() => boLo(lo)}>
                            {t.boDi}
                          </NutNho>
                        </>
                      )}
                      <NutNho onClick={() => lam(() => kho.suaLo(lo.id, { hanDung: congNgay(lo.hanDung, -1) }))}>
                        {t.hanTru}
                      </NutNho>
                      <NutNho onClick={() => lam(() => kho.suaLo(lo.id, { hanDung: congNgay(lo.hanDung, 1) }))}>
                        {t.hanCong}
                      </NutNho>
                    </div>
                  </div>
                )
              })}
            </section>
          ))}

        <section className="flex flex-col gap-1.5 rounded-[14px] bg-white px-3 py-2.5 shadow-sm" aria-labelledby="luon-co">
          <h2 id="luon-co" className="text-xs font-bold">
            {t.luonCo}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {nguyenLieu
              .filter((m) => luonCo.has(m.id))
              .map((m) => (
                <span key={m.id} className="inline-flex items-center rounded-full bg-cream pl-3 text-[13px] font-semibold">
                  {m.ten}
                  <button
                    type="button"
                    aria-label={t.boLuonCo(m.ten)}
                    onClick={() => {
                      doiLuonCo(m.id, macDinh.has(m.id), false)
                      daDoi()
                    }}
                    className="size-8 text-base text-muted"
                  >
                    ×
                  </button>
                </span>
              ))}
            <select
              value=""
              aria-label={t.themLuonCo}
              onChange={(e) => {
                const id = e.target.value
                if (!id) return
                doiLuonCo(id, macDinh.has(id), true)
                daDoi()
              }}
              className="min-h-8 rounded-full border border-dashed border-line bg-white px-2 text-xs font-semibold text-brand"
            >
              <option value="">{t.themLuonCo}</option>
              {nguyenLieu
                .filter((m) => !luonCo.has(m.id))
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.ten}
                  </option>
                ))}
            </select>
          </div>
        </section>
      </div>
      <div className="order-1 lg:order-2">{cotPhai}</div>
    </div>
  )
}
function DiCho({ dl, ngay, ten, monTheoId, lam }: PhanChung) {
  const sapToi = dl.thucDon.filter((m) => m.ngay >= ngay)
  const ct = new Map(dl.congThuc.map((c) => [c.id, c]))
  const { canMua } = lapDanhSachDiCho(sapToi, ct, dl.lo, tapLuonCo(dl.mon))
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
                          · {dinhLuong(d.luong, m)}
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

