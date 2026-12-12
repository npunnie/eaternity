import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { Layout } from './components/Layout'
import './index.css'
import { ChupAnh } from './pages/ChupAnh'
import { GoiYMon } from './pages/GoiYMon'
import { HoSo } from './pages/HoSo'
import { KhongTimThay } from './pages/KhongTimThay'
import { Kho } from './pages/Kho'
import { LenMon } from './pages/LenMon'
import { NhatKy } from './pages/NhatKy'
import { TongQuan } from './pages/TongQuan'
import { TroLy } from './pages/TroLy'
import { MenuQuan } from './pages/MenuQuan'
import { NhapKhoAnh } from './pages/NhapKhoAnh'
import { WhatIf } from './pages/WhatIf'

// Mỗi màn hình một đường dẫn. vercel.json chuyển mọi đường dẫn về index.html
// để mở thẳng link con (ví dụ /nhat-ky) không bị lỗi 404.
const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <TongQuan /> },
      { path: '/nhat-ky', element: <NhatKy /> },
      { path: '/chup-anh', element: <ChupAnh /> },
      { path: '/goi-y-mon', element: <GoiYMon /> },
      { path: '/kho', element: <Kho /> },
      { path: '/len-mon', element: <LenMon /> },
      { path: '/tro-ly', element: <TroLy /> },
      { path: '/menu-quan', element: <MenuQuan /> },
      { path: '/nhap-kho-anh', element: <NhapKhoAnh /> },
      { path: '/what-if', element: <WhatIf /> },
      { path: '/ho-so', element: <HoSo /> },
      { path: '*', element: <KhongTimThay /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
