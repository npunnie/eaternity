import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ChonAnh } from '../components/ChonAnh'
import { ai, homNay, kho, type CheDoQuetKho } from '../data'
import { vi } from '../i18n/vi'
import { docSoLuong } from '../lib/ghiBangChu'
import { hanDungMacDinh } from '../lib/kho'
import type { MonAn } from '../types'

const t = vi.pages.nhapKhoAnh

/** monId '' = chưa chọn nguyên liệu (dòng tự thêm hoặc đồ AI thấy mà không khớp danh sách). */
type Dong = { id: number; monId: string; tenGoc: string; soLuong: string; hanDung: string; giu: boolean; canhBao: boolean }
let soDong = 0

export function NhapKhoAnh() {
  const ngay = homNay()
  const [cheDo, setCheDo] = useState<CheDoQuetKho>('hoa_don')
  const [anh, setAnh] = useState<Blob | null>(null)
  const [dangDoc, setDangDoc] = useState(false)
  const [dangLuu, setDangLuu] = useState(false)
  const [ds, setDs] = useState<Dong[] | null>(null)
  const [khongKhop, setKhongKhop] = useState<string[]>([])
  const [loi, setLoi] = useState('')
  const [daNhap, setDaNhap] = useState(0)
  const [mon, setMon] = useState<MonAn[]>([])

  useEffect(() => {
    kho
      .danhSachMon()
      .then(setMon)
      .catch(() => setLoi(vi.pages.goiYMon.loiTai))
  }, [])
  const monTheoId = useMemo(() => new Map(mon.map((m) => [m.id, m])), [mon])
  // Nguyên liệu chọn được khi sửa tay: không gồm đồ luôn có (gạo, gia vị).
  const nguyenLieu = useMemo(
    () => mon.filter((m) => m.loai === 'nguyen_lieu' && m.nhom !== 'co_san').sort((a, b) => a.ten.localeCompare(b.ten, 'vi')),
    [mon],
  )

  async function doc() {
    if (!anh) return
    setDangDoc(true)
    setLoi('')
    setDaNhap(0)
    const kq = await ai.quetKho(anh, cheDo)
    setDangDoc(false)
    if (!kq.ok) return setLoi(kq.thongBao)
    setDs(
      kq.duLieu.dong.map((d) => ({
        id: ++soDong,
        monId: d.monId,
        tenGoc: d.tenGoc,
        soLuong: String(d.soLuong).replace('.', ','),
        hanDung: hanDungMacDinh(ngay, monTheoId.get(d.monId)?.soNgayBaoQuan),
        // Dòng AI không chắc để người dùng tự tích.
        giu: !d.canhBao,
        canhBao: d.canhBao,
      })),
    )
    setKhongKhop(kq.duLieu.khongKhop)
  }

  const doi = (i: number, x: Partial<Dong>) => setDs((d) => d && d.map((y, j) => (j === i ? { ...y, ...x } : y)))
  // Đổi nguyên liệu: hạn dùng tính lại theo nguyên liệu mới; AI không chắc nữa vì người dùng đã chọn.
  const doiMon = (i: number, monId: string) =>
    doi(i, { monId, hanDung: hanDungMacDinh(ngay, monTheoId.get(monId)?.soNgayBaoQuan), canhBao: false, giu: monId !== '' })
  const themDong = (tenGoc: string) => {
    setDs((d) => [
      ...(d ?? []),
      { id: ++soDong, monId: '', tenGoc, soLuong: '1', hanDung: ngay, giu: false, canhBao: false },
    ])
    setKhongKhop((k) => k.filter((x) => x !== tenGoc))
  }
  const chon = (ds ?? []).filter((d) => d.giu)
  const hopLe = chon.length > 0 && chon.every((d) => d.monId && docSoLuong(d.soLuong) !== null && d.hanDung >= ngay)

  async function nhap() {
    if (!hopLe) return
    setDangLuu(true)
    setLoi('')
    let daNhapLan = 0
    try {
      for (const d of chon) {
        await kho.themLo({ monId: d.monId, soLuong: docSoLuong(d.soLuong)!, ngayNhap: ngay, hanDung: d.hanDung, nguonNhap: cheDo })
        // Bỏ dòng đã nhập: lỗi giữa chừng rồi bấm lại thì không nhập trùng.
        setDs((x) => x && x.filter((y) => y !== d))
        daNhapLan++
      }
      setDaNhap(daNhapLan)
      setDs(null)
      setKhongKhop([])
      setAnh(null)
    } catch {
      setLoi(vi.pages.goiYMon.loiGhi)
      setDaNhap(daNhapLan)
    } finally {
      setDangLuu(false)
    }
  }

  return (
    <>
      <div>
        <Link to="/kho" className="text-sm font-medium text-brand">
          ← {vi.nav.kho}
        </Link>
        <h1 className="mt-1 text-2xl font-bold lg:text-3xl">{t.title}</h1>
        <p className="mt-1 text-sm text-muted">{t.subtitle}</p>
      </div>

      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm lg:max-w-3xl lg:p-6">
        <div role="radiogroup" aria-label={t.cheDo} className="grid gap-2 sm:grid-cols-3">
          {(Object.keys(t.cheDoLuaChon) as CheDoQuetKho[]).map((k) => (
            <label
              key={k}
              className={`flex cursor-pointer flex-col rounded-xl border p-3 has-focus-visible:outline-2 has-focus-visible:outline-brand ${
                cheDo === k ? 'border-brand ring-2 ring-brand/30' : 'border-line'
              }`}
            >
              <input
                type="radio"
                name="cheDo"
                className="sr-only"
                checked={cheDo === k}
                onChange={() => {
                  setCheDo(k)
                  setDs(null)
                }}
              />
              <span className="text-sm font-bold">{t.cheDoLuaChon[k].ten}</span>
              <span className="text-xs text-muted">{t.cheDoLuaChon[k].moTa}</span>
            </label>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ChonAnh
            anh={anh}
            onAnh={(a) => {
              setAnh(a)
              setDs(null)
              setLoi('')
              setDaNhap(0)
            }}
            onLoi={setLoi}
          />
          {anh && (
            <button
              type="button"
              onClick={doc}
              disabled={dangDoc}
              className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
            >
              {dangDoc ? t.dangDoc : t.doc}
            </button>
          )}
        </div>
        {ai.laGia && <p className="rounded-xl bg-[#FFF1CC] px-3 py-2 text-xs">{vi.pages.chupAnh.aiGia}</p>}
        {loi && (
          <p role="alert" className="text-sm text-red-700">
            {loi}
          </p>
        )}
        {daNhap > 0 && (
          <p role="status" className="text-sm text-brand">
            {t.daNhap(daNhap)}{' '}
            <Link to="/kho" className="font-semibold underline">
              {t.xemKho}
            </Link>
          </p>
        )}
      </section>

      {ds && (
        <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm lg:max-w-3xl lg:p-6">
          <h2 className="font-bold">{t.xacNhan}</h2>
          {ds.length === 0 && <p className="text-sm text-muted">{t.khongCoDong}</p>}
          {cheDo === 'kiem_ke' && <p className="text-xs text-muted">{t.kiemKeThuNghiem}</p>}
          <ul className="divide-y divide-line border-y border-line">
            {ds.map((d, i) => {
              const m = monTheoId.get(d.monId)
              const soSai = d.giu && docSoLuong(d.soLuong) === null
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={d.giu}
                      disabled={!d.monId}
                      onChange={(e) => doi(i, { giu: e.target.checked })}
                      aria-label={t.chonDong(m?.ten ?? d.tenGoc)}
                      className="size-4 accent-brand"
                    />
                  </label>
                  <span className="flex min-w-0 flex-1 basis-48 flex-col">
                    <select
                      value={d.monId}
                      onChange={(e) => doiMon(i, e.target.value)}
                      aria-label={t.nguyenLieuCua(d.tenGoc)}
                      className={`w-full max-w-64 rounded-lg border bg-cream px-2 py-1 text-sm font-semibold outline-none focus:border-brand ${
                        d.monId ? 'border-line' : 'border-[#C9703E]'
                      }`}
                    >
                      {!d.monId && <option value="">{t.chonNguyenLieu}</option>}
                      {nguyenLieu.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.ten}
                        </option>
                      ))}
                    </select>
                    <span className="mt-0.5 block truncate text-xs text-muted">
                      {d.tenGoc}
                      {d.canhBao && <span className="ml-2 font-medium text-[#9A3B25]">⚠ {t.khongChac}</span>}
                    </span>
                  </span>
                  <span className="flex items-center gap-1 text-sm">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={d.soLuong}
                      onChange={(e) => doi(i, { soLuong: e.target.value })}
                      aria-label={t.soLuongCua(m?.ten ?? '')}
                      aria-invalid={soSai}
                      className={`w-14 rounded-lg border bg-cream px-2 py-1 text-center outline-none focus:border-brand ${
                        soSai ? 'border-red-500' : 'border-line'
                      }`}
                    />
                    × {m?.khauPhan.replace(/^1\s+/, '') ?? '…'}
                  </span>
                  <input
                    type="date"
                    value={d.hanDung}
                    min={ngay}
                    onChange={(e) => doi(i, { hanDung: e.target.value })}
                    aria-label={t.hanDungCua(m?.ten ?? '')}
                    className="rounded-lg border border-line bg-cream px-2 py-1 text-sm"
                  />
                </li>
              )
            })}
          </ul>
          <button
            type="button"
            onClick={() => themDong(t.tuThem)}
            className="self-start rounded-lg border border-line px-3 py-1.5 text-sm font-semibold hover:border-brand"
          >
            {t.themMon}
          </button>
          {khongKhop.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span>{t.khongKhop}</span>
              {khongKhop.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => themDong(k)}
                  title={t.themTuAI}
                  className="rounded-full border border-line bg-white px-2.5 py-1 text-xs hover:border-brand"
                >
                  + {k}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={nhap}
            disabled={!hopLe || dangLuu}
            className="self-end rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
          >
            {t.nhap(chon.length)}
          </button>
        </section>
      )}
    </>
  )
}
