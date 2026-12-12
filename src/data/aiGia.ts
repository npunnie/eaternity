// AI GIẢ: không gửi ảnh đi đâu. Chọn 2 món mẫu theo kích thước ảnh (cùng ảnh ra cùng kết quả)
// và thêm 1 món lạ có số ước tính, để thử đủ các trường hợp trên giao diện.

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
  }
}
