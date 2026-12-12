import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { EstimateNote } from '../components/EstimateNote'
import { ai, kho } from '../data'
import { boDau } from '../data/ngay'
import { vi } from '../i18n/vi'
import { tinhWhatIf } from '../lib/nutrition'
import { diemBieuDoWhatIf, docKcal, docSoLan, type DiemWhatIf } from '../lib/whatIfBieuDo'
import type { MonAn } from '../types'

const t = vi.pages.whatIf
const so = (n: number) => Math.round(n).toLocaleString('vi-VN')
const coDau = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + so(Math.abs(n))

type Mon = { ten: string; kcal: string }

/** Ví dụ có sẵn: bấm là điền, không gọi AI. Số lấy theo bảng món nếu có món cùng tên. */
const viDu: { cu: Mon; moi: Mon | null; soLan: string }[] = [
  { cu: { ten: 'Trà sữa handmade', kcal: '330' }, moi: { ten: 'Trà vải', kcal: '170' }, soLan: '5' },
  { cu: { ten: 'Cơm sườn rim mặn ngọt', kcal: '600' }, moi: { ten: 'Cơm gạo lứt ức gà áp chảo bông cải', kcal: '492' }, soLan: '5' },
  { cu: { ten: 'Khoai tây chiên vàng giòn', kcal: '450' }, moi: null, soLan: '3' },
]

