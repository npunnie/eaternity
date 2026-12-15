// AI GIẢ: không gửi ảnh đi đâu. Chọn 2 món mẫu theo kích thước ảnh (cùng ảnh ra cùng kết quả)
// và thêm 1 món lạ có số ước tính, để thử đủ các trường hợp trên giao diện.

import { kiemTraCongThucAI } from '../lib/timCongThuc'
import { vietHoaDau } from '../lib/ghiBangChu'
import type { DinhDuong, MonAn } from '../types'
import type { AI } from './ai'
import { monMau } from './monMau'
import { boDau } from './ngay'

// Bảng số thô cho AI giả của ô "Mình đã ăn gì?". Chỉ để thử giao diện, CHƯA kiểm nguồn.
// Thứ tự quan trọng: từ khóa cụ thể đứng trước ("trung chien" trước "trung").
const UOC_TINH_GIA: [string, string, DinhDuong][] = [
  ['trung chien', '1 quả', { kcal: 90, proteinG: 6, carbG: 1, fatG: 7 }],
  ['op la', '1 quả', { kcal: 90, proteinG: 6, carbG: 1, fatG: 7 }],
  ['trung', '1 quả', { kcal: 75, proteinG: 6, carbG: 1, fatG: 5 }],
  ['com', '1 chén', { kcal: 200, proteinG: 4, carbG: 44, fatG: 0 }],
  ['banh mi', '1 ổ', { kcal: 280, proteinG: 9, carbG: 52, fatG: 4 }],
  ['tra sua', '1 ly', { kcal: 350, proteinG: 3, carbG: 60, fatG: 10 }],
  ['sua', '1 hộp', { kcal: 110, proteinG: 6, carbG: 10, fatG: 5 }],
  ['ca phe', '1 ly', { kcal: 120, proteinG: 2, carbG: 20, fatG: 4 }],
  ['chuoi', '1 quả', { kcal: 100, proteinG: 1, carbG: 25, fatG: 0 }],
]
const MON_LA: DinhDuong = { kcal: 300, proteinG: 12, carbG: 40, fatG: 10 }

type Tuy = { mon?: MonAn[]; choMs?: number }

