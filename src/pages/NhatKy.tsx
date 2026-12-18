import { useEffect, useState } from 'react'
import { EstimateNote } from '../components/EstimateNote'
import { GhiBangChu } from '../components/GhiBangChu'
import { Modal } from '../components/Modal'
import { TheCalo7Ngay } from '../components/TheCalo7Ngay'
import { TieuDeTrang } from '../components/TieuDeTrang'
import { homNay, kho, luuTrenTrinhDuyet } from '../data'
import { vi } from '../i18n/vi'
import { baoDaGhiDong, useNhatKyDoi } from '../lib/suKien'
import {
  chiaTheoBua,
  congNgay,
  dinhDuongDong,
  khauPhanNhanh,
  moTaKhauPhan,
  tenNgay,
  thuTuBua,
  tongDinhDuong,
} from '../lib/nhatKy'
import type { Bua, MonAn, Ngay, NhatKyCoMon } from '../types'

const t = vi.pages.nhatKy
const tenBua = vi.pages.goiYMon.buaLuaChon
const MAU_BUA: Record<Bua, string> = { sang: '#E0A23A', trua: '#D9822B', toi: '#6A6FC9', phu: '#D9603B' }

export function NhatKy() {
  const [ngay, setNgay] = useState<Ngay>(homNay)
  const [ds, setDs] = useState<NhatKyCoMon[] | null>(null)
  const [loi, setLoi] = useState('')
  const [lanTai, setLanTai] = useState(0) // tăng lên để đọc lại sau khi thêm/xóa
  const doiNgoai = useNhatKyDoi() // ghi hoặc hoàn tác ở chỗ khác
  const [themVao, setThemVao] = useState<Bua | null>(null)

  useEffect(() => {
    let huy = false
    kho
      .nhatKyTheoNgay(ngay)
      .then((kq) => !huy && (setDs(kq), setLoi('')))
      .catch(() => !huy && setLoi(t.loiTai))
    return () => {
      huy = true
    }
  }, [ngay, lanTai, doiNgoai])

  const hom = homNay()
  const doiNgay = (soNgay: number) => {
    setDs(null)
    setNgay((n) => congNgay(n, soNgay))
  }
  const xoa = async (id: string) => {
    try {
      await kho.xoaNhatKy(id)
      setLanTai((n) => n + 1)
    } catch {
      setLoi(t.loiGhi)
    }
  }

  const theoBua = ds && chiaTheoBua(ds)
  const tong = tongDinhDuong(ds ?? [])

  return (
    <>
      <TieuDeTrang
        ten={t.tieuDe(tenNgay(ngay, hom))}
        meo={[...t.meo, ...(luuTrenTrinhDuyet ? [t.duLieuMau, t.luuTam] : [])]}
        phai={
          <div className="flex items-center gap-1 rounded-full border border-line bg-white p-1 shadow-sm">
            <NutTron nhan={t.ngayTruoc} onClick={() => doiNgay(-1)}>
              ‹
            </NutTron>
            <span className="min-w-24 text-center text-sm font-semibold" aria-live="polite">
              {tenNgay(ngay, hom)}
            </span>
            {/* Không cho sang ngày tương lai: nhật ký ghi món đã ăn. */}
            <NutTron nhan={t.ngaySau} onClick={() => doiNgay(1)} tat={ngay >= hom}>
              ›
            </NutTron>
          </div>
        }
      />

      {loi && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {loi}
        </p>
      )}

      {ds && ds.length > 0 && (
        <p className="-mt-2 text-sm text-muted">
          {t.tongNgan(tong.kcal.toLocaleString('vi-VN'), tong.proteinG, tong.carbG, tong.fatG)}
        </p>
      )}

      <div className="grid items-start gap-3 lg:grid-cols-2">
        {thuTuBua.map((b) => (
          <section key={b} className="flex flex-col gap-2 rounded-[18px] bg-white px-3.5 py-3 shadow-sm">
            <div className="flex items-center gap-2.5">
              <span className="size-3 shrink-0 rounded-full" style={{ background: MAU_BUA[b] }} aria-hidden="true" />
              <h2 className="flex-1 text-[15px] font-bold">{tenBua[b].ten}</h2>
              {theoBua && theoBua[b].length > 0 && (
                <span className="text-[13px] text-muted">{tongDinhDuong(theoBua[b]).kcal.toLocaleString('vi-VN')} kcal</span>
              )}
              <button
                type="button"
                onClick={() => setThemVao(b)}
                aria-haspopup="dialog"
                aria-label={t.themVao(tenBua[b].ten)}
                className="min-h-10 rounded-[10px] border border-brand bg-white px-3.5 text-[13px] font-bold text-brand hover:bg-brand-soft"
              >
                {t.them}
              </button>
            </div>
            {!theoBua && <p className="text-[13px] text-muted">{t.dangTai}</p>}
            {theoBua && theoBua[b].length === 0 && <p className="text-[13px] text-muted">{t.chuaGhiNgan}</p>}
            {theoBua?.[b].map((d) => <DongMon key={d.id} d={d} onXoa={() => xoa(d.id)} />)}
          </section>
        ))}
      </div>

      <TheCalo7Ngay lanTai={lanTai} />
      <EstimateNote />

      <HopThemMon
        bua={themVao}
        ngay={ngay}
        onDong={() => setThemVao(null)}
        onDaLuu={() => {
          setThemVao(null)
          setLanTai((n) => n + 1)
        }}
      />
    </>
  )
}

