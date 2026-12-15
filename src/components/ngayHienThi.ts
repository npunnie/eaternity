/** Ngày hôm nay kiểu demo: "Th 3, 15/12". */
export function ngayHienThi(d = new Date()): string {
  const thu = d.getDay() === 0 ? 'CN' : `Th ${d.getDay() + 1}`
  return `${thu}, ${d.getDate()}/${d.getMonth() + 1}`
}
