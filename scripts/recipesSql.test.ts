import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { kiemTraRecipes, taoSqlRecipes } from './recipesSql.ts'

const foods = readFileSync('supabase/seed/foods.csv', 'utf8')
const tieuDe = 'ten_mon,nguyen_lieu,loai_dam,so_phut,cac_buoc\n'

describe('kiemTraRecipes', () => {
  it('dòng đúng: đọc nguyên liệu, lượng thập phân dấu phẩy, các bước', () => {
    const kq = kiemTraRecipes(
      tieuDe +
        'Cơm trứng chiên cà chua,"Trứng gà:2;Cà chua:1,5;Cơm trắng:1;Nước mắm:0",trung,15,Đập trứng | Chiên trứng | Xào cà chua\n',
      foods,
    )
    expect(kq.loi).toEqual([])
    expect(kq.congThuc[0]).toEqual({
      tenMon: 'Cơm trứng chiên cà chua',
      nguyenLieu: [
        { ten: 'Trứng gà', luong: 2 },
        { ten: 'Cà chua', luong: 1.5 },
        { ten: 'Cơm trắng', luong: 1 },
        { ten: 'Nước mắm', luong: 0 },
      ],
      loaiDam: 'trung',
      soPhut: 15,
      cacBuoc: ['Đập trứng', 'Chiên trứng', 'Xào cà chua'],
    })
  })
  it('báo lỗi theo dòng: tên món, nguyên liệu lạ, sai dạng, loại đạm, số phút, trùng món', () => {
    const kq = kiemTraRecipes(
      tieuDe +
        'Phở bò tái nạm,Thịt bò:1,bo,30,Nấu\n' +
        'Cơm trứng chiên cà chua,Trứng vịt:2;Cà chua,ga2,0,\n' +
        'Cơm trứng chiên cà chua,Trứng gà:2,trung,10,Chiên\n' +
        'Cơm trứng chiên cà chua,Trứng gà:2,trung,10,Chiên\n',
      foods,
    )
    expect(kq.loi.map((l) => [l.dong, l.loi])).toEqual([
      [2, 'Tên món không có trong bảng món (cần loai = mon_an, khu_vuc = tu_nau)'],
      [3, 'Nguyên liệu "Trứng vịt" không có trong bảng món'],
      [3, 'Nguyên liệu "Cà chua" sai dạng, cần Tên:lượng'],
      [3, 'Chưa có nguyên liệu'],
      [3, 'Cần ít nhất một nguyên liệu có lượng > 0'],
      [3, 'loai_dam phải là một trong: trung, ga, heo, bo, ca, tom, chay'],
      [3, 'so_phut phải là số nguyên từ 1 đến 240'],
      [3, 'cac_buoc cần 1–8 bước, ngăn bằng " | "'],
      [4, 'Món đã có ở dòng trên'],
      [5, 'Món đã có ở dòng trên'],
    ])
    expect(kq.congThuc).toHaveLength(0)
  })
  it('thiếu cột thì báo một lỗi', () => {
    expect(kiemTraRecipes('ten_mon,nguyen_lieu\n', foods).loi[0].loi).toContain('loai_dam')
  })
})

describe('taoSqlRecipes', () => {
  it('một giao dịch, cập nhật thay vì xóa, kiểm đủ nguyên liệu, thoát dấu nháy', () => {
    const sql = taoSqlRecipes([
      { tenMon: "Món 'thử'", nguyenLieu: [{ ten: 'Trứng gà', luong: 2 }], loaiDam: 'trung', soPhut: 10, cacBuoc: ["Chiên 'vàng'"] },
    ])
    expect(sql).toMatch(/^-- Tạo bằng/)
    expect(sql).toContain('begin;')
    expect(sql.trim().endsWith('commit;')).toBe(true)
    expect(sql).toContain("where ten_mon = 'Món ''thử''' and loai = 'mon_an'")
    expect(sql).toContain("array['Chiên ''vàng''']::text[]")
    expect(sql).toContain("('Trứng gà', 2::numeric)")
    expect(sql).toContain('if n <> 1 then raise exception')
    expect(sql).not.toMatch(/delete from public\.recipes\b/)
  })
})
