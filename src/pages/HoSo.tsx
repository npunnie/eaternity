import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CaiDatNhacHan } from '../components/CaiDatNhacHan'
import { EstimateNote } from '../components/EstimateNote'
import { Modal } from '../components/Modal'
import { TheMucTieu } from '../components/TheMucTieu'
import { TieuDeTrang } from '../components/TieuDeTrang'
import { kho, luuTrenTrinhDuyet } from '../data'
import {
  docHoSoDaLuu,
  hoSoTrong,
  kiemTraHoSo,
  luuHoSo,
  sangNhap,
  type CheDoAn,
  type GioiTinh,
  type HoSo,
  type HoSoNhap,
  type LoiHoSo,
  type MucTieu,
  type MucVanDong,
} from '../lib/hoSo'
import { vi } from '../i18n/vi'
import { tinhMucTieu } from '../lib/nutrition'

const t = vi.pages.hoSo
const f = t.form

export function HoSo() {
  const [nhap, setNhap] = useState<HoSoNhap>(() => {
    const daLuu = docHoSoDaLuu()
    return daLuu ? sangNhap(daLuu) : hoSoTrong
  })
  const [loi, setLoi] = useState<LoiHoSo>({})
  const [trangThai, setTrangThai] = useState<'' | 'daLuu' | 'conLoi' | 'loiLuu' | 'dangLuu'>('')
  const daSua = useRef(false)

  // Hồ sơ thật nằm trong kho (Supabase khi đã cấu hình); bản trên trình duyệt chỉ để hiện ngay lúc mở trang.
  useEffect(() => {
    kho
      .docHoSo()
      .then((h) => h && !daSua.current && setNhap(sangNhap(h)))
      .catch(() => {})
  }, [])
  const [hoiLai, setHoiLai] = useState(false)

  function doi<K extends keyof HoSoNhap>(k: K, v: HoSoNhap[K]) {
    daSua.current = true
    setNhap((cu) => ({ ...cu, [k]: v }))
    setLoi((cu) => ({ ...cu, [k]: undefined }))
    setTrangThai('')
  }

  // Mục tiêu cập nhật ngay khi gõ, chỉ khi cả form hợp lệ. Ô kcal gõ sai thì xem trước theo mức gợi ý.
  const xemTruoc = kiemTraHoSo(nhap).hoSo ?? kiemTraHoSo({ ...nhap, kcalTuChon: '' }).hoSo
  const kqXemTruoc = xemTruoc ? tinhMucTieu(xemTruoc) : null

  async function ghi(hoSo: HoSo) {
    setHoiLai(false)
    setTrangThai('dangLuu')
    try {
      await kho.luuHoSo(hoSo)
      luuHoSo(hoSo)
      setTrangThai('daLuu')
    } catch {
      setTrangThai('loiLuu')
    }
  }

  function luu(e: React.FormEvent) {
    e.preventDefault()
    const kq = kiemTraHoSo(nhap)
    setLoi(kq.loi)
    if (kq.hoSo) {
      // Tự sửa mục tiêu thấp hơn BMR: hỏi lại trước khi lưu.
      if (tinhMucTieu(kq.hoSo).duoiBMR) setHoiLai(true)
      else ghi(kq.hoSo)
    } else {
      setTrangThai('conLoi')
    }
  }

  return (
    <>
      <TieuDeTrang ten={t.title} meo={[t.subtitle, ...t.plan]} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6">
        <form id="ho-so" onSubmit={luu} noValidate className="flex flex-col gap-5 rounded-2xl bg-white p-4 shadow-sm lg:p-6">
          <Truong nhan={f.gioiTinh} loi={loi.gioiTinh}>
            <NhomNut<GioiTinh>
              ten="gioiTinh"
              giaTri={nhap.gioiTinh}
              luaChon={Object.entries(f.gioiTinhLuaChon) as [GioiTinh, string][]}
              onChon={(v) => doi('gioiTinh', v)}
            />
          </Truong>

          <div className="grid grid-cols-3 gap-3">
            <O nhan={f.tuoi} id="tuoi" loi={loi.tuoi} value={nhap.tuoi} onChange={(v) => doi('tuoi', v)} />
            <O
              nhan={f.chieuCao}
              id="chieuCao"
              loi={loi.chieuCaoCm}
              value={nhap.chieuCaoCm}
              onChange={(v) => doi('chieuCaoCm', v)}
            />
            <O
              nhan={f.canNang}
              id="canNang"
              loi={loi.canNangKg}
              value={nhap.canNangKg}
              onChange={(v) => doi('canNangKg', v)}
              thapPhan
            />
          </div>

          <Truong nhan={f.mucVanDong} loi={loi.mucVanDong}>
            <div role="radiogroup" aria-label={f.mucVanDong} className="grid gap-2 sm:grid-cols-2">
              {(Object.entries(f.mucVanDongLuaChon) as [MucVanDong, { ten: string; moTa: string }][]).map(([k, v]) => (
                <label
                  key={k}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 ${
                    nhap.mucVanDong === k ? 'border-brand bg-brand-soft' : 'border-line'
                  }`}
                >
                  <input
                    type="radio"
                    name="mucVanDong"
                    value={k}
                    checked={nhap.mucVanDong === k}
                    onChange={() => doi('mucVanDong', k)}
                    className="accent-brand"
                  />
                  <span>
                    <span className="block text-sm font-semibold">{v.ten}</span>
                    <span className="block text-xs text-muted">{v.moTa}</span>
                  </span>
                </label>
              ))}
            </div>
          </Truong>

          <Truong nhan={f.mucTieu} loi={loi.mucTieu}>
            <NhomNut<MucTieu>
              ten="mucTieu"
              giaTri={nhap.mucTieu}
              luaChon={Object.entries(f.mucTieuLuaChon) as [MucTieu, string][]}
              onChon={(v) => doi('mucTieu', v)}
            />
          </Truong>

          <Truong nhan={f.cheDoAn}>
            <NhomNut<CheDoAn>
              ten="cheDoAn"
              giaTri={nhap.cheDoAn}
              luaChon={Object.entries(f.cheDoAnLuaChon) as [CheDoAn, string][]}
              onChon={(v) => doi('cheDoAn', v)}
            />
          </Truong>

          <CaiDatNhacHan />

        </form>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-10">
          <TheMucTieu kq={kqXemTruoc} sua={{ value: nhap.kcalTuChon, onChange: (v) => doi('kcalTuChon', v), loi: loi.kcalTuChon }} />
          <button
            type="submit"
            form="ho-so"
            disabled={trangThai === 'dangLuu'}
            className="min-h-12 rounded-xl bg-brand px-4 text-[15px] font-bold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {f.luu}
          </button>
          <p
            role="status"
            className={`-mt-2 text-sm ${trangThai === 'conLoi' || trangThai === 'loiLuu' ? 'text-red-700' : 'text-brand'}`}
          >
            {trangThai === 'daLuu'
              ? luuTrenTrinhDuyet
                ? f.daLuu
                : f.daLuuTaiKhoan
              : trangThai === 'conLoi'
                ? f.conLoi
                : trangThai === 'loiLuu'
                  ? f.loiLuu
                  : ''}
          </p>
          <p className="rounded-xl bg-brand-soft p-3 text-sm">{t.outOfScope}</p>
          {luuTrenTrinhDuyet && <p className="text-xs text-muted">{f.luuTam}</p>}
          <EstimateNote />
        </aside>
      </div>

      <Modal open={hoiLai} onClose={() => setHoiLai(false)} title={f.hoiLaiTitle}>
        <p className="text-sm">
          {kqXemTruoc && f.hoiLai(kqXemTruoc.mucTieu.kcal.toLocaleString('vi-VN'), Math.round(kqXemTruoc.bmr).toLocaleString('vi-VN'))}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setHoiLai(false)
              setTimeout(() => document.getElementById('kcalTuChon')?.focus(), 0)
            }}
            className="rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-strong"
          >
            {f.chinhLai}
          </button>
          <button
            type="button"
            onClick={() => {
              const hs = kiemTraHoSo(nhap).hoSo
              if (hs) ghi(hs)
            }}
            className="rounded-xl border border-red-600 px-4 py-2.5 font-semibold text-red-700 hover:bg-red-50"
          >
            {f.vanGiu}
          </button>
        </div>
      </Modal>
    </>
  )
}

function Truong({ nhan, loi, children }: { nhan: string; loi?: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{nhan}</legend>
      {children}
      {loi && <p className="mt-1 text-xs text-red-700">{loi}</p>}
    </fieldset>
  )
}

function NhomNut<T extends string>(props: {
  ten: string
  giaTri: T | ''
  luaChon: [T, string][]
  onChon: (v: T) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {props.luaChon.map(([k, nhan]) => (
        <label
          key={k}
          className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-brand ${
            props.giaTri === k ? 'border-brand bg-brand text-white' : 'border-line'
          }`}
        >
          <input
            type="radio"
            name={props.ten}
            value={k}
            checked={props.giaTri === k}
            onChange={() => props.onChon(k)}
            className="sr-only"
          />
          {nhan}
        </label>
      ))}
    </div>
  )
}

function O(props: {
  nhan: string
  id: string
  value: string
  onChange: (v: string) => void
  loi?: string
  placeholder?: string
  thapPhan?: boolean
}) {
  return (
    <div className="flex flex-col">
      <label htmlFor={props.id} className="mb-1 text-sm font-semibold">
        {props.nhan}
      </label>
      <input
        id={props.id}
        inputMode={props.thapPhan ? 'decimal' : 'numeric'}
        value={props.value}
        placeholder={props.placeholder}
        onChange={(e) => props.onChange(e.target.value)}
        aria-invalid={Boolean(props.loi)}
        aria-describedby={props.loi ? `${props.id}-loi` : undefined}
        className={`w-full rounded-xl border bg-cream px-3 py-2.5 text-base outline-none focus:border-brand ${
          props.loi ? 'border-red-600' : 'border-line'
        }`}
      />
      {props.loi && (
        <p id={`${props.id}-loi`} className="mt-1 text-xs text-red-700">
          {props.loi}
        </p>
      )}
    </div>
  )
}