export function WhatIf() {
  const [dsMon, setDsMon] = useState<MonAn[]>([])
  const [cu, setCu] = useState<Mon>({ ten: '', kcal: '' })
  const [moi, setMoi] = useState<Mon>({ ten: '', kcal: '' })
  const [boHan, setBoHan] = useState(false)
  const [soLan, setSoLan] = useState('5')
  const [cau, setCau] = useState('')
  const [dangHoi, setDangHoi] = useState(false)
  const [baoAI, setBaoAI] = useState('')
  const [meo, setMeo] = useState(false)

  useEffect(() => {
    kho
      .danhSachMon()
      .then((ds) => setDsMon(ds.filter((m) => m.loai === 'mon_an')))
      .catch(() => setDsMon([]))
  }, [])

  const theoTen = useMemo(() => new Map(dsMon.map((m) => [boDau(m.ten), m])), [dsMon])
  /** Gõ tên trùng món trong danh sách thì tự điền kcal của bảng. */
  const doiTen = (m: Mon, ten: string): Mon => {
    const khop = theoTen.get(boDau(ten.trim()))
    return { ten, kcal: khop ? String(khop.kcal) : m.kcal }
  }

  const kcalCu = docKcal(cu.kcal)
  const kcalMoi = boHan ? 0 : docKcal(moi.kcal)
  const lan = docSoLan(soLan)
  const du = kcalCu !== null && kcalMoi !== null && lan !== null && cu.ten.trim() !== ''
  const kq = du ? tinhWhatIf(kcalCu, kcalMoi, lan) : null
  const diem = du ? diemBieuDoWhatIf(kcalCu, kcalMoi, lan) : []

  function dien(v: (typeof viDu)[number]) {
    setCu(v.cu)
    setMoi(v.moi ?? { ten: '', kcal: '' })
    setBoHan(!v.moi)
    setSoLan(v.soLan)
    setBaoAI('')
  }

  async function hoiAI(e: FormEvent) {
    e.preventDefault()
    if (!cau.trim()) return
    setDangHoi(true)
    setBaoAI('')
    try {
      const r = await ai.uocTinhWhatIf(cau.trim())
      if (!r.ok) return setBaoAI(r.thongBao)
      const d = r.duLieu
      // Món có trong bảng thì dùng số của bảng; không có thì dùng số AI ước tính.
      const lay = (ten: string, kcalAI: number): Mon => {
        const khop = theoTen.get(boDau(ten))
        return { ten: khop?.ten ?? ten, kcal: String(khop?.kcal ?? Math.round(kcalAI)) }
      }
      setCu(lay(d.monCu, d.uocTinhMonCu.dinhDuong.kcal))
      setMoi(d.monMoi && d.uocTinhMonMoi ? lay(d.monMoi, d.uocTinhMonMoi.dinhDuong.kcal) : { ten: '', kcal: '' })
      setBoHan(!d.monMoi)
      if (d.soLanMoiTuan !== null) setSoLan(String(d.soLanMoiTuan))
      setBaoAI(t.aiDaDien + (ai.laGia ? ` ${t.aiGia}` : ''))
    } finally {
      setDangHoi(false)
    }
  }

  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold lg:text-3xl">{t.title}</h1>
          <p className="mt-1 text-sm text-muted">{t.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setMeo((m) => !m)}
          aria-expanded={meo}
          aria-label={t.meo}
          title={t.meo}
          className="flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-white"
        >
          💡
        </button>
      </div>
      {meo && (
        <ul className="list-disc rounded-xl bg-white px-6 py-3 text-sm lg:max-w-3xl">
          {t.meoNoiDung.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      <section className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-sm lg:max-w-3xl lg:p-6">
        <form onSubmit={hoiAI} className="flex gap-2">
          <input
            type="text"
            aria-label={t.goCau}
            autoComplete="off"
            value={cau}
            placeholder={t.goCauViDu}
            onChange={(e) => setCau(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-line bg-cream px-3 py-2.5 text-sm outline-none focus:border-brand"
          />
          <button
            type="submit"
            disabled={dangHoi || !cau.trim()}
            className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-white hover:bg-brand-strong disabled:opacity-60"
          >
            {dangHoi ? t.dangTinh : t.tinhAI}
          </button>
        </form>
        {baoAI && (
          <p role="status" className="rounded-xl bg-[#EEF5FA] px-3 py-2 text-sm text-[#235673]">
            ✦ {baoAI}
          </p>
        )}

        <div className="flex flex-wrap gap-2" aria-label={t.viDu}>
          {viDu.map((v) => (
            <button
              key={v.cu.ten}
              type="button"
              onClick={() => dien(v)}
              className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:border-brand"
            >
              {v.cu.ten} → {v.moi?.ten ?? t.boHan}
            </button>
          ))}
        </div>

        <datalist id="ds-mon-what-if">
          {dsMon.map((m) => (
            <option key={m.id} value={m.ten} />
          ))}
        </datalist>

        <O
          nhan={t.monCu}
          mon={cu}
          onDoi={(ten) => setCu(doiTen(cu, ten))}
          onKcal={(kcal) => setCu({ ...cu, kcal })}
        />
        <div className="flex flex-col gap-2">
          <O
            nhan={t.monMoi}
            mon={boHan ? { ten: '', kcal: '0' } : moi}
            tat={boHan}
            onDoi={(ten) => setMoi(doiTen(moi, ten))}
            onKcal={(kcal) => setMoi({ ...moi, kcal })}
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={boHan} onChange={(e) => setBoHan(e.target.checked)} className="accent-brand" />
            {t.boHanMonCu}
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="text"
            inputMode="numeric"
            value={soLan}
            onChange={(e) => setSoLan(e.target.value)}
            aria-invalid={lan === null}
            className={`w-14 rounded-lg border bg-cream px-2 py-1.5 text-center outline-none focus:border-brand ${
              lan === null ? 'border-red-500' : 'border-line'
            }`}
          />
          {t.lanMoiTuan}
        </label>
      </section>

      {kq && (
        <section className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-sm lg:max-w-3xl lg:p-6">
          <h2 className="text-lg font-bold">{t.ketQua}</h2>
          <div className="grid grid-cols-3 gap-3 text-center">
            <So nhan={t.moiLan} gt={`${coDau(kq.moiLan)} kcal`} />
            <So nhan={t.moiTuan} gt={`${coDau(kq.moiTuan)} kcal`} />
            <So nhan={t.sau30Ngay} gt={`${coDau(kq.moiThang)} kcal`} dam />
          </div>
          <p className="text-sm">
            {kq.moiThang === 0
              ? t.khongDoi
              : t.tuongDuong(
                  (kq.kgMoiThang > 0 ? '+' : '−') +
                    Math.abs(kq.kgMoiThang).toLocaleString('vi-VN', { maximumFractionDigits: 1 }),
                )}
          </p>
          <BieuDo diem={diem} tenCu={cu.ten.trim()} tenMoi={boHan ? t.boHan : moi.ten.trim() || t.monMoi} />
          <p className="text-xs text-muted">{t.moPhong}</p>
        </section>
      )}

      <EstimateNote />
    </>
  )
}

function O(props: { nhan: string; mon: Mon; tat?: boolean; onDoi: (ten: string) => void; onKcal: (kcal: string) => void }) {
  const loiKcal = !props.tat && props.mon.kcal !== '' && docKcal(props.mon.kcal) === null
  return (
    <fieldset disabled={props.tat} className="flex flex-col gap-1 disabled:opacity-50">
      <legend className="mb-1 text-sm font-semibold">{props.nhan}</legend>
      <div className="flex gap-2">
        <input
          type="text"
          list="ds-mon-what-if"
          autoComplete="off"
          aria-label={props.nhan}
          value={props.mon.ten}
          placeholder={t.chonMon}
          onChange={(e) => props.onDoi(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-line bg-cream px-3 py-2 text-sm outline-none focus:border-brand"
        />
        <input
          type="text"
          inputMode="numeric"
          aria-label={t.kcalCua(props.nhan)}
          value={props.mon.kcal}
          placeholder="kcal"
          onChange={(e) => props.onKcal(e.target.value)}
          aria-invalid={loiKcal}
          className={`w-20 rounded-xl border bg-cream px-2 py-2 text-center text-sm outline-none focus:border-brand ${
            loiKcal ? 'border-red-500' : 'border-line'
          }`}
        />
      </div>
    </fieldset>
  )
}

function So({ nhan, gt, dam }: { nhan: string; gt: string; dam?: boolean }) {
  return (
    <div className={`rounded-xl p-3 ${dam ? 'bg-brand-soft' : 'bg-cream'}`}>
      <p className="text-xs text-muted">{nhan}</p>
      <p className={`mt-1 font-bold ${dam ? 'text-lg' : ''}`}>{gt}</p>
    </div>
  )
}

/** Biểu đồ đường 30 ngày: kcal cộng dồn từ món cũ (giữ thói quen) và món mới. */
function BieuDo({ diem, tenCu, tenMoi }: { diem: DiemWhatIf[]; tenCu: string; tenMoi: string }) {
  const [w, h, trai, duoi, tren] = [600, 220, 52, 24, 12]
  const max = Math.max(1, ...diem.flatMap((d) => [d.truoc, d.sau]))
  const soNgay = diem.at(-1)?.ngay ?? 30
  const x = (n: number) => trai + ((w - trai - 8) * n) / soNgay
  const y = (k: number) => tren + (h - tren - duoi) * (1 - k / max)
  const duong = (k: 'truoc' | 'sau') => diem.map((d, i) => `${i ? 'L' : 'M'}${x(d.ngay)},${y(d[k])}`).join(' ')
  const vach = [0, max / 2, max]
  const cuoi = diem.at(-1)
  return (
    <figure className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={t.bieuDoMoTa(tenCu, so(cuoi?.truoc ?? 0), tenMoi, so(cuoi?.sau ?? 0))} className="w-full">
        {vach.map((v) => (
          <g key={v}>
            <line x1={trai} x2={w - 8} y1={y(v)} y2={y(v)} stroke="#E5E7EB" />
            <text x={trai - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#6B7280">
              {so(v)}
            </text>
          </g>
        ))}
        {[0, 10, 20, 30].filter((n) => n <= soNgay).map((n) => (
          <text
            key={n}
            x={x(n)}
            y={h - 6}
            textAnchor={n === 0 ? 'start' : n === soNgay ? 'end' : 'middle'}
            fontSize="11"
            fill="#6B7280"
          >
            {t.ngayThu(n)}
          </text>
        ))}
        <path d={duong('truoc')} fill="none" stroke="#C2410C" strokeWidth="2.5" />
        <path d={duong('sau')} fill="none" stroke="#2F7D32" strokeWidth="2.5" />
      </svg>
      <figcaption className="flex flex-wrap gap-4 text-xs">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-[#C2410C]" aria-hidden="true" />
          {t.giuThoiQuen(tenCu)}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-[#2F7D32]" aria-hidden="true" />
          {t.doiSang(tenMoi)}
        </span>
      </figcaption>
    </figure>
  )
}