export function taoAIGia({ mon = monMau, choMs = 1200 }: Tuy = {}): AI {
  const cho = () => new Promise((r) => setTimeout(r, choMs))
  return {
    laGia: true,
    async docMenu(anh) {
      await cho()
      const monAn = mon.filter((m) => m.loai === 'mon_an')
      if (monAn.length < 3) return { ok: false, thongBao: 'AI chưa có danh sách món để so.' }
      const i = anh.size % monAn.length
      const lay = (k: number) => monAn[(i + k) % monAn.length]
      return {
        ok: true,
        duLieu: [
          { tenTrenMenu: lay(0).ten, gia: 35000, monId: lay(0).id, doTuTin: 0.9, uocTinh: null },
          { tenTrenMenu: lay(1).ten, gia: 40000, monId: lay(1).id, doTuTin: 0.8, uocTinh: null },
          { tenTrenMenu: lay(2).ten, gia: null, monId: lay(2).id, doTuTin: 0.7, uocTinh: null },
          {
            tenTrenMenu: 'Cơm gà xối mỡ',
            gia: 45000,
            monId: null,
            doTuTin: 0.6,
            uocTinh: { kcal: 720, proteinG: 32, carbG: 75, fatG: 32 },
          },
        ],
      }
    },
    async quetKho(anh) {
      await cho()
      const nl = mon.filter((m) => m.loai === 'nguyen_lieu' && m.nhom !== 'co_san')
      if (nl.length < 3) return { ok: false, thongBao: 'AI chưa có danh sách nguyên liệu để so.' }
      const i = anh.size % nl.length
      const lay = (k: number) => nl[(i + k) % nl.length]
      return {
        ok: true,
        duLieu: {
          dong: [
            { tenGoc: lay(0).ten, monId: lay(0).id, soLuong: 2, doTuTin: 0.9, canhBao: false },
            { tenGoc: lay(1).ten, monId: lay(1).id, soLuong: 3, doTuTin: 0.75, canhBao: false },
            { tenGoc: lay(2).ten, monId: lay(2).id, soLuong: 1.5, doTuTin: 0.45, canhBao: true },
          ],
          khongKhop: ['Nước ngọt 330 ml'],
        },
      }
    },
    async nhanDienMon(anh) {
      await cho()
      const monAn = mon.filter((m) => m.loai === 'mon_an')
      if (monAn.length < 2) return { ok: false, thongBao: 'AI chưa có danh sách món để so.' }
      const i = anh.size % monAn.length
      const a = monAn[i]
      const b = monAn[(i + 1) % monAn.length]
      return {
        ok: true,
        duLieu: [
          { ten: a.ten, monId: a.id, doTuTin: 0.82, uocTinh: null },
          { ten: b.ten, monId: b.id, doTuTin: 0.41, uocTinh: null },
          { ten: 'Bánh xèo', monId: null, doTuTin: 0.23, uocTinh: { kcal: 400, proteinG: 12, carbG: 40, fatG: 22 } },
        ],
      }
    },
    async uocTinh(cacPhan) {
      await cho()
      return {
        ok: true,
        duLieu: cacPhan.map(({ ten, donVi }) => {
          const k = boDau(ten)
          const thay = UOC_TINH_GIA.find(([tu]) => k.includes(tu))
          return {
            ten: vietHoaDau(ten),
            khauPhan: donVi ? `1 ${donVi}` : (thay?.[1] ?? '1 phần'),
            dinhDuong: thay?.[2] ?? MON_LA,
          }
        }),
      }
    },
    async uocTinhWhatIf(cau) {
      await cho()
      return {
        ok: true,
        duLieu: {
          monCu: cau.trim() || 'Trà sữa',
          monMoi: 'Trà không đường',
          soLanMoiTuan: 5,
          uocTinhMonCu: {
            ten: 'Trà sữa',
            khauPhan: '1 ly',
            dinhDuong: { kcal: 350, proteinG: 3, carbG: 60, fatG: 10 },
          },
          uocTinhMonMoi: {
            ten: 'Trà không đường',
            khauPhan: '1 ly',
            dinhDuong: { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 },
          },
        },
      }
    },
    async goiYLoc(cau, bua) {
      await cho()
      const k = boDau(cau)
      const dangMon = k.includes('nuoc') || k.includes('bun') || k.includes('pho') ? (['nuoc'] as const) : []
      return {
        ok: true,
        duLieu: {
          dangMon: [...dangMon],
          phongCach: k.includes('chay') ? 'chay' : null,
          dinhDuong: k.includes('dam') ? ['dam'] : [],
          sapXep: [],
          tuKho: k.includes('tu') || k.includes('kho'),
          tim: null,
          hieuLa: `Gợi ý giả lập cho bữa ${bua}.`,
          tuChoi: null,
        },
      }
    },
    async timCongThuc(v) {
      await cho()
      const raw = {
        loi_nhan: 'Công thức giả lập để thử giao diện.',
        cong_thuc: [
          {
            ten: `Trứng chiên ${v.cau.split(/[,+]/)[0].trim().toLowerCase()}`,
            so_phut: 15,
            kcal: 420,
            protein_g: 18,
            carb_g: 45,
            fat_g: 18,
            nguyen_lieu: [
              { ten: 'Trứng gà', dinh_luong: '2 quả (100 g)', gam: 100 },
              { ten: 'Cơm trắng', dinh_luong: '1 chén (150 g)', gam: 150 },
              { ten: v.cau.split(/[,+]/)[0].trim() || 'Rau', dinh_luong: '1 nắm (80 g)', gam: 80 },
            ],
            cac_buoc: ['Đánh trứng với chút nước mắm', 'Xào sơ nguyên liệu', 'Đổ trứng vào, chiên vàng hai mặt'],
          },
        ],
        tu_choi: null,
      }
      const kq = kiemTraCongThucAI(raw, v.bangMon)
      return kq ? { ok: true, duLieu: kq } : { ok: false, thongBao: 'Giả lập lỗi.' }
    },
  }
}
