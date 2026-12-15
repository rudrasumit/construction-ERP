import { CalendarDays, Bell, ClipboardCheck, ShieldAlert, Package, Settings, LayoutDashboard, Building2, Boxes, ShoppingCart, Users, Wallet, ChartColumn, FileText, HardHat, Truck } from "lucide-react"

export const navigation = [
  ["Overview", "/", "Dashboard", LayoutDashboard],
  ["Overview", "/notifications", "Notifications", Bell],
  ["Construction", "/projects", "Projects", Building2],
  ["Construction", "/planning", "Planning", CalendarDays],
  ["Supply Chain", "/materials", "Material Master", Package],
  ["Supply Chain", "/suppliers", "Suppliers", Truck],
  ["Supply Chain", "/procurement", "Procurement", ShoppingCart],
  ["Supply Chain", "/stock", "Stock Management", Boxes],
  ["Business", "/finance", "Finance", Wallet],
  ["Business", "/workforce", "Workforce", Users],
  ["Business", "/equipment", "Equipment", HardHat],
  ["Compliance", "/quality", "Quality", ClipboardCheck],
  ["Compliance", "/safety", "Safety", ShieldAlert],
  ["Compliance", "/documents", "Documents", FileText],
  ["Intelligence", "/reports", "Reports", ChartColumn],
  ["Administration", "/company", "Company", Settings],
]

// Sample amounts in lakh rupees
export const projects = [
  ["Green City Heights", "Ahmedabad", 75, "Active", 15, 10],
  ["Riverfront Plaza", "Surat", 48, "Active", 12, 6],
  ["Sunrise Residency", "Vadodara", 32, "Delayed", 8, 4],
  ["Metro Business Park", "Gandhinagar", 86, "Active", 10, 8],
  ["Palm Villas", "Rajkot", 100, "Completed", 5, 5],
]
export const opening = { Cement: 500, Steel: 200, Bricks: 10000 }
export const units = { Cement: "bags", Steel: "kg", Bricks: "pcs" }
export const money = lakh => "₹" + (lakh * 100000).toLocaleString("en-IN")
