import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { buaGiaoDien } from '../components/BuaGiaoDien'
import { EstimateNote } from '../components/EstimateNote'
import { ai, homNay, kho } from '../data'
import { vi } from '../i18n/vi'
import { baoDaGhiDong } from '../lib/suKien'
import { DUNG_LUONG_TOI_DA, thuNhoAnh } from '../lib/anh'
import { buaTheoGio } from '../lib/goiYMon'
import { khauPhanNhanh, moTaKhauPhan, thuTuBua } from '../lib/nhatKy'
import type { Bua, MonAIDoan, MonAn } from '../types'

const t = vi.pages.chupAnh
const tenBua = vi.pages.goiYMon.buaLuaChon

/** Món AI đoán, kèm thông tin món trong bảng (nếu khớp) để hiện kcal và khẩu phần. */
type Doan = MonAIDoan & { mon: MonAn | null }

type TrangThai =
  | { buoc: 'chon' }
  | { buoc: 'dangNhan' }
  | { buoc: 'ketQua'; ds: Doan[] }
  | { buoc: 'loi'; thongBao: string }

export function ChupAnh() {
  const dieuHuong = useNavigate()
  const [bua, setBua] = useState<Bua>(() => buaTheoGio(new Date().getHours()))
  const [anh, setAnh] = useState<{ blob: Blob; url: string } | null>(null)
  const [tt, setTt] = useState<TrangThai>({ buoc: 'chon' })
  const [chon, setChon] = useState(0)
  const [soKhauPhan, setSoKhauPhan] = useState(1)
  const [dangLuu, setDangLuu] = useState(false)
  const [loiLuu, setLoiLuu] = useState('')

  // Giải phóng ảnh xem trước khi đổi ảnh hoặc rời trang.
  useEffect(
    () => () => {
      if (anh) URL.revokeObjectURL(anh.url)
    },
    [anh],
  )

  async function chonFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // chọn lại cùng ảnh vẫn chạy
    if (!file) return
    if (file.size > DUNG_LUONG_TOI_DA) return setTt({ buoc: 'loi', thongBao: t.anhQuaLon })
    try {
      const blob = await thuNhoAnh(file)
      setAnh({ blob, url: URL.createObjectURL(blob) })
      setTt({ buoc: 'chon' })
    } catch {
      setTt({ buoc: 'loi', thongBao: t.loiAnh })
    }
  }

  async function nhanDien() {
    if (!anh) return
    setTt({ buoc: 'dangNhan' })
    const kq = await ai.nhanDienMon(anh.blob)
    if (!kq.ok) return setTt({ buoc: 'loi', thongBao: kq.thongBao })
    const tatCa = await kho.danhSachMon()
    const ds = kq.duLieu.map((d) => ({ ...d, mon: tatCa.find((m) => m.id === d.monId) ?? null }))
    setChon(0)
    setSoKhauPhan(1)
    setTt({ buoc: 'ketQua', ds })
  }

  async function luu(d: Doan) {
    setDangLuu(true)
    setLoiLuu('')
    try {
      // Món lạ: lưu số AI ước tính thành món riêng của người dùng (gắn nhãn ước tính) rồi mới ghi nhật ký.
      const mon =
        d.mon ??
        (await kho.luuMonUocTinh({
          ten: d.ten,
          loai: 'mon_an',
          khauPhan: '1 phần',
          khauPhanG: null,
          khuVuc: 'an_ngoai',
          nguyenLieu: [],
          nhan: [],
          nguon: 'AI ước tính từ ảnh',
          ...d.uocTinh!,
        }))
      const dong = await kho.themNhatKy({ ngay: homNay(), bua, monId: mon.id, soKhauPhan, cachNhap: 'anh' })
      baoDaGhiDong(vi.khung.daGhi(mon.ten), [dong.id], (id) => kho.xoaNhatKy(id))
      dieuHuong('/nhat-ky')
    } catch {
      setLoiLuu(t.loiGhi)
      setDangLuu(false)
    }
  }

  const dangChon = tt.buoc === 'ketQua' ? tt.ds[chon] : null
  const kcalChon = dangChon ? (dangChon.mon?.kcal ?? dangChon.uocTinh?.kcal ?? 0) * soKhauPhan : 0

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold lg:text-3xl">{t.title}</h1>
        <p className="mt-1 text-sm text-muted">{t.subtitle}</p>
      </div>

      {ai.laGia && <p className="rounded-xl bg-[#FFF1CC] px-4 py-3 text-sm">{t.aiGia}</p>}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-6">
        <section className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-sm lg:p-6">
          <fieldset>
            <legend className="text-sm font-semibold">{t.bua}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {thuTuBua.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBua(b)}
                  aria-pressed={bua === b}
                  className={`flex items-center gap-2 rounded-full border py-1.5 pr-4 pl-1.5 text-sm font-semibold ${
                    bua === b ? 'border-brand bg-brand text-white' : 'border-line hover:bg-cream'
                  }`}
                >
                  <span className={`flex size-7 items-center justify-center rounded-full ${buaGiaoDien[b].mau}`}>
                    <span className="scale-75">{buaGiaoDien[b].icon}</span>
                  </span>
                  {tenBua[b].ten}
                </button>
              ))}
            </div>
          </fieldset>

          {anh ? (
            <img src={anh.url} alt={t.anhXemTruoc} className="max-h-80 w-full rounded-xl object-cover" />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center rounded-xl border-2 border-dashed border-line bg-cream">
              <svg viewBox="0 0 24 24" className="size-12 text-muted" aria-hidden="true">
                <path
                  d="M4 8h3l2-3h6l2 3h3v11H4Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            </div>
          )}

          {/* Một ô chọn file: máy tính mở hộp tải ảnh, điện thoại cho chọn máy ảnh hoặc thư viện. */}
          <div className="flex flex-wrap gap-3">
            <label className="cursor-pointer rounded-xl border border-brand px-4 py-2.5 text-sm font-semibold text-brand hover:bg-brand-soft has-focus-visible:outline-2 has-focus-visible:outline-brand">
              {anh ? t.doiAnh : t.chonAnh}
              <input type="file" accept="image/*" className="sr-only" onChange={chonFile} />
            </label>
            {anh && (
              <button
                type="button"
                onClick={nhanDien}
                disabled={tt.buoc === 'dangNhan'}
                className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
              >
                {t.nhanDien}
              </button>
            )}
          </div>
          <p className="text-xs text-muted">{t.riengTu}</p>
        </section>

        <section className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-sm lg:p-6" aria-live="polite">
          {tt.buoc === 'chon' && <p className="text-sm text-muted">{t.subtitle}</p>}
          {tt.buoc === 'dangNhan' && <p className="text-sm">{t.dangNhanDien}</p>}
          {tt.buoc === 'loi' && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
              {tt.thongBao}
            </p>
          )}
          {tt.buoc === 'ketQua' && dangChon && (
            <>
              <fieldset>
                <legend className="text-sm font-semibold">{t.ketQua}</legend>
                <div className="mt-2 flex flex-col gap-2">
                  {tt.ds.map((d, i) => (
                    <label
                      key={d.ten}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 has-focus-visible:outline-2 has-focus-visible:outline-brand ${
                        chon === i ? 'border-brand ring-2 ring-brand/30' : 'border-line hover:bg-cream'
                      }`}
                    >
                      <input
                        type="radio"
                        name="monDoan"
                        className="sr-only"
                        checked={chon === i}
                        onChange={() => setChon(i)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{d.ten}</span>
                        <span className="text-xs text-muted">
                          {d.mon ? d.mon.khauPhan : t.monLa} · {t.tuTin(Math.round(d.doTuTin * 100))}
                        </span>
                      </span>
                      <span className="text-sm whitespace-nowrap">{d.mon?.kcal ?? d.uocTinh?.kcal} kcal</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-sm font-semibold">{t.soKhauPhan}</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {khauPhanNhanh.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSoKhauPhan(k)}
                      aria-pressed={soKhauPhan === k}
                      className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                        soKhauPhan === k ? 'border-brand bg-brand text-white' : 'border-line hover:bg-cream'
                      }`}
                    >
                      {k.toLocaleString('vi-VN')}
                    </button>
                  ))}
                </div>
              </fieldset>

              <p className="rounded-xl bg-cream p-3 text-sm">
                <b>{dangChon.ten}</b> · {moTaKhauPhan(soKhauPhan, dangChon.mon?.khauPhan ?? '1 phần')} ·{' '}
                {Math.round(kcalChon)} kcal
              </p>
              {loiLuu && (
                <p role="alert" className="text-sm text-red-700">
                  {loiLuu}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link to="/nhat-ky" className="text-sm font-medium text-brand underline">
                  {t.khongDung}
                </Link>
                <button
                  type="button"
                  onClick={() => luu(dangChon)}
                  disabled={dangLuu}
                  className="rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
                >
                  {t.luu}
                </button>
              </div>
            </>
          )}
          <EstimateNote />
        </section>
      </div>
    </>
  )
}
