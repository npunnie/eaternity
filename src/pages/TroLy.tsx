import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { BangNguyenLieu } from '../components/BangNguyenLieu'
import { buaGiaoDien } from '../components/BuaGiaoDien'
import { EstimateNote } from '../components/EstimateNote'
import { homNay, kho } from '../data'
import { ngayCua } from '../data/ngay'
import { anMon, nauCongThuc } from '../data/hanhDong'
import { goiTroLy, tomTatTraLoi, troLyLaGia } from '../data/troLy'
import { vi } from '../i18n/vi'
import { baoDaGhi, baoDaGhiDong } from '../lib/suKien'
import { tapLuonCo } from '../lib/thietBi'
import { tongDinhDuong } from '../lib/nhatKy'
import { tinhMucTieu } from '../lib/nutrition'
import {
  boLocTheoMon,
  canHoiTruoc,
  cauTraLoi,
  traLoiHoiTruoc,
  duongDanBoLoc,
  taoBoiCanh,
  tongThucDon,
  troLyGia,
  ungVienChoBua,
  noiHomNay,
  type DauVaoBoiCanh,
  type CauHoi,
  type MonTrongThucDon,
  type PhanMam,
  type TinNhan,
  type TraLoiTroLy,
} from '../lib/troLy'
import type { Bua, CongThuc, Ngay, DinhDuong, HoSo, LoKho, MonAn, NhatKyCoMon } from '../types'

const t = vi.pages.troLy
const tenBua = vi.pages.goiYMon.buaLuaChon
const so = (n: number) => Math.round(n).toLocaleString('vi-VN')
const mucTieuTam: DinhDuong = { kcal: 2000, proteinG: 60, carbG: 260, fatG: 65 }

type DuLieu = { mon: MonAn[]; congThuc: CongThuc[]; lo: LoKho[]; hoSo: HoSo | null; nk: NhatKyCoMon[] }
type Dong =
  | { vai: 'nguoi'; noiDung: string }
  | { vai: 'tro_ly'; traLoi: TraLoiTroLy; daLam: Partial<Record<Bua, string>>; daTraLoi?: boolean; ngayMai?: boolean }

