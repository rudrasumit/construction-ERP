import { BrowserRouter, Routes, Route } from "react-router-dom"
import MainLayout from "./layouts/MainLayout"
import Materials from "./features/materials/Materials"
import Dashboard from "./pages/Dashboard"
import Projects from "./pages/Projects"
import StockManagement from "./pages/StockManagement"
import Procurement from "./pages/Procurement"
import DemoRegisters from "./pages/DemoRegisters"
import ModulePage from "./pages/ModulePage"
import "./App.css"

export default function App() {
  return <BrowserRouter>
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="company" element={<ModulePage />} />
        <Route index element={<Dashboard />} />
        <Route path="projects" element={<Projects />} />
        <Route path="stock" element={<StockManagement />} />
        <Route path="procurement" element={<Procurement />} />
        <Route path="materials" element={<Materials />} />
        {["planning","notifications","suppliers","finance","workforce","equipment","documents","reports","quality","safety"].map(path=>
          <Route key={path} path={path} element={<DemoRegisters/>}/>
        )}

        <Route path="*" element={<ModulePage />} />
      </Route>
    </Routes>
  </BrowserRouter>
}

