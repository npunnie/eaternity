// Việc 4 của A: tạo câu lệnh SQL nạp công thức nấu (Gói 7 của người phụ giúp) vào bảng recipes + recipe_ingredients.
// Đầu vào: tab Gói 7 tải về dạng CSV, cột ten_mon, nguyen_lieu, loai_dam, so_phut, cac_buoc.
// Số dinh dưỡng của công thức lấy từ dòng món cùng tên trong bảng foods (người phụ giúp không ghi kcal).
// Chạy lại được nhiều lần: công thức trùng tên (nguon = 'nhom') thì cập nhật, không xóa, nên thực đơn đã lên vẫn giữ.
import { docCsv } from './kiemTraFoods.ts'

export const COT_RECIPES = ['ten_mon', 'nguyen_lieu', 'loai_dam', 'so_phut', 'cac_buoc'] as const
export const LOAI_DAM = ['trung', 'ga', 'heo', 'bo', 'ca', 'tom', 'chay'] as const

export type LoiCongThuc = { dong: number; ten: string; loi: string }
export type CongThucDoc = {
  tenMon: string
  nguyenLieu: { ten: string; luong: number }[]
  loaiDam: string
  soPhut: number
  cacBuoc: string[]
}
export type KetQuaRecipes = { congThuc: CongThucDoc[]; loi: LoiCongThuc[] }

const chuan = (s: string) => s.trim().normalize('NFC')

/**
 * Kiểm tra CSV công thức với bảng món (foods.csv).
 * - ten_mon: phải là món loai = mon_an, khu_vuc = tu_nau; không trùng.
 * - nguyen_lieu: "Tên:lượng;Tên:lượng", tên là dòng loai = nguyen_lieu, lượng là số ≥ 0, không trùng tên.
 * - loai_dam trong LOAI_DAM; so_phut số nguyên > 0; cac_buoc 1–8 bước, ngăn bằng " | ".
 */
export function kiemTraRecipes(csvCongThuc: string, csvFoods: string): KetQuaRecipes {
  const [tdFoods, ...hangFoods] = docCsv(csvFoods)
  const cf = (ten: string) => tdFoods.map((x) => x.trim()).indexOf(ten)
  const [iTen, iLoai, iKhuVuc] = [cf('ten_mon'), cf('loai'), cf('khu_vuc')]
  const monTuNau = new Set<string>()
  const nguyenLieu = new Set<string>()
  for (const h of hangFoods) {
    const ten = chuan(h[iTen] ?? '')
    if (h[iLoai]?.trim() === 'nguyen_lieu') nguyenLieu.add(ten)
    else if (h[iLoai]?.trim() === 'mon_an' && h[iKhuVuc]?.trim() === 'tu_nau') monTuNau.add(ten)
  }

  const [tieuDe, ...hang] = docCsv(csvCongThuc)
  const loi: LoiCongThuc[] = []
  const congThuc: CongThucDoc[] = []
  const cot = (tieuDe ?? []).map((x) => x.trim())
  const thieu = COT_RECIPES.filter((c) => !cot.includes(c))
  if (thieu.length) return { congThuc, loi: [{ dong: 1, ten: '', loi: `Thiếu cột: ${thieu.join(', ')}` }] }
  const o = (h: string[], c: (typeof COT_RECIPES)[number]) => (h[cot.indexOf(c)] ?? '').trim()

  const daCo = new Set<string>()
  hang.forEach((h, i) => {
    const dong = i + 2
    if (h.every((x) => !x.trim())) return
    const tenMon = chuan(o(h, 'ten_mon'))
    const bao = (s: string) => loi.push({ dong, ten: tenMon, loi: s })
    const soLoiTruoc = loi.length

    if (!monTuNau.has(tenMon)) bao(`Tên món không có trong bảng món (cần loai = mon_an, khu_vuc = tu_nau)`)
    if (daCo.has(tenMon)) bao('Món đã có ở dòng trên')
    daCo.add(tenMon)

    const ds: { ten: string; luong: number }[] = []
    for (const phan of o(h, 'nguyen_lieu').split(';').map((x) => x.trim()).filter(Boolean)) {
      const m = phan.match(/^(.+?):\s*([\d.,]+)$/)
      if (!m) {
        bao(`Nguyên liệu "${phan}" sai dạng, cần Tên:lượng`)
        continue
      }
      const ten = chuan(m[1])
      const luong = Number(m[2].replace(',', '.'))
      if (!nguyenLieu.has(ten)) bao(`Nguyên liệu "${ten}" không có trong bảng món`)
      else if (!Number.isFinite(luong) || luong < 0) bao(`Lượng của "${ten}" không phải số ≥ 0`)
      else if (ds.some((x) => x.ten === ten)) bao(`Nguyên liệu "${ten}" ghi 2 lần`)
      else ds.push({ ten, luong })
    }
    if (!ds.length) bao('Chưa có nguyên liệu')
    if (!ds.some((x) => x.luong > 0)) bao('Cần ít nhất một nguyên liệu có lượng > 0')

    const loaiDam = o(h, 'loai_dam')
    if (!(LOAI_DAM as readonly string[]).includes(loaiDam)) bao(`loai_dam phải là một trong: ${LOAI_DAM.join(', ')}`)

    const soPhut = Number(o(h, 'so_phut'))
    if (!Number.isInteger(soPhut) || soPhut <= 0 || soPhut > 240) bao('so_phut phải là số nguyên từ 1 đến 240')

    const cacBuoc = o(h, 'cac_buoc').split('|').map((x) => x.trim()).filter(Boolean)
    if (cacBuoc.length < 1 || cacBuoc.length > 8) bao('cac_buoc cần 1–8 bước, ngăn bằng " | "')

    if (loi.length === soLoiTruoc) congThuc.push({ tenMon, nguyenLieu: ds, loaiDam, soPhut, cacBuoc })
  })
  return { congThuc, loi }
}

