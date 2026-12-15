import { useState, type ReactNode } from 'react'
import { vi } from '../i18n/vi'
import { baoNhacThu, xinQuyenThongBao, type KetQuaGui } from '../lib/nhacHan'
import { docNhac, luuNhac, type CaiDatNhac } from '../lib/thietBi'

const t = vi.nhacHan
const GIO = [7, 17, 20]

const chip = (on: boolean) =>
  `min-h-10 rounded-full border px-3 text-[13px] font-semibold ${on ? 'border-brand bg-brand text-white' : 'border-line bg-white'}`

/** Hồ sơ: bật/tắt nhắc, giờ nhắc, báo trước 1 hoặc 2 ngày, gửi thử. Lưu ngay trên máy này. */
export function CaiDatNhacHan() {
  const [c, setC] = useState<CaiDatNhac>(docNhac)
  const [quyen, setQuyen] = useState<KetQuaGui | null>(null)

  const doi = (moi: Partial<CaiDatNhac>) => {
    const kq = { ...c, ...moi, daNhac: null }
    setC(kq)
    luuNhac(kq)
  }
  const xin = async () => setQuyen(await xinQuyenThongBao())

  const hang = (nhan: string, nut: ReactNode) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-[78px] text-xs text-muted">{nhan}</span>
      {nut}
    </div>
  )

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">{t.tieuDe}</legend>
      <div className="flex flex-col gap-2.5 rounded-[18px] bg-cream px-3.5 py-3">
        {hang(
          t.thongBao,
          ([true, false] as const).map((b) => (
            <button
              key={String(b)}
              type="button"
              aria-pressed={c.bat === b}
              onClick={() => {
                doi({ bat: b })
                if (b) void xin()
              }}
              className={chip(c.bat === b)}
            >
              {b ? t.bat : t.tat}
            </button>
          )),
        )}
        {hang(
          t.gioNhac,
          GIO.map((g) => (
            <button key={g} type="button" aria-pressed={c.gio === g} onClick={() => doi({ gio: g })} className={chip(c.gio === g)}>
              {g}:00
            </button>
          )),
        )}
        {hang(
          t.baoTruoc,
          [1, 2].map((n) => (
            <button key={n} type="button" aria-pressed={c.truoc === n} onClick={() => doi({ truoc: n })} className={chip(c.truoc === n)}>
              {t.truocN(n)}
            </button>
          )),
        )}
        <button
          type="button"
          onClick={() => {
            void xin()
            baoNhacThu()
          }}
          className="min-h-10 self-start rounded-full border border-[#BBD7E9] bg-[#EEF5FA] px-3.5 text-[13px] font-bold text-[#235673]"
        >
          {t.guiThu}
        </button>
        <p className="text-[11px] text-muted" role="status">
          {quyen === 'bi_chan' ? t.biChan : quyen === 'khong_ho_tro' ? t.khongHoTro : t.chiKhiMo}
        </p>
      </div>
    </fieldset>
  )
}
