import { useEffect, useState } from 'react'
import { homNay, kho } from '../data'
import { vi } from '../i18n/vi'
import {
  bayNgay,
  deXuat,
  khoangNgay,
  nhanCot,
  soTuanToiDa,
  thongKe,
  vuotMucTieu,
  type NgayKcal,
} from '../lib/calo7Ngay'
import { congNgay, tongDinhDuong } from '../lib/nhatKy'
import { tinhMucTieu } from '../lib/nutrition'
import type { Ngay } from '../types'
import { EstimateNote } from './EstimateNote'
import { Modal } from './Modal'

const t = vi.pages.nhatKy.calo7
const so = (n: number) => n.toLocaleString('vi-VN')
const coDau = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + so(Math.abs(n))

/** Đọc kcal từng ngày qua `kho` (một lần đọc mỗi ngày, không cần B thêm hàm mới). */
async function docKcal(cacNgay: readonly Ngay[], hom: Ngay): Promise<NgayKcal[]> {
  return Promise.all(
    cacNgay.map(async (ngay) =>
      ngay > hom ? { ngay, kcal: null } : { ngay, kcal: tongDinhDuong(await kho.nhatKyTheoNgay(ngay)).kcal },
    ),
  )
}

/** Cuối Nhật ký: biểu đồ 7 ngày gần nhất, bấm "Xem chi tiết" để tua lại và xem đề xuất. `lanTai` đổi thì đọc lại. */
export function TheCalo7Ngay({ lanTai }: { lanTai: number }) {
  const hom = homNay()
  const [ds, setDs] = useState<NgayKcal[] | null>(null)
  const [mucTieu, setMucTieu] = useState<number | null>(null)
  const [mo, setMo] = useState(false)
  const [loi, setLoi] = useState(false)

  useEffect(() => {
    let huy = false
    Promise.all([docKcal(bayNgay(hom), hom), kho.docHoSo()])
      .then(([kq, hoSo]) => {
        if (huy) return
        setDs(kq)
        setMucTieu(hoSo ? tinhMucTieu(hoSo).mucTieu.kcal : null)
        setLoi(false)
      })
      .catch(() => !huy && setLoi(true))
    return () => {
      huy = true
    }
  }, [hom, lanTai])

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm lg:p-5">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 font-bold">{t.tieuDe}</h2>
        <button
          type="button"
          onClick={() => setMo(true)}
          aria-haspopup="dialog"
          className="rounded-full border border-brand px-3 py-1.5 text-sm font-semibold text-brand hover:bg-brand-soft"
        >
          {t.xemChiTiet}
        </button>
      </div>
      {loi && <p className="mt-3 text-sm text-red-700">{vi.pages.nhatKy.loiTai}</p>}
      {!loi && !ds && <p className="mt-3 text-sm text-muted">{vi.pages.nhatKy.dangTai}</p>}
      {ds && <BieuDo ds={ds} hom={hom} mucTieu={mucTieu} cao="h-28" />}
      <HopChiTiet mo={mo} onDong={() => setMo(false)} hom={hom} mucTieu={mucTieu} lanTai={lanTai} />
    </section>
  )
}

