import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { buaGiaoDien } from '../components/BuaGiaoDien'
import { EstimateNote } from '../components/EstimateNote'
import { Modal } from '../components/Modal'
import { ai, homNay, kho } from '../data'
import { anMon, nauCongThuc } from '../data/hanhDong'
import { vi } from '../i18n/vi'
import { lapDanhSachDiCho } from '../lib/diCho'
import { khopPhongCach, khopTim, locTuKhoa, type BoLocAI, type PhongCach } from '../lib/goiYLoc'
import { buaTheoGio, type Bua, type CachAn } from '../lib/goiYMon'
import { trangThaiCongThuc } from '../lib/kho'
import { tapLuonCo } from '../lib/thietBi'
import { chonMon, type GoiY, type LocDinhDuong, type TieuChiSapXep } from '../lib/mealPicker'
import { docBoLoc } from '../lib/troLy'
import { tongDinhDuong } from '../lib/nhatKy'
import { tinhMucTieu } from '../lib/nutrition'
import type { CongThuc, DangMon, DinhDuong, HoSo, LoKho, MonAn } from '../types'

const t = vi.pages.goiYMon
const so = (n: number) => Math.round(n).toLocaleString('vi-VN')

/** Khi chưa có hồ sơ: tính tạm theo mức phổ biến, có báo cho người dùng. */
const mucTieuTam: DinhDuong = { kcal: 2000, proteinG: 60, carbG: 260, fatG: 65 }

type DuLieu = { mon: MonAn[]; congThuc: CongThuc[]; lo: LoKho[]; hoSo: HoSo | null; daAn: DinhDuong }
type Loc = {
  dangMon: DangMon[]
  dinhDuong: LocDinhDuong[]
  sapXep: TieuChiSapXep[]
  /** Từ ✦ AI gợi ý: phong cách (theo nhãn món) và từ tìm trong tên món. */
  phongCach: PhongCach | null
  tim: string | null
}
const locMacDinh: Loc = { dangMon: [], dinhDuong: [], sapXep: [], phongCach: null, tim: null }

