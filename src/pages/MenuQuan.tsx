import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ChonAnh } from '../components/ChonAnh'
import { EstimateNote } from '../components/EstimateNote'
import { ai, homNay, kho } from '../data'
import { anMon } from '../data/hanhDong'
import { vi } from '../i18n/vi'
import { baoDaGhiDong } from '../lib/suKien'
import { buaTheoGio } from '../lib/goiYMon'
import { xepMenu, type LyDoMenu, type MonMenuXep, type NhanMenu } from '../lib/menuQuan'
import { thuTuBua, tongDinhDuong } from '../lib/nhatKy'
import { tinhMucTieu } from '../lib/nutrition'
import type { Bua, DinhDuong, HoSo, MonAn, MonMenuAI } from '../types'

const t = vi.pages.menuQuan
const tenBua = vi.pages.goiYMon.buaLuaChon
const mucTieuTam: DinhDuong = { kcal: 2000, proteinG: 60, carbG: 260, fatG: 65 }
const mauNhan: Record<NhanMenu, string> = {
  nen: 'bg-brand-soft text-brand',
  duoc: 'bg-[#FFF1CC] text-[#7A5A00]',
  khong: 'bg-[#EFECE6] text-[#5C564C]',
}
/** Nhãn món: Nên chọn / Được; chưa hợp thì nói lý do (dư kcal, ít đạm…), không chê món. */
function chuNhan(m: { nhan: NhanMenu; lyDo: LyDoMenu | null }): string {
  if (m.nhan !== 'khong' || !m.lyDo) return t.nhan[m.nhan]
  const l = m.lyDo
  return l.loai === 'du_ngay' || l.loai === 'nhieu_bua' ? t.lyDo[l.loai](l.kcal) : t.lyDo[l.loai]
}

type DuLieu = { mon: MonAn[]; hoSo: HoSo | null; daAn: DinhDuong }

export function MenuQuan() {
  const ngay = homNay()
  const [bua, setBua] = useState<Bua>(() => buaTheoGio(new Date().getHours()))
  const [anh, setAnh] = useState<Blob | null>(null)
  const [dangDoc, setDangDoc] = useState(false)
  const [docDuoc, setDocDuoc] = useState<MonMenuAI[] | null>(null)
  const [loi, setLoi] = useState('')
  const [bao, setBao] = useState('')
  const [dl, setDl] = useState<DuLieu | null>(null)
  const [lanTai, setLanTai] = useState(0)

  useEffect(() => {
    Promise.all([kho.danhSachMon(), kho.docHoSo(), kho.nhatKyTheoNgay(ngay)])
      .then(([mon, hoSo, nk]) => setDl({ mon, hoSo, daAn: tongDinhDuong(nk) }))
      .catch(() => setLoi(vi.pages.goiYMon.loiTai))
  }, [ngay, lanTai])

  const monTheoId = useMemo(() => new Map((dl?.mon ?? []).map((m) => [m.id, m])), [dl])
  const ds =
    docDuoc && dl
      ? xepMenu(docDuoc, monTheoId, {
          mucTieuNgay: dl.hoSo ? tinhMucTieu(dl.hoSo).mucTieu : mucTieuTam,
          daAn: dl.daAn,
          bua,
        })
      : null

  async function doc() {
    if (!anh) return
    setDangDoc(true)
    setLoi('')
    setBao('')
    const kq = await ai.docMenu(anh)
    setDangDoc(false)
    if (!kq.ok) return setLoi(kq.thongBao)
    setDocDuoc(kq.duLieu)
  }

  async function an(m: MonMenuXep) {
    setLoi('')
    try {
      let id: string
      if (m.mon) id = (await anMon(kho, m.mon.id, ngay, bua)).id
      else {
        const mon = await kho.luuMonUocTinh({
          ten: m.tenTrenMenu,
          loai: 'mon_an',
          khauPhan: '1 phần',
          khauPhanG: null,
          khuVuc: 'an_ngoai',
          nguyenLieu: [],
          nhan: [],
          nguon: t.nguonAI,
          ...m.dd,
        })
        id = (await kho.themNhatKy({ ngay, bua, monId: mon.id, soKhauPhan: 1, cachNhap: 'uoc_tinh' })).id
      }
      baoDaGhiDong(vi.khung.daGhi(m.tenTrenMenu), [id], (id) => kho.xoaNhatKy(id))
      setBao(t.daGhi(m.tenTrenMenu, tenBua[bua].ten))
      setLanTai((n) => n + 1)
    } catch {
      setLoi(vi.pages.goiYMon.loiGhi)
    }
  }

  return (
    <>
      <div>
        <Link to="/goi-y-mon" className="text-sm font-medium text-brand">
          ← {vi.nav.goiYMon}
        </Link>
        <h1 className="mt-1 text-2xl font-bold lg:text-3xl">{t.title}</h1>
        <p className="mt-1 text-sm text-muted">{t.subtitle}</p>
      </div>

      <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm lg:max-w-3xl lg:p-6">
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
        <div className="flex flex-wrap items-center gap-3">
          <ChonAnh
            anh={anh}
            onAnh={(a) => {
              setAnh(a)
              setDocDuoc(null)
              setLoi('')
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
        {bao && (
          <p role="status" className="text-sm text-brand">
            {bao}
          </p>
        )}
      </section>

      {ds && (
        <ul className="flex flex-col gap-2 lg:max-w-3xl">
          {ds.map((m) => (
            <li key={m.tenTrenMenu} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${mauNhan[m.nhan]}`}>
                    {chuNhan(m)}
                  </span>
                  <span className="font-semibold">{m.tenTrenMenu}</span>
                  {!m.mon && <span className="text-xs font-medium text-brand">{vi.pages.nhatKy.monUocTinh}</span>}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {m.dd.kcal} kcal · P {Math.round(m.dd.proteinG)} g
                  {m.mon && m.mon.ten !== m.tenTrenMenu && ` · ${t.theoBang(m.mon.ten)}`}
                  {m.gia !== null && ` · ${m.gia.toLocaleString('vi-VN')} đ`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => an(m)}
                className="shrink-0 rounded-xl border border-brand px-3 py-2 text-sm font-semibold text-brand hover:bg-brand-soft"
              >
                {t.an}
              </button>
            </li>
          ))}
        </ul>
      )}

      <EstimateNote />
    </>
  )
}
