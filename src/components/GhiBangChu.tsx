import { useState, type FormEvent } from 'react'
import { ai, homNay, kho } from '../data'
import { vi } from '../i18n/vi'
import { docSoLuong, khopMon, tachCau, vietHoaDau } from '../lib/ghiBangChu'
import { baoDaGhi } from '../lib/suKien'
import { buaTheoGio } from '../lib/goiYMon'
import { thuTuBua } from '../lib/nhatKy'
import type { Bua, DinhDuong, MonAn, Ngay } from '../types'
import { EstimateNote } from './EstimateNote'

const t = vi.pages.nhatKy.chu
const tMon = vi.pages.nhatKy
const tenBua = vi.pages.goiYMon.buaLuaChon

/** Một dòng kết quả. `dd` là số của 1 đơn vị; `mon` có khi món đã nằm trong danh sách. */
type Dong = {
  key: number
  ten: string
  khauPhan: string
  dd: DinhDuong
  mon: MonAn | null
  soLuong: string
}

const laUocTinh = (d: Dong) => !d.mon || d.mon.laUocTinh

/** Bữa chọn sẵn: theo giờ nếu đang xem hôm nay, ngày khác thì bữa trưa. */
const buaMacDinh = (ngay: Ngay): Bua => (ngay === homNay() ? buaTheoGio(new Date().getHours()) : 'trua')