export function GoiYMon() {
  const ngay = homNay()
  // Mở từ thẻ "cần dùng ngay" ở Tổng quan (?kho=1): bật sẵn Nấu từ Kho.
  // Mở từ ✦ Trợ lý (?tu=tro-ly&bua=…&cach=…&dang=…&dd=…): lọc sẵn.
  const [thamSo] = useSearchParams()
  const [tuTroLy] = useState(() => docBoLoc(thamSo))
  const [bua, setBua] = useState<Bua>(() => tuTroLy?.bua ?? buaTheoGio(new Date().getHours()))
  const [cachAn, setCachAn] = useState<CachAn>(() => tuTroLy?.cachAn ?? 'tat_ca')
  const [nauTuKho, setNauTuKho] = useState(() => thamSo.get('kho') === '1')
  const [loc, setLoc] = useState<Loc>(() =>
    tuTroLy ? { ...locMacDinh, dangMon: tuTroLy.dangMon, dinhDuong: tuTroLy.dinhDuong } : locMacDinh,
  )
  const [mo, setMo] = useState<'' | 'bua' | 'loc'>('')
  const [chiTiet, setChiTiet] = useState<GoiY | null>(null)
  const [dl, setDl] = useState<DuLieu | null>(null)
  const [loi, setLoi] = useState('')
  const [baoXong, setBaoXong] = useState('')
  const [lanTai, setLanTai] = useState(0)
  const [cauAI, setCauAI] = useState('')
  const [dangHoiAI, setDangHoiAI] = useState(false)
  /** Dòng ✦ báo AI đã hiểu gì (hoặc lỗi, từ chối). */
  const [baoAI, setBaoAI] = useState('')

  useEffect(() => {
    let huy = false
    Promise.all([kho.danhSachMon(), kho.danhSachCongThuc(), kho.danhSachLo(), kho.docHoSo(), kho.nhatKyTheoNgay(ngay)])
      .then(
        ([mon, congThuc, lo, hoSo, nk]) =>
          !huy && (setDl({ mon, congThuc, lo, hoSo, daAn: tongDinhDuong(nk) }), setLoi('')),
      )
      .catch(() => !huy && setLoi(t.loiTai))
    return () => {
      huy = true
    }
  }, [ngay, lanTai])

  const mucTieuNgay = dl?.hoSo ? tinhMucTieu(dl.hoSo).mucTieu : mucTieuTam
  const coSan = useMemo(() => tapLuonCo(dl?.mon ?? []), [dl])
  const tenMon = useMemo(() => new Map((dl?.mon ?? []).map((m) => [m.id, m.ten])), [dl])
  const monTheoId = useMemo(() => new Map((dl?.mon ?? []).map((m) => [m.id, m])), [dl])
  const ds = dl
    ? chonMon({
        monAn: dl.mon,
        congThuc: dl.congThuc,
        lo: dl.lo,
        coSan,
        ngay,
        bua,
        mucTieuNgay,
        daAn: dl.daAn,
        cachAn,
        nauTuKho,
        dangMon: loc.dangMon,
        dinhDuong: loc.dinhDuong,
        sapXep: loc.sapXep,
      }).filter((g) => {
        const ten = g.kieu === 'mon' ? g.mon.ten : g.congThuc.ten
        const nhan = g.kieu === 'mon' ? g.mon.nhan : ((g.congThuc.monId ? monTheoId.get(g.congThuc.monId)?.nhan : null) ?? [])
        return khopPhongCach(nhan, loc.phongCach) && khopTim(ten, loc.tim)
      })
    : null
  const soMonDuDo = dl
    ? dl.congThuc.filter((c) => trangThaiCongThuc(c, dl.lo, coSan, ngay).thieu.length === 0).length
    : 0
  const soLoc =
    loc.dangMon.length + loc.dinhDuong.length + loc.sapXep.length + (loc.phongCach ? 1 : 0) + (loc.tim ? 1 : 0)

  const datBoLoc = (b: BoLocAI) => {
    setLoc({ dangMon: b.dangMon, dinhDuong: b.dinhDuong, sapXep: b.sapXep, phongCach: b.phongCach, tim: b.tim })
    setNauTuKho(b.tuKho)
  }

  async function hoiAI(e: FormEvent) {
    e.preventDefault()
    const cau = cauAI.trim()
    if (!cau) return
    setDangHoiAI(true)
    setBaoAI('')
    try {
      const kq = await ai.goiYLoc(cau, bua)
      if (kq.ok && kq.duLieu.tuChoi) return setBaoAI(kq.duLieu.tuChoi)
      // AI lỗi hoặc hết lượt: tự lọc bằng từ khóa trong câu.
      const b = kq.ok ? kq.duLieu : locTuKhoa(cau)
      datBoLoc(b)
      setBaoAI(kq.ok ? b.hieuLa || t.aiDaLoc : t.aiLocTuKhoa)
    } finally {
      setDangHoiAI(false)
    }
  }

  const xong = (thongBao: string) => {
    setChiTiet(null)
    setBaoXong(thongBao)
    setLanTai((n) => n + 1)
  }

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold lg:text-3xl">{t.title}</h1>
        <p className="mt-1 text-sm text-muted">{t.subtitle}</p>
        <Link to="/tro-ly" className="mt-1 inline-block text-sm font-semibold text-brand hover:underline">
          {t.nganLoc}
        </Link>
      </div>
      <Link
        to="/len-mon"
        className="self-start rounded-xl border border-brand bg-white px-4 py-2 text-sm font-semibold text-brand hover:bg-brand-soft"
      >
        {t.lenMon}
      </Link>
      <Link
        to="/menu-quan"
        className="self-start rounded-xl border border-brand bg-white px-4 py-2 text-sm font-semibold text-brand hover:bg-brand-soft"
      >
        {t.chupMenu}
      </Link>

      {tuTroLy && (
        <p className="rounded-xl bg-[#EEF5FA] px-4 py-3 text-sm text-[#235673] lg:max-w-3xl">{t.locTuTroLy}</p>
      )}
      {loi && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {loi}
        </p>
      )}
      {baoXong && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-brand-soft px-4 py-3 text-sm lg:max-w-3xl">
          <span className="flex-1">{baoXong}</span>
          <button type="button" onClick={() => setBaoXong('')} aria-label={t.dong} className="text-lg text-muted">
            ×
          </button>
        </p>
      )}
      {dl && !dl.hoSo && (
        <p className="text-sm text-muted">
          {t.chuaCoHoSo(so(mucTieuTam.kcal))}{' '}
          <Link to="/ho-so" className="font-semibold text-brand underline">
            {t.nhapHoSo}
          </Link>
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:max-w-3xl">
        <button
          type="button"
          onClick={() => setMo('bua')}
          aria-haspopup="dialog"
          className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 text-left shadow-sm hover:border-brand"
        >
          <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${buaGiaoDien[bua].mau}`}>
            {buaGiaoDien[bua].icon}
          </span>
          <span className="flex flex-1 flex-col">
            <span className="text-xs text-muted">{t.bua}</span>
            <span className="text-lg font-bold">{t.buaLuaChon[bua].ten}</span>
          </span>
          <span className="text-xs font-medium text-brand">{t.bamDeDoi} ▾</span>
        </button>
        <button
          type="button"
          onClick={() => setNauTuKho((b) => !b)}
          aria-pressed={nauTuKho}
          className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left shadow-sm ${
            nauTuKho ? 'border-brand bg-brand-soft' : 'border-line bg-white hover:border-brand'
          }`}
        >
          <span
            className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#E1EEF7] text-2xl"
            aria-hidden="true"
          >
            🧊
          </span>
          <span className="flex flex-1 flex-col">
            <span className="font-bold">{t.nauTuKho}</span>
            <span className="text-xs text-muted">{t.soMonDuDo(soMonDuDo)}</span>
          </span>
          <span
            aria-hidden="true"
            className={`flex h-6 w-11 items-center rounded-full p-0.5 ${nauTuKho ? 'justify-end bg-brand' : 'bg-line'}`}
          >
            <span className="size-5 rounded-full bg-white shadow" />
          </span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!nauTuKho && (
          <div role="radiogroup" aria-label={t.cachAn} className="flex gap-2">
            {(Object.entries(t.cachAnLuaChon) as [CachAn, string][]).map(([k, nhan]) => (
              <label
                key={k}
                className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-medium has-focus-visible:outline-2 has-focus-visible:outline-brand ${
                  cachAn === k ? 'border-brand bg-brand text-white' : 'border-line bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="cachAn"
                  className="sr-only"
                  checked={cachAn === k}
                  onChange={() => setCachAn(k)}
                />
                {nhan}
              </label>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => setMo('loc')}
          aria-haspopup="dialog"
          className="rounded-full border border-line bg-white px-4 py-2 text-sm font-medium hover:border-brand"
        >
          {t.boLoc}
          {soLoc > 0 && <span className="ml-1.5 rounded-full bg-brand px-1.5 text-xs text-white">{soLoc}</span>}
        </button>
      </div>

      <form onSubmit={hoiAI} className="flex gap-2 lg:max-w-3xl">
        <input
          type="text"
          aria-label={t.aiGoiY}
          autoComplete="off"
          value={cauAI}
          placeholder={t.aiGoiYViDu}
          onChange={(e) => setCauAI(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-brand"
        />
        <button
          type="submit"
          disabled={dangHoiAI || !cauAI.trim()}
          className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-white hover:bg-brand-strong disabled:opacity-60"
        >
          {dangHoiAI ? t.aiDangLoc : t.aiGoiY}
        </button>
      </form>
      {baoAI && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-[#EEF5FA] px-4 py-3 text-sm text-[#235673] lg:max-w-3xl">
          <span className="flex-1">
            ✦ {baoAI}
            {ai.laGia && ` ${t.aiGia}`}
          </span>
          <button type="button" onClick={() => setBaoAI('')} aria-label={t.dong} className="text-lg">
            ×
          </button>
        </p>
      )}

      {!ds && !loi && <p className="text-sm text-muted">{t.dangTai}</p>}
      {ds && ds.length === 0 && <p className="text-sm text-muted">{t.khongCoMon}</p>}
      {ds && ds.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 lg:max-w-3xl">
          {ds.map((g) => (
            <li key={g.kieu === 'mon' ? g.mon.id : g.congThuc.id}>
              <TheMon g={g} tenMon={tenMon} onMo={() => setChiTiet(g)} />
            </li>
          ))}
        </ul>
      )}

      <EstimateNote />

      <Modal open={mo === 'bua'} onClose={() => setMo('')} title={t.chonBua}>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(t.buaLuaChon) as Bua[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setBua(k)
                setMo('')
              }}
              aria-pressed={bua === k}
              className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left ${
                bua === k ? 'border-brand ring-2 ring-brand/30' : 'border-line hover:bg-cream'
              }`}
            >
              <span className={`flex size-10 items-center justify-center rounded-xl ${buaGiaoDien[k].mau}`}>
                {buaGiaoDien[k].icon}
              </span>
              <span className="text-sm font-bold">{t.buaLuaChon[k].ten}</span>
              <span className="text-xs text-muted">{t.buaLuaChon[k].moTa}</span>
            </button>
          ))}
        </div>
      </Modal>

      <Modal open={mo === 'loc'} onClose={() => setMo('')} title={t.boLoc}>
        <NhomChip
          nhan={t.locDangMon}
          tatCa={t.tatCa}
          giaTri={loc.dangMon}
          luaChon={t.dangMonLuaChon}
          onDoi={(v) => setLoc((l) => ({ ...l, dangMon: v }))}
        />
        <NhomChip
          nhan={t.locDinhDuong}
          tatCa={t.tatCa}
          giaTri={loc.dinhDuong}
          luaChon={t.dinhDuongLuaChon}
          onDoi={(v) => setLoc((l) => ({ ...l, dinhDuong: v }))}
        />
        <NhomChip
          nhan={t.sapXep}
          tatCa={t.hopNhat}
          giaTri={loc.sapXep}
          luaChon={t.sapXepLuaChon}
          onDoi={(v) => setLoc((l) => ({ ...l, sapXep: v }))}
          thuTu
        />
        {(loc.phongCach || loc.tim) && (
          <p className="text-sm">
            ✦ {[loc.phongCach && t.phongCachLuaChon[loc.phongCach], loc.tim && t.timTen(loc.tim)].filter(Boolean).join(' · ')}{' '}
            <button
              type="button"
              onClick={() => setLoc((l) => ({ ...l, phongCach: null, tim: null }))}
              className="font-medium text-brand"
            >
              {t.boChon}
            </button>
          </p>
        )}
        <div className="flex justify-between gap-2">
          <button type="button" onClick={() => setLoc(locMacDinh)} className="text-sm font-medium text-brand">
            {t.boChon}
          </button>
          <button
            type="button"
            onClick={() => setMo('')}
            className="rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-strong"
          >
            {t.xemMon(ds?.length ?? 0)}
          </button>
        </div>
      </Modal>

      {dl && (
        <HopChiTiet
          g={chiTiet}
          onDong={() => setChiTiet(null)}
          dl={dl}
          coSan={coSan}
          tenMon={tenMon}
          mucTieuNgay={mucTieuNgay}
          ngay={ngay}
          bua={bua}
          onXong={xong}
        />
      )}
    </>
  )
}

function nhanKho(g: GoiY, tenMon: ReadonlyMap<string, string>): { chu: string; mau: string } | null {
  if (g.kieu === 'mon') return null
  const { thieu, dung } = g.trangThai
  if (thieu.length)
    return {
      chu: t.thieu(thieu.map((x) => (tenMon.get(x.monId) ?? x.monId).toLowerCase()).join(', ')),
      mau: 'bg-[#FCEFD6]',
    }
  const gap = dung.filter((x) => x.conNgay !== null && x.conNgay <= 1)
  if (gap.length)
    return {
      chu: t.dungDoSapHet(gap.map((x) => (tenMon.get(x.monId) ?? x.monId).toLowerCase()).join(', ')),
      mau: 'bg-brand-soft',
    }
  return { chu: t.duDo, mau: 'bg-brand-soft' }
}

function TheMon({ g, tenMon, onMo }: { g: GoiY; tenMon: ReadonlyMap<string, string>; onMo: () => void }) {
  const ten = g.kieu === 'mon' ? g.mon.ten : g.congThuc.ten
  const loai = g.kieu === 'tu_nau' || g.mon.khuVuc === 'tu_nau' ? t.cachAnLuaChon.tu_nau : t.cachAnLuaChon.an_ngoai
  const nhan = nhanKho(g, tenMon)
  return (
    <button
      type="button"
      onClick={onMo}
      aria-haspopup="dialog"
      className="flex h-full w-full flex-col gap-1.5 rounded-2xl bg-white p-4 text-left shadow-sm hover:shadow-md"
    >
      <span className="flex items-start gap-2">
        <span className="flex-1 font-semibold">
          {ten}
          {g.kieu === 'mon' && g.mon.laUocTinh && (
            <span className="ml-2 text-xs font-medium text-brand">{t.uocTinh}</span>
          )}
        </span>
        <span className="text-sm font-bold whitespace-nowrap">{so(g.dd.kcal)} kcal</span>
      </span>
      <span className="text-xs text-muted">
        {loai} · P {so(g.dd.proteinG)} g · C {so(g.dd.carbG)} g · F {so(g.dd.fatG)} g
      </span>
      {nhan && <span className={`self-start rounded-full px-2 py-0.5 text-xs ${nhan.mau}`}>{nhan.chu}</span>}
    </button>
  )
}

function HopChiTiet(props: {
  g: GoiY | null
  onDong: () => void
  dl: DuLieu
  coSan: ReadonlySet<string>
  tenMon: ReadonlyMap<string, string>
  mucTieuNgay: DinhDuong
  ngay: string
  bua: Bua
  onXong: (thongBao: string) => void
}) {
  const { g, dl, mucTieuNgay, ngay, bua } = props
  const [dangLam, setDangLam] = useState(false)
  const [loi, setLoi] = useState('')
  const tenBua = t.buaLuaChon[bua].ten.toLowerCase()

  const lam = async (viec: () => Promise<string>) => {
    setDangLam(true)
    setLoi('')
    try {
      props.onXong(await viec())
    } catch {
      setLoi(t.loiGhi)
    } finally {
      setDangLam(false)
    }
  }

  const an = (monId: string, ten: string) =>
    lam(async () => {
      await anMon(kho, monId, ngay, bua)
      return t.daGhi(ten, tenBua)
    })

  const nau = (ct: CongThuc) =>
    lam(async () => {
      return (await nauCongThuc(kho, ct, ngay, bua)) ? t.daNau(ct.ten, tenBua) : t.daNauChuaGhi(ct.ten)
    })

  const lenMon = (ct: CongThuc) =>
    lam(async () => {
      await kho.themThucDon({ ngay, bua, congThucId: ct.id, monId: null })
      const thucDon = await kho.thucDon()
      const ds = lapDanhSachDiCho(
        thucDon.filter((m) => m.ngay >= ngay),
        new Map(dl.congThuc.map((c) => [c.id, c])),
        dl.lo,
        props.coSan,
      )
      return t.daLenMon(ct.ten, ds.canMua.length)
    })

  if (!g) return null
  const ten = g.kieu === 'mon' ? g.mon.ten : g.congThuc.ten
  const conLaiSau = mucTieuNgay.kcal - dl.daAn.kcal - g.dd.kcal
  const tt = g.kieu === 'tu_nau' ? g.trangThai : null

  return (
    <Modal open onClose={props.onDong} title={ten}>
      <div className="flex items-end justify-between gap-3">
        <p>
          <span className="text-3xl font-bold">{so(g.dd.kcal)}</span> <span className="text-sm text-muted">kcal</span>
        </p>
        <p className="text-right text-sm text-muted">{t.phanTramNgay(so((g.dd.kcal / mucTieuNgay.kcal) * 100))}</p>
      </div>
      <div className="flex flex-col gap-2">
        <Thanh nhan="Protein" co={g.dd.proteinG} muc={mucTieuNgay.proteinG} mau="bg-brand" />
        <Thanh nhan="Carb" co={g.dd.carbG} muc={mucTieuNgay.carbG} mau="bg-carb" />
        <Thanh nhan="Fat" co={g.dd.fatG} muc={mucTieuNgay.fatG} mau="bg-fat" />
      </div>
      <p className="rounded-xl bg-cream px-3 py-2 text-sm">
        {conLaiSau >= 0 ? t.conLaiSau(so(conLaiSau)) : t.vuotSau(so(-conLaiSau))}
      </p>

      {g.kieu === 'tu_nau' && tt && (
        <>
          <div>
            <h3 className="text-sm font-semibold">{t.nguyenLieu(g.congThuc.soPhut)}</h3>
            <ul className="mt-1 flex flex-col gap-1 text-sm">
              {g.congThuc.nguyenLieu.map(({ monId, luong }) => {
                const thieu = tt.thieu.find((x) => x.monId === monId)
                const dung = tt.dung.find((x) => x.monId === monId)
                const trangThai = props.coSan.has(monId)
                  ? t.luonCo
                  : thieu
                    ? t.conThieu(thieu.luong)
                    : dung?.conNgay != null
                      ? t.trongKho(dung.conNgay)
                      : ''
                return (
                  <li key={monId} className="flex justify-between gap-2">
                    <span>
                      {props.tenMon.get(monId) ?? monId}
                      {luong > 0 && <span className="text-muted"> × {so(luong)}</span>}
                    </span>
                    <span className={thieu ? 'text-red-700' : 'text-muted'}>{trangThai}</span>
                  </li>
                )
              })}
            </ul>
          </div>
          {g.congThuc.cacBuoc.length > 0 && (
            <ol className="list-decimal pl-5 text-sm">
              {g.congThuc.cacBuoc.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ol>
          )}
        </>
      )}

      {loi && (
        <p role="alert" className="text-sm text-red-700">
          {loi}
        </p>
      )}
      <div className="flex flex-col gap-2">
        {g.kieu === 'mon' ? (
          <button
            type="button"
            disabled={dangLam}
            onClick={() => an(g.mon.id, g.mon.ten)}
            className="rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
          >
            {t.anMonNay(tenBua)}
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={dangLam}
              onClick={() => nau(g.congThuc)}
              className="rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
            >
              {tt && tt.thieu.length ? t.nauDuThieu : t.nauMonNay}
            </button>
            <button
              type="button"
              disabled={dangLam}
              onClick={() => lenMon(g.congThuc)}
              className="rounded-xl border border-brand px-4 py-2.5 font-semibold text-brand hover:bg-brand-soft disabled:opacity-60"
            >
              {t.themDiCho}
            </button>
          </>
        )}
      </div>
      <EstimateNote />
    </Modal>
  )
}

function Thanh(props: { nhan: string; co: number; muc: number; mau: string }) {
  const phan = props.muc > 0 ? Math.min(props.co / props.muc, 1) : 0
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span className="font-semibold">{props.nhan}</span>
        <span className="text-muted">
          {so(props.co)} / {so(props.muc)} g
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#EEEDE6]">
        <div className={`h-full rounded-full ${props.mau}`} style={{ width: `${phan * 100}%` }} />
      </div>
    </div>
  )
}

/**
 * Nhóm chip chọn nhiều. Chip đầu (tatCa) là "không chọn gì".
 * thuTu: hiện số 1, 2, 3 theo thứ tự bấm (dùng cho sắp xếp ưu tiên).
 */
function NhomChip<T extends string>(props: {
  nhan: string
  tatCa: string
  giaTri: readonly T[]
  luaChon: Record<T, string>
  onDoi: (v: T[]) => void
  thuTu?: boolean
}) {
  const chip = (dangChon: boolean) =>
    `flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${
      dangChon ? 'border-brand bg-brand text-white' : 'border-line hover:bg-cream'
    }`
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{props.nhan}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => props.onDoi([])}
          aria-pressed={!props.giaTri.length}
          className={chip(!props.giaTri.length)}
        >
          {props.tatCa}
        </button>
        {(Object.entries(props.luaChon) as [T, string][]).map(([k, nhan]) => {
          const viTri = props.giaTri.indexOf(k)
          return (
            <button
              key={k}
              type="button"
              onClick={() => props.onDoi(viTri < 0 ? [...props.giaTri, k] : props.giaTri.filter((x) => x !== k))}
              aria-pressed={viTri >= 0}
              className={chip(viTri >= 0)}
            >
              {props.thuTu && viTri >= 0 && (
                <span className="flex size-4 items-center justify-center rounded-full bg-white text-[10px] font-bold text-brand">
                  {viTri + 1}
                </span>
              )}
              {nhan}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
