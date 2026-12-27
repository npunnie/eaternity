import { vi } from '../i18n/vi'
import type { KetQuaMucTieu } from '../lib/nutrition'

const f = vi.pages.hoSo.form
const so = (n: number) => Math.round(n).toLocaleString('vi-VN')

/** Ô sửa mục tiêu kcal. Không truyền thì thẻ chỉ hiện số. */
export type SuaKcal = { value: string; onChange: (v: string) => void; loi?: string }

// Thẻ mục tiêu mỗi ngày (kcal, protein, carb, fat, nước). Dùng ở Hồ sơ.
export function TheMucTieu({ kq, sua }: { kq: KetQuaMucTieu | null; sua?: SuaKcal }) {
  const bao = !!kq?.duoiBMR || !!sua?.loi
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm lg:p-5">
      <h2 className="text-sm font-semibold">{f.mucTieuNgay} (ước tính)</h2>
      {!kq ? (
        <p className="mt-1 text-sm text-muted">{f.choCongThuc}</p>
      ) : (
        <>
          {sua ? (
            <div className="mt-2">
              <div className="flex items-center gap-2">
                <input
                  id="kcalTuChon"
                  inputMode="numeric"
                  aria-label={f.oKcal}
                  aria-invalid={bao}
                  aria-describedby="kcalTuChon-ghichu"
                  value={sua.value === '' ? String(kq.kcalGoiY) : sua.value}
                  onChange={(e) => {
                    const v = e.target.value.trim()
                    sua.onChange(v === String(kq.kcalGoiY) ? '' : v)
                  }}
                  className={`w-32 rounded-xl border-2 px-3 py-1.5 text-3xl font-bold outline-none ${
                    bao ? 'border-red-600 bg-red-50 text-red-700' : 'border-line focus:border-brand'
                  }`}
                />
                <span className={`text-sm ${bao ? 'text-red-700' : 'text-muted'}`}>kcal</span>
              </div>
              <div id="kcalTuChon-ghichu" className="mt-1 text-xs">
                {sua.loi && <p className="text-red-700">{sua.loi}</p>}
                {sua.value !== '' && (
                  <p className="text-muted">
                    {f.goiY(so(kq.kcalGoiY))} ·{' '}
                    <button type="button" onClick={() => sua.onChange('')} className="font-semibold text-brand underline">
                      {f.veGoiY}
                    </button>
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-2">
              <span className="text-3xl font-bold">{so(kq.mucTieu.kcal)}</span> <span className="text-sm text-muted">kcal</span>
            </p>
          )}
          <dl className="mt-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-4 lg:grid-cols-2">
            <O nhan="Protein" giaTri={`${kq.mucTieu.proteinG} g`} mau="bg-brand-soft" />
            <O nhan="Carb" giaTri={`${kq.mucTieu.carbG} g`} mau="bg-[#FDEBD6]" />
            <O nhan="Fat" giaTri={`${kq.mucTieu.fatG} g`} mau="bg-[#F6DCDA]" />
            <O nhan={f.nuoc} giaTri={`${so(kq.mucTieu.nuocMl)} ml`} mau="bg-[#E4E6F3]" />
          </dl>
          {kq.duoiBMR ? (
            <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">
              {f.duoiBMR(so(kq.bmr))}
            </p>
          ) : (
            kq.daGiuMucBMR && kq.mucTieu.kcal === kq.kcalGoiY && <p className="mt-3 rounded-xl bg-[#FFF1CC] p-3 text-sm">{f.canhBaoBMR}</p>
          )}
          <p className="mt-3 text-xs text-muted">
            BMR {so(kq.bmr)} · TDEE {so(kq.tdee)} kcal. {f.congThucTam}
          </p>
        </>
      )}
    </section>
  )
}

function O(props: { nhan: string; giaTri: string; mau: string }) {
  return (
    <div className={`rounded-xl px-2 py-2 ${props.mau}`}>
      <dt className="text-xs text-muted">{props.nhan}</dt>
      <dd className="font-bold">{props.giaTri}</dd>
    </div>
  )
}
