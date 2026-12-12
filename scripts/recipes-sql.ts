// Chạy: npm run recipes-sql [đường dẫn CSV] → tạo supabase/seed/recipes.sql.
// Mặc định đọc supabase/seed/recipes.csv (tab Gói 7 tải về: Tệp → Tải xuống → CSV).
// File có lỗi thì in lỗi theo dòng và không tạo SQL.
import { readFileSync, writeFileSync } from 'node:fs'
import { inLoiRecipes, kiemTraRecipes, taoSqlRecipes } from './recipesSql.ts'

const duongDan = process.argv[2] ?? 'supabase/seed/recipes.csv'
const kq = kiemTraRecipes(readFileSync(duongDan, 'utf8'), readFileSync('supabase/seed/foods.csv', 'utf8'))
if (kq.loi.length) {
  console.log(inLoiRecipes(kq.loi))
  console.log(`\n${duongDan} còn ${kq.loi.length} lỗi. Sửa trên Sheet rồi tải lại. Chưa tạo SQL.`)
  process.exit(1)
}
writeFileSync('supabase/seed/recipes.sql', taoSqlRecipes(kq.congThuc))
console.log(`Đã tạo supabase/seed/recipes.sql (${kq.congThuc.length} công thức).`)
