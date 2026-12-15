import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { BangNguyenLieu } from '../components/BangNguyenLieu'
import { EstimateNote } from '../components/EstimateNote'
import { Modal } from '../components/Modal'
import { ai, homNay, kho } from '../data'
import { anMon, nauCongThuc } from '../data/hanhDong'
import { vi } from '../i18n/vi'
import { lapDanhSachDiCho } from '../lib/diCho'
import { dinhLuong } from '../lib/dinhLuong'
import { buaTheoGio } from '../lib/goiYMon'
import { hanDungMacDinh, luongDangCo, trangThaiCongThuc } from '../lib/kho'
import { congNgay } from '../lib/nhatKy'
import { baoDaGhiDong } from '../lib/suKien'
import { docCongThucAI, luuCongThucAI, tapLuonCo } from '../lib/thietBi'
import { sangCongThuc, type CongThucAI } from '../lib/timCongThuc'
import { khoDangCoChu } from '../lib/troLy'
import type { Bua, CongThuc, LoKho, MonAn, MucThucDon, Ngay } from '../types'

const t = vi.pages.lenMon
const tenBua = vi.pages.goiYMon.buaLuaChon
const so = (n: number) => Math.round(n).toLocaleString('vi-VN')

type DuLieu = { mon: MonAn[]; congThuc: CongThuc[]; lo: LoKho[]; thucDon: MucThucDon[]; cheDoAn: 'binh_thuong' | 'chay' }
type LocPhut = 'tat_ca' | '15' | '30'
/** Món đang mở: công thức có sẵn, công thức ✦ AI (chưa lưu), hoặc món ăn ngoài. */
type MonMo = { kieu: 'ct'; c: CongThuc } | { kieu: 'ai'; a: CongThucAI } | { kieu: 'ngoai'; m: MonAn }

const nutPill = (bat: boolean) =>
  `min-h-9 rounded-full px-3.5 text-[13px] font-bold ${bat ? 'bg-white text-ink shadow-sm' : 'text-muted'}`
const chip = (bat: boolean) =>
  `min-h-9 rounded-full border px-3 text-[13px] font-semibold ${bat ? 'border-brand bg-brand text-white' : 'border-line bg-white'}`