const chu = (s: string) => `'${s.replaceAll("'", "''")}'`

/** SQL cho các công thức đã qua kiểm tra. Cả file chạy trong một giao dịch: lỗi ở đâu thì không đổi gì. */
export function taoSqlRecipes(ds: readonly CongThucDoc[]): string {
  const khoi = ds.map((c) => {
    const buoc = `array[${c.cacBuoc.map(chu).join(', ')}]::text[]`
    const nl = c.nguyenLieu.map((x) => `(${chu(x.ten)}, ${x.luong}::numeric)`).join(', ')
    return `do $$
declare fid uuid; rid uuid; n integer;
begin
  select id into fid from public.foods where ten_mon = ${chu(c.tenMon)} and loai = 'mon_an';
  if fid is null then raise exception 'Không có món % trong bảng foods', ${chu(c.tenMon)}; end if;
  select id into rid from public.recipes where ten = ${chu(c.tenMon)} and nguon = 'nhom' limit 1;
  if rid is null then
    insert into public.recipes (food_id, ten, kcal, protein_g, carb_g, fat_g, loai_dam, so_phut, cac_buoc, nguon)
      select id, ten_mon, kcal, protein_g, carb_g, fat_g, ${chu(c.loaiDam)}, ${c.soPhut}, ${buoc}, 'nhom'
      from public.foods where id = fid
      returning id into rid;
  else
    update public.recipes r
      set food_id = f.id, kcal = f.kcal, protein_g = f.protein_g, carb_g = f.carb_g, fat_g = f.fat_g,
          loai_dam = ${chu(c.loaiDam)}, so_phut = ${c.soPhut}, cac_buoc = ${buoc}
      from public.foods f where f.id = fid and r.id = rid;
  end if;
  delete from public.recipe_ingredients where recipe_id = rid;
  insert into public.recipe_ingredients (recipe_id, mon_id, luong)
    select rid, f.id, v.luong
    from (values ${nl}) as v(ten, luong)
    join public.foods f on f.ten_mon = v.ten and f.loai = 'nguyen_lieu';
  get diagnostics n = row_count;
  if n <> ${c.nguyenLieu.length} then raise exception 'Món %: thiếu nguyên liệu trong bảng foods', ${chu(c.tenMon)}; end if;
end $$;`
  })
  return [
    '-- Tạo bằng: npm run recipes-sql. Không sửa tay; sửa tab Gói 7 rồi tải CSV và chạy lại.',
    '-- Chạy sau foods.sql. Dán vào SQL Editor của Supabase (dev trước, rồi prod).',
    'begin;',
    ...khoi,
    'commit;',
    '',
  ].join('\n')
}

export function inLoiRecipes(loi: readonly LoiCongThuc[]): string {
  return loi.map((l) => `Dòng ${l.dong}${l.ten ? ` (${l.ten})` : ''}: ${l.loi}`).join('\n')
}