function DongMon({ d, onXoa }: { d: NhatKyCoMon; onXoa: () => void }) {
  const dd = dinhDuongDong(d)
  return (
    <div className="flex items-center gap-2.5 border-t border-[#F2EBD3] pt-2">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">
          {d.mon.ten}
          {d.mon.laUocTinh && <span className="ml-2 text-xs font-medium text-brand">{t.monUocTinh}</span>}
        </p>
        <p className="text-xs text-muted">
          {moTaKhauPhan(d.soKhauPhan, d.mon.khauPhan)} · {dd.kcal} kcal · P {dd.proteinG} g
        </p>
      </div>
      <button
        type="button"
        onClick={onXoa}
        aria-label={t.xoaMon(d.mon.ten)}
        className="min-h-10 rounded-[10px] border border-line bg-white px-2.5 text-[13px] font-semibold text-red-700 hover:bg-red-50"
      >
        {t.xoaNgan}
      </button>
    </div>
  )
}

function HopThemMon(props: { bua: Bua | null; ngay: Ngay; onDong: () => void; onDaLuu: () => void }) {
  const [tuKhoa, setTuKhoa] = useState('')
  const [ketQua, setKetQua] = useState<MonAn[]>([])
  const [mon, setMon] = useState<MonAn | null>(null)
  const [soKhauPhan, setSoKhauPhan] = useState(1)
  const [dangLuu, setDangLuu] = useState(false)
  const [loi, setLoi] = useState('')
  const mo = props.bua !== null

  useEffect(() => {
    if (!mo) return
    let huy = false
    kho.timMon(tuKhoa).then((kq) => !huy && setKetQua(kq)) // hiện hết, danh sách đã tự cuộn (max-h-80)
    return () => {
      huy = true
    }
  }, [tuKhoa, mo])

  const dong = () => {
    setTuKhoa('')
    setMon(null)
    setSoKhauPhan(1)
    setLoi('')
    props.onDong()
  }
  const luu = async () => {
    if (!mon || !props.bua) return
    setDangLuu(true)
    try {
      const d = await kho.themNhatKy({ ngay: props.ngay, bua: props.bua, monId: mon.id, soKhauPhan, cachNhap: 'tay' })
      baoDaGhiDong(vi.khung.daGhi(mon.ten), [d.id], (id) => kho.xoaNhatKy(id))
      setTuKhoa('')
      setMon(null)
      setSoKhauPhan(1)
      setLoi('')
      props.onDaLuu()
    } catch {
      setLoi(t.loiGhi)
    } finally {
      setDangLuu(false)
    }
  }

  return (
    <Modal open={mo} onClose={dong} title={props.bua ? t.themVao(tenBua[props.bua].ten) : ''}>
      {!mon ? (
        <>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="timMon" className="text-sm font-semibold">
              {t.timMon}
            </label>
            <input
              id="timMon"
              type="search"
              autoComplete="off"
              value={tuKhoa}
              placeholder={t.timMonGoiY}
              onChange={(e) => setTuKhoa(e.target.value)}
              className="rounded-xl border border-line bg-cream px-3 py-2.5 outline-none focus:border-brand"
            />
          </div>
          <ul className="-mx-1 flex max-h-80 flex-col overflow-y-auto">
            {ketQua.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => setMon(m)}
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-cream"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {m.ten}
                      {m.laUocTinh && <span className="ml-2 text-xs font-medium text-brand">{t.monUocTinh}</span>}
                    </span>
                    <span className="text-xs text-muted">{m.khauPhan}</span>
                  </span>
                  <span className="text-sm whitespace-nowrap">
                    {m.kcal} kcal <span className="text-xs text-muted">{t.moiPhan}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {ketQua.length === 0 && <p className="text-sm text-muted">{t.khongThay}</p>}
          {/* Món chưa có trong danh sách (bánh xèo, bún mắm…): nhờ ✦ AI ước tính số rồi ghi. */}
          {ketQua.length === 0 && tuKhoa.trim() && props.bua && (
            <GhiBangChu
              key={tuKhoa.trim()}
              nhung
              ngay={props.ngay}
              buaDau={props.bua}
              cauDau={tuKhoa.trim()}
              onDaLuu={props.onDaLuu}
            />
          )}
        </>
      ) : (
        <>
          <div className="rounded-xl bg-cream p-3">
            <p className="font-semibold">{mon.ten}</p>
            <p className="text-sm text-muted">
              {moTaKhauPhan(soKhauPhan, mon.khauPhan)} · {Math.round(mon.kcal * soKhauPhan)} kcal
            </p>
          </div>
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
          {loi && (
            <p role="alert" className="text-sm text-red-700">
              {loi}
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => setMon(null)} className="text-sm font-medium text-brand">
              {t.chonMonKhac}
            </button>
            <button
              type="button"
              onClick={luu}
              disabled={dangLuu}
              className="rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
            >
              {t.luu}
            </button>
          </div>
          <EstimateNote />
        </>
      )}
    </Modal>
  )
}

function NutTron(props: { nhan: string; onClick: () => void; tat?: boolean; children: string }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.tat}
      aria-label={props.nhan}
      title={props.nhan}
      className="flex size-9 items-center justify-center rounded-full text-xl hover:bg-cream disabled:opacity-30 disabled:hover:bg-transparent"
    >
      {props.children}
    </button>
  )
}