// Ô "Mình đã ăn gì?": gõ một câu, app tách món, tra danh sách trước, phần không có thì nhờ AI ước tính.
// cauDau, buaDau: điền sẵn khi mở từ "+ Thêm" của Nhật ký mà món không có trong danh sách.
export function GhiBangChu(props: { ngay: Ngay; onDaLuu: () => void; nhung?: boolean; cauDau?: string; buaDau?: Bua }) {
  const [cau, setCau] = useState(props.cauDau ?? '')
  const [ds, setDs] = useState<Dong[] | null>(null)
  const [bua, setBua] = useState<Bua>(() => props.buaDau ?? buaMacDinh(props.ngay))
  const [dangTinh, setDangTinh] = useState(false)
  const [dangLuu, setDangLuu] = useState(false)
  const [loi, setLoi] = useState('')
  const [thongBao, setThongBao] = useState('')
  const [meo, setMeo] = useState(false)

  async function tinh(e: FormEvent) {
    e.preventDefault()
    const phan = tachCau(cau)
    setLoi('')
    setThongBao('')
    if (phan.length === 0) return setLoi(t.khongDoc)
    setDangTinh(true)
    try {
      const tatCa = await kho.danhSachMon()
      const khop = phan.map((p) => khopMon(p.ten, tatCa))
      const canAI = phan.filter((_, i) => !khop[i])
      let uoc: { ten: string; khauPhan: string; dinhDuong: DinhDuong }[] = []
      if (canAI.length) {
        const kq = await ai.uocTinh(canAI.map(({ ten, donVi }) => ({ ten, donVi })))
        if (!kq.ok) return setLoi(kq.thongBao)
        uoc = kq.duLieu
      }
      let j = 0
      setDs(
        phan.map((p, i) => {
          const m = khop[i]
          const u = m ? null : uoc[j++]
          return {
            key: i,
            ten: m?.ten ?? u?.ten ?? vietHoaDau(p.ten),
            khauPhan: m?.khauPhan ?? u?.khauPhan ?? '1 phần',
            dd: m ? { kcal: m.kcal, proteinG: m.proteinG, carbG: m.carbG, fatG: m.fatG } : u?.dinhDuong ?? { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 },
            mon: m,
            soLuong: String(p.soLuong).replace('.', ','),
          }
        }),
      )
    } catch {
      setLoi(tMon.loiTai)
    } finally {
      setDangTinh(false)
    }
  }

  const sua = (key: number, soLuong: string) => setDs((d) => d && d.map((x) => (x.key === key ? { ...x, soLuong } : x)))
  const bo = (key: number) => setDs((d) => (d && d.length > 1 ? d.filter((x) => x.key !== key) : null))

  const hopLe = !!ds && ds.every((d) => docSoLuong(d.soLuong) !== null)
  const tong = (ds ?? []).reduce(
    (a, d) => {
      const n = docSoLuong(d.soLuong) ?? 0
      return {
        kcal: a.kcal + d.dd.kcal * n,
        proteinG: a.proteinG + d.dd.proteinG * n,
        carbG: a.carbG + d.dd.carbG * n,
        fatG: a.fatG + d.dd.fatG * n,
      }
    },
    { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 },
  )

  /** Món AI ước tính thì lưu thành món riêng của người dùng trước (một lần), trả về id. */
  async function luuMon(d: Dong): Promise<MonAn> {
    if (d.mon) return d.mon
    const mon = await kho.luuMonUocTinh({
      ten: d.ten,
      loai: 'mon_an',
      khauPhan: d.khauPhan,
      khauPhanG: null,
      khuVuc: 'an_ngoai',
      nguyenLieu: [],
      nhan: [],
      nguon: t.nguonAI,
      ...d.dd,
    })
    // Ghi lại để bấm lần nữa không tạo món trùng.
    setDs((x) => x && x.map((y) => (y.key === d.key ? { ...y, mon } : y)))
    return mon
  }

  async function ghi() {
    if (!ds || !hopLe) return
    setDangLuu(true)
    setLoi('')
    try {
      const ids: string[] = []
      for (const d of ds) {
        const mon = await luuMon(d)
        const dong = await kho.themNhatKy({
          ngay: props.ngay,
          bua,
          monId: mon.id,
          soKhauPhan: docSoLuong(d.soLuong)!,
          cachNhap: laUocTinh(d) ? 'uoc_tinh' : 'tay',
        })
        ids.push(dong.id)
      }
      baoDaGhi({
        nhan: vi.khung.daGhi(ds.map((d) => d.ten).join(', ')),
        lam: async () => {
          for (const id of ids) await kho.xoaNhatKy(id)
        },
      })
      setDs(null)
      setCau('')
      props.onDaLuu()
    } catch {
      setLoi(tMon.loiGhi)
    } finally {
      setDangLuu(false)
    }
  }

  async function chiLuuMon() {
    if (!ds) return
    setDangLuu(true)
    setLoi('')
    try {
      for (const d of ds) if (!d.mon) await luuMon(d)
      setThongBao(t.daLuuDanhSach)
    } catch {
      setLoi(tMon.loiGhi)
    } finally {
      setDangLuu(false)
    }
  }

  const coMonMoi = !!ds && ds.some((d) => !d.mon)

  return (
    <section className={`flex flex-col gap-3 ${props.nhung ? '' : 'rounded-2xl bg-white p-4 shadow-sm lg:p-5'}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className={props.nhung ? 'text-sm font-semibold text-muted' : 'font-bold'}>{props.nhung ? t.goTen : t.tieuDe}</h2>
        <button
          type="button"
          onClick={() => setMeo((m) => !m)}
          aria-expanded={meo}
          aria-label={t.meo}
          title={t.meo}
          className="flex size-8 items-center justify-center rounded-full hover:bg-cream"
        >
          💡
        </button>
      </div>
      {meo && (
        <ul className="list-disc rounded-xl bg-cream px-6 py-3 text-sm">
          {t.meoNoiDung.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      <form onSubmit={tinh} className="flex gap-2">
        <input
          type="text"
          aria-label={t.tieuDe}
          autoComplete="off"
          value={cau}
          placeholder={t.goiY}
          onChange={(e) => setCau(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-line bg-cream px-3 py-2.5 outline-none focus:border-brand"
        />
        <button
          type="submit"
          disabled={dangTinh || !cau.trim()}
          className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-white hover:bg-brand-strong disabled:opacity-60"
        >
          {dangTinh ? t.dangTinh : t.tinh}
        </button>
      </form>

      {loi && (
        <p role="alert" className="text-sm text-red-700">
          {loi}
        </p>
      )}

      {ds && (
        <>
          {ai.laGia && ds.some((d) => !d.mon) && <p className="rounded-xl bg-[#FFF1CC] px-3 py-2 text-xs">{t.aiGia}</p>}
          <ul className="divide-y divide-line border-y border-line">
            {ds.map((d) => {
              const n = docSoLuong(d.soLuong)
              return (
                <li key={d.key} className="flex items-center gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {d.ten}
                      {laUocTinh(d) && <span className="ml-2 text-xs font-medium text-brand">{tMon.monUocTinh}</span>}
                    </p>
                    <p className="text-xs text-muted">
                      {d.khauPhan} · {d.dd.kcal} kcal
                    </p>
                  </div>
                  <span className="text-xs text-muted">×</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={d.soLuong}
                    onChange={(e) => sua(d.key, e.target.value)}
                    aria-label={t.soLuong(d.ten)}
                    aria-invalid={n === null}
                    className={`w-14 rounded-lg border bg-cream px-2 py-1 text-center text-sm outline-none focus:border-brand ${
                      n === null ? 'border-red-500' : 'border-line'
                    }`}
                  />
                  <span className="w-16 text-right text-sm font-semibold whitespace-nowrap">
                    {n === null ? '–' : Math.round(d.dd.kcal * n)} kcal
                  </span>
                  <button
                    type="button"
                    onClick={() => bo(d.key)}
                    aria-label={t.bo(d.ten)}
                    className="flex size-8 items-center justify-center rounded-full text-lg text-muted hover:bg-red-50 hover:text-red-700"
                  >
                    ×
                  </button>
                </li>
              )
            })}
          </ul>
          {!hopLe && <p className="text-xs text-red-700">{t.soSai}</p>}
          <p className="flex items-baseline justify-between text-sm">
            <span className="font-semibold">{t.tong}</span>
            <span>
              <span className="text-lg font-bold">{Math.round(tong.kcal)}</span> kcal · P {Math.round(tong.proteinG)} g · C{' '}
              {Math.round(tong.carbG)} g · F {Math.round(tong.fatG)} g
            </span>
          </p>

          <div className="flex flex-wrap gap-2" role="group" aria-label={vi.pages.goiYMon.chonBua}>
            {thuTuBua.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBua(b)}
                aria-pressed={bua === b}
                className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
                  bua === b ? 'border-brand bg-brand text-white' : 'border-line hover:bg-cream'
                }`}
              >
                {tenBua[b].ten}
              </button>
            ))}
          </div>

          {thongBao && <p className="text-sm text-brand">{thongBao}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {coMonMoi ? (
              <button type="button" onClick={chiLuuMon} disabled={dangLuu} className="text-sm font-medium text-brand">
                {t.luuDanhSach}
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={ghi}
              disabled={dangLuu || !hopLe}
              className="rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
            >
              {t.ghiVao(tenBua[bua].ten)}
            </button>
          </div>
          <EstimateNote />
        </>
      )}
    </section>
  )
}