function HopChiTiet(props: { mo: boolean; onDong: () => void; hom: Ngay; mucTieu: number | null; lanTai: number }) {
  const { hom, mucTieu } = props
  const [lui, setLui] = useState(0) // 0 = 7 ngày gần nhất, 1 = 7 ngày trước đó…
  const [ds, setDs] = useState<NgayKcal[] | null>(null)
  const [truoc, setTruoc] = useState<NgayKcal[] | null>(null)
  const denNgay = congNgay(hom, -7 * lui)
  const cacNgay = bayNgay(denNgay)
  const tua = (buoc: number) => {
    setDs(null)
    setLui((n) => n + buoc)
  }

  useEffect(() => {
    if (!props.mo) return
    let huy = false
    Promise.all([docKcal(bayNgay(denNgay), hom), docKcal(bayNgay(congNgay(denNgay, -7)), hom)])
      .then(([a, b]) => !huy && (setDs(a), setTruoc(b)))
      .catch(() => !huy && setDs([]))
    return () => {
      huy = true
    }
  }, [props.mo, denNgay, hom, props.lanTai])

  const tk = ds && thongKe(ds, hom)
  const tkTruoc = truoc && thongKe(truoc, hom)
  const lech = tk?.trungBinh != null && mucTieu ? tk.trungBinh - mucTieu : null
  const chiSo: [string, string][] = tk
    ? [
        [t.trungBinh, tk.trungBinh === null ? '–' : `${so(tk.trungBinh)} kcal`],
        [t.soVoiMucTieu, lech === null ? '–' : `${coDau(lech)} kcal`],
        [t.ngayDaGhi, `${tk.soNgayGhi}/${tk.soNgayDaToi}`],
        [
          t.soVoiTruoc,
          tk.trungBinh === null || tkTruoc?.trungBinh == null ? '–' : `${coDau(tk.trungBinh - tkTruoc.trungBinh)} kcal`,
        ],
      ]
    : []

  return (
    <Modal
      open={props.mo}
      onClose={() => {
        setLui(0)
        setDs(null)
        props.onDong()
      }}
      title={t.tieuDe}
    >
      <div className="flex items-center gap-2">
        <NutTua nhan={t.truoc} onClick={() => tua(1)} tat={lui >= soTuanToiDa}>
          ‹
        </NutTua>
        <p className="flex-1 text-center text-sm font-semibold" aria-live="polite">
          {lui === 0 ? `${t.ganNhat} · ` : ''}
          {khoangNgay(cacNgay)}
        </p>
        <NutTua nhan={t.sau} onClick={() => tua(-1)} tat={lui === 0}>
          ›
        </NutTua>
      </div>
      {!ds ? (
        <p className="text-sm text-muted">{vi.pages.nhatKy.dangTai}</p>
      ) : (
        <>
          <BieuDo ds={ds} hom={hom} mucTieu={mucTieu} cao="h-36" coDuongMucTieu />
          <dl className="grid grid-cols-2 gap-2">
            {chiSo.map(([k, v]) => (
              <div key={k} className="rounded-xl bg-cream px-3 py-2">
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="font-bold">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="rounded-xl bg-brand-soft px-3 py-2.5 text-sm">
            <p className="font-semibold">{t.deXuat}</p>
            <p className="mt-1">{deXuat(tk?.trungBinh ?? null, mucTieu)}</p>
          </div>
        </>
      )}
      <EstimateNote />
    </Modal>
  )
}

function BieuDo(props: { ds: NgayKcal[]; hom: Ngay; mucTieu: number | null; cao: string; coDuongMucTieu?: boolean }) {
  const { ds, hom, mucTieu } = props
  const max = Math.max((mucTieu ?? 0) * 1.3, ...ds.map((x) => x.kcal ?? 0), 1)
  return (
    <div className="mt-3">
      <div className={`relative flex items-end gap-1.5 border-b border-line pt-4 ${props.cao}`}>
        {props.coDuongMucTieu && mucTieu && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 border-t-2 border-dashed border-brand opacity-50"
            style={{ bottom: `${(mucTieu / max) * 100}%` }}
          />
        )}
        {ds.map((x) => (
          <div
            key={x.ngay}
            role="img"
            aria-label={`${nhanCot(x.ngay, hom)}: ${x.kcal === null ? t.chuaToi : x.kcal ? `${so(x.kcal)} kcal` : t.khongGhi}`}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
          >
            <div
              className={`relative w-full max-w-9 rounded-t-md ${vuotMucTieu(x.kcal, mucTieu) ? 'bg-fat' : 'bg-nutri'}`}
              style={{ height: x.kcal ? `${Math.max(4, (x.kcal / max) * 100)}%` : '0%' }}
            >
              <span className="absolute bottom-full left-1/2 mb-0.5 -translate-x-1/2 text-[10px] whitespace-nowrap text-muted">
                {x.kcal === null ? '' : x.kcal ? so(x.kcal) : '–'}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5">
        {ds.map((x) => (
          <span
            key={x.ngay}
            className={`min-w-0 flex-1 text-center text-xs ${x.ngay === hom ? 'font-bold' : 'text-muted'}`}
          >
            {nhanCot(x.ngay, hom)}
          </span>
        ))}
      </div>
      {props.coDuongMucTieu && (
        <p className="mt-2 flex justify-center gap-4 text-xs text-muted">
          {mucTieu && (
            <span>
              <span className="mr-1 inline-block w-4 border-t-2 border-dashed border-brand align-middle" />
              {t.mucTieu(so(mucTieu))}
            </span>
          )}
          <span>
            <span className="mr-1 inline-block size-2 rounded-sm bg-fat" />
            {t.vuot}
          </span>
        </p>
      )}
    </div>
  )
}

function NutTua(props: { nhan: string; onClick: () => void; tat: boolean; children: string }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.tat}
      aria-label={props.nhan}
      title={props.nhan}
      className="flex size-10 items-center justify-center rounded-xl border border-line text-lg text-brand hover:bg-cream disabled:opacity-30"
    >
      {props.children}
    </button>
  )
}