export function TroLy() {
  const ngay = homNay()
  const [dl, setDl] = useState<DuLieu | null>(null)
  const [loi, setLoi] = useState('')
  const [lanTai, setLanTai] = useState(0)
  const [dong, setDong] = useState<Dong[]>([])
  const [cau, setCau] = useState('')
  const [dangGui, setDangGui] = useState(false)
  const [meo, setMeo] = useState(false)
  const cuoi = useRef<HTMLDivElement>(null)
  const [gio] = useState(() => new Date().getHours())
  // Câu gốc của người dùng (không phải tin trả lời trắc nghiệm): giữ bữa được hỏi, "cân cả ngày" khi gửi câu trả lời.
  const cauGoc = useRef('')
  // Gửi lỗi: giữ câu vừa gửi để bấm "Thử lại".
  const [guiLai, setGuiLai] = useState('')
  const [laTraLoiLai, setLaTraLoiLai] = useState(false)

  useEffect(() => {
    let huy = false
    Promise.all([kho.danhSachMon(), kho.danhSachCongThuc(), kho.danhSachLo(), kho.docHoSo(), kho.nhatKyTheoNgay(ngay)])
      .then(([mon, congThuc, lo, hoSo, nk]) => !huy && (setDl({ mon, congThuc, lo, hoSo, nk }), setLoi('')))
      .catch(() => !huy && setLoi(t.loiTai))
    return () => {
      huy = true
    }
  }, [ngay, lanTai])

  useEffect(() => {
    cuoi.current?.scrollIntoView?.({ block: 'end' })
  }, [dong, dangGui])

  const dauVao = useMemo<DauVaoBoiCanh | null>(() => {
    if (!dl) return null
    return {
      ngay,
      gio,
      monAn: dl.mon,
      congThuc: dl.congThuc,
      lo: dl.lo,
      coSan: tapLuonCo(dl.mon),
      mucTieuNgay: dl.hoSo ? tinhMucTieu(dl.hoSo).mucTieu : mucTieuTam,
      daAn: tongDinhDuong(dl.nk),
      monDaAn: dl.nk.map((n) => ({ bua: n.bua, ten: n.mon.ten })),
      cheDoAn: dl.hoSo?.cheDoAn ?? 'binh_thuong',
      hoSo: dl.hoSo,
    }
  }, [dl, ngay, gio])
  const boiCanh = useMemo(() => (dauVao ? taoBoiCanh(dauVao) : null), [dauVao])

  const gui = async (noiDung: string, laTraLoi = false) => {
    const q = noiDung.trim()
    if (!q || !dauVao || dangGui) return
    if (!laTraLoi) cauGoc.current = q
    // Bối cảnh theo câu vừa gõ: bữa được hỏi và món khớp loại món ("bún") có trong ứng viên.
    const truocMai = dong.findLast((d) => d.vai === 'tro_ly')
    const ngayMai = truocMai?.vai === 'tro_ly' && !!truocMai.ngayMai && !noiHomNay(q)
    const moiTinh = taoBoiCanh({ ...dauVao, cau: cauGoc.current, ngayMai })
    // Giữ món của thực đơn lượt trước trong ứng viên, để AI đổi một bữa mà vẫn giữ được các bữa khác.
    const daChon = dong.flatMap((d) => (d.vai === 'tro_ly' ? d.traLoi.thucDon.map((m) => m.ungVien) : []))
    const ids = new Set(moiTinh.ungVien.map((u) => u.id))
    // App quyết định khi nào phải hỏi trắc nghiệm trước, không để AI tự quyết.
    const daHoi = dong.some((d) => d.vai === 'tro_ly' && d.traLoi.cauHoi.length > 0)
    const hoiTruoc = canHoiTruoc(cauGoc.current, moiTinh, daHoi, laTraLoi)
    const boiCanhCau = { ...moiTinh, hoiTruoc, ungVien: [...moiTinh.ungVien, ...daChon.filter((u) => !ids.has(u.id) && ids.add(u.id))] }
    // Gửi câu trả lời: khóa thẻ câu hỏi đã trả lời.
    const truoc = laTraLoi ? dong.map((d) => (d.vai === 'tro_ly' && d.traLoi.cauHoi.length ? { ...d, daTraLoi: true } : d)) : dong
    const moi: Dong[] = [...truoc, { vai: 'nguoi', noiDung: q }]
    setDong(moi)
    setCau('')
    setDangGui(true)
    setLoi('')
    setGuiLai('')
    const lichSu: TinNhan[] = moi.map((d) =>
      d.vai === 'nguoi' ? d : { vai: 'tro_ly', noiDung: tomTatTraLoi(d.traLoi) },
    )
    // Hỏi trước: app tự đặt câu hỏi, hiện ngay, không gọi AI (nhanh, lần nào cũng hỏi).
    const kq = hoiTruoc
      ? { ok: true as const, duLieu: traLoiHoiTruoc(boiCanhCau, cauGoc.current) }
      : troLyLaGia
      ? {
          ok: true as const,
          duLieu: troLyGia(boiCanhCau, (b) => ungVienChoBua(dauVao, b)),
        }
      : await goiTroLy(lichSu, boiCanhCau)
    setDangGui(false)
    if (kq.ok) setDong([...moi, { vai: 'tro_ly', traLoi: kq.duLieu, daLam: {}, ngayMai: boiCanhCau.keHoach === 'ngay_mai' }])
    else {
      setLoi(kq.thongBao.startsWith('AI đang bận') ? t.aiBan : kq.thongBao)
      setGuiLai(q)
      setLaTraLoiLai(laTraLoi)
      setDong(truoc)
    }
  }

  const guiForm = (e: FormEvent) => {
    e.preventDefault()
    void gui(cau)
  }

  /** Món trong mâm chưa có trong bảng món: lưu thành món ước tính để ghi được Nhật ký, thực đơn. */
  const monCuaPhan = async (p: PhanMam) =>
    p.monId ??
    (
      await kho.luuMonUocTinh({
        ten: p.ten,
        loai: 'mon_an',
        khauPhan: '1 phần',
        khauPhanG: null,
        khuVuc: 'tu_nau',
        nguyenLieu: [],
        nhan: [],
        nguon: t.nguonMam,
        kcal: p.kcal,
        proteinG: p.proteinG,
        carbG: 0,
        fatG: p.fatG,
      })
    ).id

  const lam = async (i: number, m: MonTrongThucDon, viec: 'an' | 'len', ngayMai = false) => {
    if (!dl) return
    const id = m.ungVien.id.slice(2)
    const ngayLam: Ngay = ngayMai ? ngayCua(new Date(Date.now() + 86_400_000)) : ngay
    try {
      let bao: string
      if (m.ungVien.mam) {
        const ids: string[] = []
        for (const p of m.ungVien.mam) {
          const monId = await monCuaPhan(p)
          if (viec === 'len') await kho.themThucDon({ ngay: ngayLam, bua: m.bua, congThucId: null, monId })
          else
            ids.push(
              (await kho.themNhatKy({ ngay, bua: m.bua, monId, soKhauPhan: 1, cachNhap: p.uocTinh ? 'uoc_tinh' : 'tay' })).id,
            )
        }
        if (viec === 'an')
          baoDaGhi({
            nhan: vi.khung.daGhi(m.ungVien.ten),
            lam: async () => {
              for (const x of ids) await kho.xoaNhatKy(x)
            },
          })
        bao = viec === 'len' ? (ngayMai ? t.daLenMai : t.daLen) : t.daAn
      } else if (viec === 'len') {
        await kho.themThucDon({
          ngay: ngayLam,
          bua: m.bua,
          ...(m.ungVien.id.startsWith('c:') ? { congThucId: id, monId: null } : { congThucId: null, monId: id }),
        })
        bao = ngayMai ? t.daLenMai : t.daLen
        if (m.ungVien.thieuTen?.length) bao += ` ${t.vaoDiCho(m.ungVien.thieuTen.join(', ').toLowerCase())}`
      } else if (m.ungVien.id.startsWith('c:')) {
        const ct = dl.congThuc.find((c) => c.id === id)
        if (!ct) return
        await nauCongThuc(kho, ct, ngay, m.bua)
        bao = t.daNau
      } else {
        const d = await anMon(kho, id, ngay, m.bua)
        baoDaGhiDong(vi.khung.daGhi(m.ungVien.ten), [d.id], (id) => kho.xoaNhatKy(id))
        bao = t.daAn
      }
      setDong((ds) =>
        ds.map((d, j) => (j === i && d.vai === 'tro_ly' ? { ...d, daLam: { ...d.daLam, [m.bua]: bao } } : d)),
      )
      setLanTai((n) => n + 1)
    } catch {
      setLoi(t.loiGhi)
    }
  }

  const monTheoId = useMemo(() => new Map((dl?.mon ?? []).map((m) => [m.id, m])), [dl])
  /** Nguyên liệu và định lượng của món tự nấu, so với Kho. */
  const nguyenLieuCua = (m: MonTrongThucDon) => {
    const ct = m.ungVien.id.startsWith('c:') ? dl?.congThuc.find((c) => c.id === m.ungVien.id.slice(2)) : undefined
    if (!ct || !dl) return null
    return (
      <BangNguyenLieu nho nguyenLieu={ct.nguyenLieu} monTheoId={monTheoId} lo={dl.lo} coSan={tapLuonCo(dl.mon)} ngay={ngay} />
    )
  }

  const goiYDau = boiCanh?.buaConLai.length ? t.goiYDau : [t.hoiConLai]

  return (
    <>
      <div className="flex items-start justify-between gap-2 lg:max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold lg:text-3xl">{t.title}</h1>
          {troLyLaGia && <p className="mt-1 text-xs font-semibold text-amber-700">{t.gia}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
        {dong.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setDong([])
              setCau('')
              setGuiLai('')
              cauGoc.current = ''
            }}
            disabled={dangGui}
            className="rounded-full border border-line bg-white px-3 py-1.5 text-sm font-semibold hover:bg-cream disabled:opacity-50"
          >
            {t.batDauLai}
          </button>
        )}
        <button
          type="button"
          onClick={() => setMeo((x) => !x)}
          aria-expanded={meo}
          aria-label={t.meo}
          title={t.meo}
          className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-white hover:bg-cream"
        >
          💡
        </button>
        </div>
      </div>
      {meo && (
        <ul className="list-disc rounded-xl bg-white px-6 py-3 text-sm lg:max-w-3xl">
          {t.meoNoiDung.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      <section
        role="log"
        aria-live="polite"
        aria-label={t.title}
        className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm lg:max-w-3xl lg:p-5"
      >
        <p className="self-start rounded-2xl bg-[#EEF5FA] px-3 py-2 text-sm">
          {boiCanh
            ? t.chao(so(Math.max(boiCanh.conLai.kcal, 0)), so(Math.max(boiCanh.conLai.protein_g, 0)))
            : loi || t.dangTai}
        </p>

        {dong.map((d, i) =>
          d.vai === 'nguoi' ? (
            <p key={i} className="max-w-[85%] self-end whitespace-pre-line rounded-2xl bg-brand px-3 py-2 text-sm text-white">
              {d.noiDung}
            </p>
          ) : (
            <TraLoi
              key={i}
              traLoi={d.traLoi}
              daLam={d.daLam}
              daTraLoi={!!d.daTraLoi || dangGui}
              onTraLoi={(nd) => void gui(nd, true)}
              ngayMai={!!d.ngayMai}
              nguyenLieu={nguyenLieuCua}
              onLam={(m, v) => void lam(i, m, v, !!d.ngayMai)}
              onHoi={(q) => void gui(q)}
            />
          ),
        )}
        {dangGui && (
          <p className="self-start rounded-2xl bg-[#EEF5FA] px-3 py-2 text-sm text-[#235673]">{t.dangNghi}</p>
        )}
        {loi && dl && (
          <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-red-700">
            <span>{loi}</span>
            {guiLai && !dangGui && (
              <button
                type="button"
                onClick={() => void gui(guiLai, laTraLoiLai)}
                className="rounded-lg border border-line px-3 py-1 text-xs font-semibold text-ink hover:border-brand"
              >
                {t.thuLai}
              </button>
            )}
          </div>
        )}
        <div ref={cuoi} />

        {!dong.length && boiCanh && (
          <div className="flex flex-wrap gap-2">
            {goiYDau.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void gui(q)}
                className="rounded-full border border-line px-3 py-1.5 text-sm font-medium hover:border-brand"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={guiForm} className="flex gap-2">
          <input
            type="text"
            aria-label={t.nhan}
            autoComplete="off"
            value={cau}
            placeholder={t.nhan}
            onChange={(e) => setCau(e.target.value)}
            maxLength={500}
            className="min-w-0 flex-1 rounded-xl border border-line bg-cream px-3 py-2.5 outline-none focus:border-brand"
          />
          <button
            type="submit"
            disabled={dangGui || !cau.trim() || !boiCanh}
            aria-label={t.gui}
            className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
          >
            ➤
          </button>
        </form>
      </section>
      <EstimateNote />
    </>
  )
}

function TraLoi({
  traLoi,
  daLam,
  daTraLoi,
  ngayMai,
  nguyenLieu,
  onTraLoi,
  onLam,
  onHoi,
}: {
  traLoi: TraLoiTroLy
  daLam: Partial<Record<Bua, string>>
  daTraLoi: boolean
  ngayMai: boolean
  nguyenLieu: (m: MonTrongThucDon) => ReactNode
  onTraLoi: (noiDung: string) => void
  onLam: (m: MonTrongThucDon, viec: 'an' | 'len') => void
  onHoi: (q: string) => void
}) {
  const tong = tongThucDon(traLoi.thucDon)
  return (
    <div className="flex max-w-full flex-col gap-2 self-start rounded-2xl bg-[#EEF5FA] p-3 text-sm sm:max-w-[90%]">
      {traLoi.tuChoi ? <p>{traLoi.loiNhan || traLoi.tuChoi}</p> : traLoi.loiNhan && <p>{traLoi.loiNhan}</p>}
      {traLoi.cauHoi.length > 0 && <TracNghiem cauHoi={traLoi.cauHoi} khoa={daTraLoi} onGui={onTraLoi} />}

      {traLoi.thucDon.map((m) => (
        <div key={m.bua} className="flex flex-col gap-2 rounded-xl bg-white p-3">
          <div className="flex items-center gap-3">
            <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${buaGiaoDien[m.bua].mau}`}>
              {buaGiaoDien[m.bua].icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">
                {ngayMai && `${t.ngayMai} · `}
                {tenBua[m.bua].ten} · {m.ungVien.mam ? t.mamKho : m.ungVien.cach === 'tu_nau' ? t.tuNau : t.anNgoai}
              </p>
              {m.ungVien.mam ? (
                <ul className="flex flex-col">
                  {m.ungVien.mam.map((p) => (
                    <li key={p.ten} className="font-semibold">
                      {p.uocTinh && <span className="text-[#235673]">✦ </span>}
                      {p.ten}
                      <span className="text-xs font-normal text-muted">
                        {p.dinhLuong && ` · ${p.dinhLuong}`} · {so(p.kcal)} kcal
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="font-semibold">{m.ungVien.ten}</p>
              )}
              <p className="text-xs text-muted">
                {t.so(so(m.ungVien.kcal), so(m.ungVien.proteinG))}
                {m.lyDo && ` · ${m.lyDo}`}
              </p>
            </div>
          </div>
          {nguyenLieu(m) && (
            <details className="rounded-lg bg-cream px-3 py-2">
              <summary className="cursor-pointer text-xs font-semibold">{t.xemNguyenLieu}</summary>
              <div className="mt-2">{nguyenLieu(m)}</div>
            </details>
          )}
          {daLam[m.bua] ? (
            <p role="status" className="text-xs font-semibold text-brand">
              {daLam[m.bua]}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {!ngayMai && (
              <button
                type="button"
                onClick={() => onLam(m, 'an')}
                className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-strong"
              >
                {m.ungVien.id.startsWith('c:') ? t.nau : t.an}
              </button>
              )}
              <button
                type="button"
                onClick={() => onLam(m, 'len')}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:border-brand"
              >
                {t.lenMon}
              </button>
              {!m.ungVien.mam && (
              <Link
                to={duongDanBoLoc(boLocTheoMon(m))}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:border-brand"
              >
                {t.taoBoLoc}
              </Link>
              )}
            </div>
          )}
        </div>
      ))}
      {traLoi.thucDon.length > 1 && <p className="text-xs font-semibold">{t.tong(so(tong.kcal), so(tong.proteinG))}</p>}

      {traLoi.loiKhuyen.length > 0 && (
        <ul className="list-disc pl-5">
          {traLoi.loiKhuyen.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      )}
      {traLoi.boLoc && (
        <Link to={duongDanBoLoc(traLoi.boLoc)} className="self-start text-sm font-semibold text-brand underline">
          {t.moBoLoc}
        </Link>
      )}
      {traLoi.hoiLai.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {traLoi.hoiLai.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onHoi(q)}
              className="rounded-full border border-[#C7DEEC] bg-white px-3 py-1 text-xs font-medium text-[#235673] hover:border-[#2F6E95]"
            >
              {q}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Câu hỏi trắc nghiệm: bấm chọn (một hoặc nhiều), hoặc bấm "Khác" để tự gõ; gửi một lần cho cả nhóm câu. */
function TracNghiem({ cauHoi, khoa, onGui }: { cauHoi: CauHoi[]; khoa: boolean; onGui: (noiDung: string) => void }) {
  const [chon, setChon] = useState<string[][]>(() => cauHoi.map(() => []))
  const [khac, setKhac] = useState<(string | null)[]>(() => cauHoi.map(() => null))
  const bam = (i: number, x: string) =>
    setChon((ds) =>
      ds.map((c, j) =>
        j !== i ? c : cauHoi[i].nhieu ? (c.includes(x) ? c.filter((y) => y !== x) : [...c, x]) : c[0] === x ? [] : [x],
      ),
    )
  const bamKhac = (i: number) => {
    setKhac((ds) => ds.map((k, j) => (j === i ? (k === null ? '' : null) : k)))
    if (!cauHoi[i].nhieu) setChon((ds) => ds.map((c, j) => (j === i ? [] : c)))
  }
  const dapAn = cauHoi.map((_, i) => [...chon[i], ...(khac[i]?.trim() ? [khac[i]!.trim()] : [])])
  const coTraLoi = dapAn.some((d) => d.length)
  const chip = (bat: boolean) =>
    `rounded-full border px-3 py-1 text-xs font-medium disabled:opacity-60 ${
      bat ? 'border-brand bg-brand text-white' : 'border-[#C7DEEC] bg-white text-[#235673] hover:border-[#2F6E95]'
    }`
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (coTraLoi && !khoa) onGui(cauTraLoi(cauHoi, dapAn))
      }}
      className="flex flex-col gap-3 rounded-xl bg-white p-3"
    >
      {cauHoi.map((c, i) => (
        <fieldset key={c.hoi} disabled={khoa} className="flex flex-col gap-1.5">
          <legend className="mb-1.5 font-semibold">
            {i + 1}. {c.hoi}
            {c.nhieu && <span className="font-normal text-muted"> {t.chonNhieu}</span>}
          </legend>
          <div className="flex flex-wrap gap-2">
            {c.luaChon.map((x) => (
              <button
                key={x}
                type="button"
                aria-pressed={chon[i].includes(x)}
                onClick={() => bam(i, x)}
                className={chip(chon[i].includes(x))}
              >
                {x}
              </button>
            ))}
            <button type="button" aria-pressed={khac[i] !== null} onClick={() => bamKhac(i)} className={chip(khac[i] !== null)}>
              {t.khac}
            </button>
          </div>
          {khac[i] !== null && (
            <input
              type="text"
              aria-label={`${c.hoi} ${t.khac}`}
              autoFocus
              value={khac[i] ?? ''}
              maxLength={80}
              placeholder={t.tuGo}
              onChange={(e) => setKhac((ds) => ds.map((k, j) => (j === i ? e.target.value : k)))}
              className="rounded-lg border border-line bg-cream px-3 py-1.5 text-sm outline-none focus:border-brand"
            />
          )}
        </fieldset>
      ))}
      {!khoa && (
        <button
          type="submit"
          disabled={!coTraLoi}
          className="self-start rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
        >
          {t.guiTraLoi}
        </button>
      )}
    </form>
  )
}
