import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { buaGiaoDien } from '../components/BuaGiaoDien'
import { EstimateNote } from '../components/EstimateNote'
import { GhiBangChu } from '../components/GhiBangChu'
import { Modal } from '../components/Modal'
import { TheCalo7Ngay } from '../components/TheCalo7Ngay'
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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold lg:text-3xl">{t.title}</h1>
          <p className="mt-1 text-sm text-muted">{t.subtitle}</p>
        </div>
        <div className="flex items-center gap-1 rounded-full border border-line bg-white p-1 shadow-sm">
          <NutTron nhan={t.ngayTruoc} onClick={() => doiNgay(-1)}>
            ‹
          </NutTron>
          <span className="min-w-32 text-center text-sm font-semibold" aria-live="polite">
            {tenNgay(ngay, hom)}
          </span>
          {/* Không cho sang ngày tương lai: nhật ký ghi món đã ăn. */}
          <NutTron nhan={t.ngaySau} onClick={() => doiNgay(1)} tat={ngay >= hom}>
            ›
          </NutTron>
        </div>
      </div>

      {loi && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {loi}
        </p>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6">
        <div className="flex flex-col gap-3">
          <GhiBangChu key={ngay} ngay={ngay} onDaLuu={() => setLanTai((n) => n + 1)} />
          {thuTuBua.map((b) => (
            <section key={b} className="rounded-2xl bg-white p-4 shadow-sm lg:p-5">
              <div className="flex items-center gap-3">
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${buaGiaoDien[b].mau}`}>
                  {buaGiaoDien[b].icon}
                </span>
                <div className="flex-1">
                  <h2 className="font-bold">{tenBua[b].ten}</h2>
                  {theoBua && (
                    <p className="text-xs text-muted">
                      {theoBua[b].length > 0
                        ? `${t.soMon(theoBua[b].length)} · ${tongDinhDuong(theoBua[b]).kcal} kcal`
                        : t.chuaGhi}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setThemVao(b)}
                  aria-haspopup="dialog"
                  aria-label={t.themVao(tenBua[b].ten)}
                  className="rounded-full border border-brand px-3 py-1.5 text-sm font-semibold text-brand hover:bg-brand-soft"
                >
                  + {t.themMon}
                </button>
              </div>

              {!theoBua && <p className="mt-3 text-sm text-muted">{t.dangTai}</p>}
              {theoBua && theoBua[b].length > 0 && (
                <ul className="mt-3 divide-y divide-line border-t border-line">
                  {theoBua[b].map((d) => (
                    <DongMon key={d.id} d={d} onXoa={() => xoa(d.id)} />
                  ))}
                </ul>
              )}
            </section>
          ))}
          <TheCalo7Ngay lanTai={lanTai} />
        </div>

        <aside className="flex flex-col gap-3 lg:sticky lg:top-10">
          <section className="rounded-2xl bg-white p-4 shadow-sm lg:p-5">
            <h2 className="text-sm font-semibold">{t.tongNgay}</h2>
            <p className="mt-2">
              <span className="text-3xl font-bold">{tong.kcal.toLocaleString('vi-VN')}</span>{' '}
              <span className="text-sm text-muted">kcal</span>
            </p>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              <ChiSo nhan="Protein" giaTri={tong.proteinG} mau="bg-brand-soft" />
              <ChiSo nhan="Carb" giaTri={tong.carbG} mau="bg-[#FCEFD6]" />
              <ChiSo nhan="Fat" giaTri={tong.fatG} mau="bg-[#FBE5DF]" />
            </dl>
          </section>
          <Link
            to="/chup-anh"
            className="rounded-xl bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-strong"
          >
            {t.chupAnh}
          </Link>
          {luuTrenTrinhDuyet && <p className="text-xs text-muted">{t.duLieuMau}</p>}
          {luuTrenTrinhDuyet && <p className="text-xs text-muted">{t.luuTam}</p>}
          <EstimateNote />
        </aside>
      </div>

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
    <li className="flex items-center gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">
          {d.mon.ten}
          {d.mon.laUocTinh && <span className="ml-2 text-xs font-medium text-brand">{t.monUocTinh}</span>}
        </p>
        <p className="text-xs text-muted">
          {moTaKhauPhan(d.soKhauPhan, d.mon.khauPhan)} · P {dd.proteinG} g · C {dd.carbG} g · F {dd.fatG} g
        </p>
      </div>
      <span className="text-sm font-semibold whitespace-nowrap">{dd.kcal} kcal</span>
      <button
        type="button"
        onClick={onXoa}
        aria-label={t.xoaMon(d.mon.ten)}
        title={t.xoa}
        className="flex size-8 items-center justify-center rounded-full text-lg text-muted hover:bg-red-50 hover:text-red-700"
      >
        ×
      </button>
    </li>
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

function ChiSo(props: { nhan: string; giaTri: number; mau: string }) {
  return (
    <div className={`rounded-xl px-2 py-2 ${props.mau}`}>
      <dt className="text-xs text-muted">{props.nhan}</dt>
      <dd className="font-bold">{props.giaTri} g</dd>
    </div>
  )
}