// Lên món theo demo: thực đơn đã lên ở đầu, 2 tab Nấu ở nhà / Ăn ngoài, ✦ Tìm công thức, bấm món để mở
// "Nhà đã có gì?" (đánh dấu đồ đã có), chọn ngày + bữa rồi Thêm vào thực đơn; đồ còn thiếu vào Đi chợ.
export function LenMon() {
  const ngay = homNay()
  const [tab, setTab] = useState<'tu_nau' | 'an_ngoai'>('tu_nau')
  const [loaiDam, setLoaiDam] = useState('tat_ca')
  const [phut, setPhut] = useState<LocPhut>('tat_ca')
  const [tim, setTim] = useState('')
  const [dl, setDl] = useState<DuLieu | null>(null)
  const [loi, setLoi] = useState('')
  const [bao, setBao] = useState('')
  const [meo, setMeo] = useState(false)
  const [lanTai, setLanTai] = useState(0)
  const [mo, setMo] = useState<MonMo | null>(null)
  const [cauAI, setCauAI] = useState('')
  const [dangAI, setDangAI] = useState(false)
  const [kqAI, setKqAI] = useState<{ loiNhan: string; ds: CongThucAI[] } | null>(null)

  useEffect(() => {
    let huy = false
    Promise.all([kho.danhSachMon(), kho.danhSachCongThuc(), kho.danhSachLo(), kho.thucDon(), kho.docHoSo()])
      .then(
        ([mon, congThuc, lo, thucDon, hoSo]) =>
          !huy &&
          (setDl({
            mon,
            congThuc: [...congThuc, ...docCongThucAI()],
            lo,
            thucDon,
            cheDoAn: hoSo?.cheDoAn ?? 'binh_thuong',
          }),
          setLoi('')),
      )
      .catch(() => !huy && setLoi(t.loiTai))
    return () => {
      huy = true
    }
  }, [lanTai])

  const monTheoId = useMemo(() => new Map((dl?.mon ?? []).map((m) => [m.id, m])), [dl])
  const ctTheoId = useMemo(() => new Map((dl?.congThuc ?? []).map((c) => [c.id, c])), [dl])
  const aiTheoMon = useMemo(
    () => new Map((dl?.congThuc ?? []).filter((c) => c.nguon === 'ai' && c.monId).map((c) => [c.monId!, c])),
    [dl],
  )
  const coSan = useMemo(() => tapLuonCo(dl?.mon ?? []), [dl])

  const lam = async (viec: () => Promise<string>) => {
    try {
      setBao(await viec())
      setLanTai((n) => n + 1)
    } catch {
      setLoi(t.loiGhi)
    }
  }

  const timAI = async (e?: FormEvent, cau = cauAI) => {
    e?.preventDefault()
    if (!dl || !cau.trim() || dangAI) return
    setCauAI(cau)
    setDangAI(true)
    setLoi('')
    const kq = await ai.timCongThuc({
      cau: cau.trim(),
      khoDangCo: khoDangCoChu(dl.lo, dl.mon, ngay),
      bangMon: dl.mon,
      cheDoAn: dl.cheDoAn,
    })
    setDangAI(false)
    if (!kq.ok) return setLoi(kq.thongBao)
    setKqAI({ loiNhan: kq.duLieu.tuChoi ?? kq.duLieu.loiNhan, ds: kq.duLieu.congThuc })
  }

  const loaiDamCo = [...new Set((dl?.congThuc ?? []).filter((c) => c.nguon !== 'ai').map((c) => c.loaiDam))]
  const dsCongThuc = (dl?.congThuc ?? [])
    .filter((c) => c.nguon !== 'ai')
    .filter((c) => loaiDam === 'tat_ca' || c.loaiDam === loaiDam)
    .filter((c) => phut === 'tat_ca' || c.soPhut <= Number(phut))
    .map((c) => ({ c, tt: trangThaiCongThuc(c, dl!.lo, coSan, ngay) }))
    .sort((a, b) => a.tt.thieu.length - b.tt.thieu.length || b.tt.cuuDo - a.tt.cuuDo)
  const tuKhoa = tim.trim().toLowerCase()
  const dsAnNgoai = (dl?.mon ?? []).filter(
    (m) => m.loai === 'mon_an' && m.khuVuc === 'an_ngoai' && m.ten.toLowerCase().includes(tuKhoa),
  )
  const sapToi = (dl?.thucDon ?? []).filter((m) => m.ngay >= ngay)
  const soCanMua = dl ? lapDanhSachDiCho(sapToi, ctTheoId, dl.lo, coSan).canMua.length : 0

  return (
    <>
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold lg:text-[26px]">
          {t.title}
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
      {bao && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-brand-soft px-4 py-3 text-sm">
          <span className="flex-1">{bao}</span>
          <button type="button" onClick={() => setBao('')} className="min-h-9 rounded-full px-3 text-sm font-bold">
            OK
          </button>
        </p>
      )}
      {!dl && !loi && <p className="text-sm text-muted">{t.dangTai}</p>}

      <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex flex-col gap-3">
          {dl && (
            <section aria-labelledby="thuc-don" className="rounded-[18px] bg-white px-3.5 py-3 shadow-sm">
              <div className="flex items-center justify-between pb-1">
                <h2 id="thuc-don" className="text-[15px] font-bold">
                  {t.thucDonDaLen}
                </h2>
                <span className="text-xs text-muted">{t.soMon(sapToi.length)}</span>
              </div>
              {!sapToi.length && <p className="text-sm text-muted">{t.chuaCo}</p>}
              <ul className="flex flex-col divide-y divide-line">
                {sapToi.map((m) => {
                  const ct = m.congThucId ? ctTheoId.get(m.congThucId) : m.monId ? aiTheoMon.get(m.monId) : undefined
                  const ten = ct?.ten ?? (m.monId ? (monTheoId.get(m.monId)?.ten ?? m.monId) : '')
                  const homNayLa = m.ngay === ngay
                  return (
                    <li key={m.id} className="flex flex-col gap-1 py-2">
                      <div className="flex items-center gap-2 text-sm">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-muted">
                            {homNayLa ? t.homNay : t.ngayMai}, {tenBua[m.bua].ten.toLowerCase()}
                          </p>
                          <p className="font-semibold">
                            {ct?.nguon === 'ai' && <span className="text-[#235673]">✦ </span>}
                            {ten}
                          </p>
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
                            className="min-h-9 rounded-full bg-brand px-3.5 text-[13px] font-bold text-white hover:bg-brand-strong"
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
                          className="flex size-9 items-center justify-center rounded-full text-muted hover:bg-cream"
                        >
                          ✕
                        </button>
                      </div>
                      {ct && ct.nguyenLieu.length > 0 && (
                        <details>
                          <summary className="cursor-pointer text-xs font-semibold">{vi.pages.troLy.xemNguyenLieu}</summary>
                          <div className="mt-1">
                            <BangNguyenLieu nho nguyenLieu={ct.nguyenLieu} monTheoId={monTheoId} lo={dl.lo} coSan={coSan} ngay={m.ngay} />
                          </div>
                        </details>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          <div role="tablist" aria-label={t.title} className="flex w-fit gap-1 rounded-full bg-[#EFE9D6] p-1">
            {(['tu_nau', 'an_ngoai'] as const).map((k) => (
              <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={nutPill(tab === k)}>
                {k === 'tu_nau' ? t.nauNha : t.anNgoai}
              </button>
            ))}
          </div>

          {dl && tab === 'tu_nau' && (
            <>
              <form onSubmit={timAI} className="flex flex-col gap-2 rounded-[18px] bg-[#F5EFFC] p-3.5">
                <label htmlFor="mon-q" className="text-sm font-bold">
                  {t.timLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    id="mon-q"
                    value={cauAI}
                    onChange={(e) => setCauAI(e.target.value)}
                    placeholder={t.timGoiY}
                    maxLength={200}
                    className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={dangAI || !cauAI.trim()}
                    className="min-h-11 shrink-0 rounded-xl bg-[#6B4BA8] px-3.5 text-sm font-bold text-white disabled:opacity-60"
                  >
                    {t.timNut}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {t.timMau.map((x) => (
                    <button
                      key={x}
                      type="button"
                      onClick={() => void timAI(undefined, x)}
                      className="min-h-[34px] rounded-full border border-line bg-white px-3 text-xs font-semibold"
                    >
                      {x}
                    </button>
                  ))}
                </div>
                {dangAI && (
                  <p role="status" className="text-sm text-[#6B4BA8]">
                    {t.dangNghi}
                  </p>
                )}
                {kqAI && (
                  <div className="flex flex-col gap-2">
                    {ai.laGia && <p className="text-xs font-semibold text-amber-700">{t.aiGia}</p>}
                    {kqAI.loiNhan && <p className="text-sm">{kqAI.loiNhan}</p>}
                    <div className="grid gap-2 sm:grid-cols-2">
                      {kqAI.ds.map((a) => {
                        const thieu = a.nguyenLieu.filter(
                          (n) => !n.monId || (!coSan.has(n.monId) && n.luong > luongDangCo(dl.lo, n.monId, ngay)),
                        ).length
                        return (
                          <TheMon
                            key={a.ten}
                            tag={thieu ? t.thieuN(thieu) : t.duDo}
                            duDo={!thieu}
                            phu={t.tagAI}
                            ten={a.ten}
                            meta={`${so(a.kcal)} kcal · P ${so(a.proteinG)} g · ${t.phut(a.soPhut)}`}
                            onMo={() => setMo({ kieu: 'ai', a })}
                          />
                        )
                      })}
                    </div>
                  </div>
                )}
              </form>

              <div className="flex flex-col gap-2">
                <div role="group" aria-label={t.loaiDam} className="flex flex-wrap gap-1.5">
                  {['tat_ca', ...loaiDamCo].map((k) => (
                    <button key={k} type="button" aria-pressed={loaiDam === k} onClick={() => setLoaiDam(k)} className={chip(loaiDam === k)}>
                      {k === 'tat_ca' ? t.tatCa : (t.tenDam[k as keyof typeof t.tenDam] ?? k)}
                    </button>
                  ))}
                </div>
                <div role="group" aria-label={t.thoiGian} className="flex flex-wrap gap-1.5">
                  {(Object.keys(t.phutLuaChon) as LocPhut[]).map((k) => (
                    <button key={k} type="button" aria-pressed={phut === k} onClick={() => setPhut(k)} className={chip(phut === k)}>
                      {t.phutLuaChon[k]}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-muted">{t.danhSachNote}</p>
              {!dsCongThuc.length && <p className="text-sm text-muted">{t.khongCo}</p>}
              <div className="grid gap-2 sm:grid-cols-2">
                {dsCongThuc.map(({ c, tt }) => (
                  <TheMon
                    key={c.id}
                    tag={tt.thieu.length ? t.thieuN(tt.thieu.length) : t.duDo}
                    duDo={!tt.thieu.length}
                    phu={t.tenDam[c.loaiDam as keyof typeof t.tenDam] ?? ''}
                    ten={c.ten}
                    meta={`${so(c.kcal)} kcal · P ${so(c.proteinG)} g · ${t.phut(c.soPhut)}`}
                    onMo={() => setMo({ kieu: 'ct', c })}
                  />
                ))}
              </div>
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
                className="min-h-11 rounded-xl border border-line bg-white px-3"
              />
              {!dsAnNgoai.length && <p className="text-sm text-muted">{t.khongCo}</p>}
              <div className="grid gap-2 sm:grid-cols-2">
                {dsAnNgoai.map((m) => (
                  <TheMon
                    key={m.id}
                    tag={t.anNgoai}
                    duDo
                    phu=""
                    ten={m.ten}
                    meta={`${so(m.kcal)} kcal · P ${so(m.proteinG)} g · ${m.khauPhan}`}
                    onMo={() => setMo({ kieu: 'ngoai', m })}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="order-first lg:sticky lg:top-6 lg:order-none">
          <Link
            to="/kho?tab=mua"
            className="flex min-h-[60px] items-center gap-3 rounded-[18px] bg-white px-4 shadow-sm hover:ring-2 hover:ring-brand/30"
          >
            <span className="text-2xl" aria-hidden="true">
              🛒
            </span>
            <span className="flex-1 text-sm font-bold">{t.canMua(soCanMua)}</span>
            <span aria-hidden="true">›</span>
          </Link>
        </div>
      </div>

      <p className="text-xs text-muted">{t.chuThich}</p>
      <EstimateNote />

      {dl && mo && (
        <HopMon
          mo={mo}
          dl={dl}
          ngay={ngay}
          monTheoId={monTheoId}
          coSan={coSan}
          onDong={() => setMo(null)}
          onXong={(viec) => {
            setMo(null)
            void lam(viec)
          }}
        />
      )}
    </>
  )
}

function TheMon(props: { tag: string; duDo: boolean; phu: string; ten: string; meta: string; onMo: () => void }) {
  return (
    <button
      type="button"
      onClick={props.onMo}
      aria-haspopup="dialog"
      className="flex flex-col gap-1 rounded-[18px] bg-white p-3.5 text-left shadow-sm hover:ring-2 hover:ring-brand/30"
    >
      <span className="flex items-center gap-1.5">
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${props.duDo ? 'bg-brand-soft text-brand' : 'bg-[#FCEFD6] text-[#8A5A00]'}`}
        >
          {props.tag}
        </span>
        {props.phu && <span className="text-[11px] text-muted">{props.phu}</span>}
      </span>
      <span className="font-semibold">{props.ten}</span>
      <span className="text-xs text-muted">{props.meta}</span>
    </button>
  )
}

/** Hộp chi tiết món: "Nhà đã có gì?" (bấm ô đánh dấu đồ đã có: thêm vào Kho), cách làm, chọn ngày + bữa. */
function HopMon(props: {
  mo: MonMo
  dl: DuLieu
  ngay: Ngay
  monTheoId: ReadonlyMap<string, MonAn>
  coSan: ReadonlySet<string>
  onDong: () => void
  onXong: (viec: () => Promise<string>) => void
}) {
  const { mo, dl, ngay, monTheoId, coSan } = props
  const [ngayLen, setNgayLen] = useState<'hom_nay' | 'ngay_mai'>('hom_nay')
  const [bua, setBua] = useState<Bua>(() => buaTheoGio(new Date().getHours()))
  const [daCo, setDaCo] = useState<ReadonlySet<string>>(new Set())

  const ten = mo.kieu === 'ct' ? mo.c.ten : mo.kieu === 'ai' ? mo.a.ten : mo.m.ten
  const dd = mo.kieu === 'ct' ? mo.c : mo.kieu === 'ai' ? mo.a : mo.m
  // Ô nguyên liệu: tên, định lượng, trạng thái so với Kho.
  const o =
    mo.kieu === 'ngoai'
      ? []
      : mo.kieu === 'ct'
        ? mo.c.nguyenLieu.map((n) => ({ key: n.monId, monId: n.monId as string | null, ten: monTheoId.get(n.monId)?.ten ?? n.monId, dl: dinhLuong(n.luong, monTheoId.get(n.monId)), luong: n.luong }))
        : mo.a.nguyenLieu.map((n) => ({ key: n.ten, monId: n.monId, ten: n.ten, dl: n.dinhLuong, luong: n.luong }))
  const trangThai = (x: (typeof o)[number]): 'luon' | 'kho' | 'danh' | 'thieu' | 'khong' => {
    if (!x.monId) return daCo.has(x.key) ? 'danh' : 'khong'
    if (coSan.has(x.monId)) return 'luon'
    const co = luongDangCo(dl.lo, x.monId, ngay)
    if ((x.luong > 0 && co >= x.luong) || (x.luong === 0 && co > 0)) return 'kho'
    return daCo.has(x.key) ? 'danh' : 'thieu'
  }
  const thieu = o.filter((x) => trangThai(x) === 'thieu' || trangThai(x) === 'khong')
  const ngayChon = ngayLen === 'hom_nay' ? ngay : congNgay(ngay, 1)
  const cacBuoc = mo.kieu === 'ct' ? mo.c.cacBuoc : mo.kieu === 'ai' ? mo.a.cacBuoc : []

  /** Đồ đánh dấu "Có ở nhà" mà Kho chưa có: thêm vào Kho, để Đi chợ không bắt mua. */
  const themDoDaDanh = async () => {
    for (const x of o) {
      if (trangThai(x) !== 'danh' || !x.monId) continue
      const m = monTheoId.get(x.monId)
      await kho.themLo({
        monId: x.monId,
        soLuong: Math.max(x.luong - luongDangCo(dl.lo, x.monId, ngay), x.luong > 0 ? 0 : 1),
        ngayNhap: ngay,
        hanDung: hanDungMacDinh(ngay, m?.soNgayBaoQuan),
        nguonNhap: 'tay',
      })
    }
  }
  /** Công thức để Lên món / Nấu: công thức AI thì lưu món (ước tính) và lưu công thức trên máy. */
  const layCongThuc = async (): Promise<CongThuc | null> => {
    if (mo.kieu === 'ct') return mo.c
    if (mo.kieu !== 'ai') return null
    const mon = await kho.luuMonUocTinh({
      ten: mo.a.ten,
      loai: 'mon_an',
      khauPhan: '1 phần',
      khauPhanG: null,
      khuVuc: 'tu_nau',
      nguyenLieu: mo.a.nguyenLieu.map((n) => n.ten),
      nhan: [],
      nguon: t.nguonAI,
      kcal: mo.a.kcal,
      proteinG: mo.a.proteinG,
      carbG: mo.a.carbG,
      fatG: mo.a.fatG,
    })
    const ct = sangCongThuc(mo.a, mon.id, `ai:${mon.id}`)
    luuCongThucAI(ct)
    return ct
  }

  const themThucDon = () =>
    props.onXong(async () => {
      await themDoDaDanh()
      const ct = await layCongThuc()
      if (ct && mo.kieu === 'ct') await kho.themThucDon({ ngay: ngayChon, bua, congThucId: ct.id, monId: null })
      else await kho.themThucDon({ ngay: ngayChon, bua, congThucId: null, monId: ct?.monId ?? (mo.kieu === 'ngoai' ? mo.m.id : '') })
      const muaThem = o.filter((x) => trangThai(x) === 'khong').map((x) => x.ten)
      const xong = t.daLen(ten, ngayLen === 'hom_nay' ? t.homNay : t.ngayMai, tenBua[bua].ten.toLowerCase())
      return muaThem.length ? `${xong} ${t.tuMua(muaThem.join(', '))}` : xong
    })
  const lamLuon = () =>
    props.onXong(async () => {
      await themDoDaDanh()
      if (mo.kieu === 'ngoai') {
        const d = await anMon(kho, mo.m.id, ngay, bua)
        baoDaGhiDong(vi.khung.daGhi(ten), [d.id], (id) => kho.xoaNhatKy(id))
        return t.daAn(ten)
      }
      const ct = (await layCongThuc())!
      const daGhi = await nauCongThuc(kho, ct, ngay, bua)
      return daGhi ? t.daNau(ten) : vi.pages.goiYMon.daNauChuaGhi(ten)
    })

  const nhanO = { luon: t.luonCo, kho: t.coTrongKho, danh: t.coONha, thieu: t.chuaCoNha, khong: t.chuaCoNha }
  return (
    <Modal open onClose={props.onDong} title={`${mo.kieu === 'ai' ? '✦ ' : ''}${ten}`}>
      <div className="flex flex-col gap-2.5">
        <p className="text-xs text-muted">
          {so(dd.kcal)} kcal · P {so(dd.proteinG)} g · C {so(dd.carbG)} g · F {so(dd.fatG)} g
          {mo.kieu !== 'ngoai' && ` · ${t.phut(mo.kieu === 'ct' ? mo.c.soPhut : mo.a.soPhut)}`}
        </p>

        {o.length > 0 && (
          <>
            <h3 className="text-[13px] font-bold">{t.nhaCoGi}</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {o.map((x) => {
                const tt = trangThai(x)
                const bamDuoc = tt === 'thieu' || tt === 'danh' || tt === 'khong'
                const co = tt !== 'thieu' && tt !== 'khong'
                return (
                  <button
                    key={x.key}
                    type="button"
                    aria-pressed={co}
                    disabled={!bamDuoc}
                    onClick={() =>
                      setDaCo((s) => {
                        const moi = new Set(s)
                        if (moi.has(x.key)) moi.delete(x.key)
                        else moi.add(x.key)
                        return moi
                      })
                    }
                    className={`flex min-h-14 flex-col gap-0.5 rounded-xl border px-2.5 py-2 text-left ${
                      co ? 'border-brand bg-brand-soft' : 'border-dashed border-[#E2B27A] bg-[#FFF8EC]'
                    } ${bamDuoc ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    <span className="text-[13px] font-semibold">{x.ten}</span>
                    <span className="text-[11px] text-muted">{x.dl}</span>
                    <span className={`text-[11px] font-semibold ${co ? 'text-brand' : 'text-[#8A5A00]'}`}>
                      {co ? '✓ ' : '○ '}
                      {nhanO[tt]}
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="text-xs font-semibold">
              {thieu.length ? t.conThieu(thieu.map((x) => x.ten.toLowerCase()).join(', ')) : t.duHet}
            </p>
          </>
        )}

        {cacBuoc.length > 0 && (
          <>
            <h3 className="text-[13px] font-bold">{t.cachLam}</h3>
            <ol className="flex list-decimal flex-col gap-0.5 pl-5 text-xs leading-relaxed">
              {cacBuoc.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ol>
          </>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          {(['hom_nay', 'ngay_mai'] as const).map((k) => (
            <button key={k} type="button" aria-pressed={ngayLen === k} onClick={() => setNgayLen(k)} className={`min-h-10 rounded-[10px] border text-[13px] font-semibold ${ngayLen === k ? 'border-brand bg-brand text-white' : 'border-line'}`}>
              {k === 'hom_nay' ? t.homNay : t.ngayMai}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {(Object.keys(tenBua) as Bua[]).map((k) => (
            <button key={k} type="button" aria-pressed={bua === k} onClick={() => setBua(k)} className={`min-h-10 rounded-[10px] border text-[13px] font-semibold ${bua === k ? 'border-brand bg-brand text-white' : 'border-line'}`}>
              {tenBua[k].ten.replace('Bữa ', '')}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-1.5">
          <button type="button" onClick={themThucDon} className="min-h-12 rounded-xl bg-brand text-sm font-bold text-white hover:bg-brand-strong">
            {t.themThucDon}
          </button>
          <button
            type="button"
            onClick={lamLuon}
            disabled={ngayLen !== 'hom_nay'}
            className="min-h-12 rounded-xl border border-brand text-[13px] font-bold text-brand disabled:opacity-40"
          >
            {mo.kieu === 'ngoai' ? t.anLuon : t.nauLuon}
          </button>
        </div>
      </div>
    </Modal>
  )
}
