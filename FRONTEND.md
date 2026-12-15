**Saved company mode ke liye [WORKSPACE.md](WORKSPACE.md) dekhein. Neeche signed-out demo ke notes hain.**

# Construct360 ERP · Phase 1

## Step 1 — Setup

Project folder C:\Users\roym5\construction-erp mein PowerShell open karein.

```powershell
npm.cmd ci
npm.cmd run dev
```

Fresh checkout par ci lockfile se packages install karta hai. Existing setup mein seedha dev command chalega. React Router pages switch karta hai aur Lucide icons deta hai. Browser tests ke liye playwright-core aur Microsoft Edge use hue hain.

## Step 2 — Navigation aur layout

- src/App.jsx mein BrowserRouter URL padhta hai. Routes matching page select karta hai.
- src/layouts/MainLayout.jsx mein Outlet ke andar selected page dikhta hai. Sidebar aur navbar mounted rehte hain.
- src/components/Sidebar.jsx mein NavLink current page highlight karta hai. src/components/Navbar.jsx mein search project aur module dono dhundhta hai.
- src/pages/ModulePage.jsx future modules aur unknown URL ke liye message dikhata hai.
- src/index.css common styles rakhta hai. src/App.css layout aur screen width ke hisaab se menu aur cards adjust karta hai.

## Step 3 — Dashboard aur Projects

src/data.js mein sample project row ka order name, city, progress, status, budget aur cost hai. Amount lakh mein hai. src/pages/Dashboard.jsx reduce se total nikalta hai. src/components/DashboardCard.jsx ko props se title, value, icon aur detail milti hai. src/pages/Projects.jsx same table reuse karta hai.

Dashboard par 5 projects, ₹50 lakh budget aur ₹33 lakh actual cost dikhni chahiye. Search mein River likhkar Riverfront Plaza select karein. Projects page par ek row dikhegi. Search clear karne par saari rows wapas aayengi.

## Step 4 — Stock Management

src/pages/StockManagement.jsx mein StockEditor cement aur steel dono ke liye reuse hota hai. Quantity input local hai. Stock MainLayout ke useState mein hai aur useOutletContext se dono pages tak pahunchta hai.

Cement mein 10 add karke Dashboard dekhein. 510 bags dikhne chahiye. 511 remove karne par error aayega. Reset se 500 bags wapas milenge. Steel ka starting balance 200 kg hai. Bricks read-only hain. Refresh karne par sample state reset hoti hai. Real inventory ke liye authorized server transactions aur ledger chahiye.

## Step 5 — Testing

```powershell
npm.cmd run lint
npm.cmd test
```

Test command build banata hai aur frontend.test.mjs temporary preview par desktop aur 360px browser checks chalata hai. Success par Frontend checks passed dikhega.

- PowerShell npm.ps1 block kare toh npm.cmd use karein.
- Port busy ho toh Vite terminal mein printed Local URL kholein.
- Browser executable missing ho toh Microsoft Edge installation check karein.
- Hosting par direct /projects refresh se 404 mile toh frontend routes ko index.html par fallback configure karein.

## Step 6 — Agla task

Project create, read, update aur archive flows ke fields aur validation define karein. API aur database connect karte waqt company isolation, permissions aur audit history test karein. Abhi project list read-only hai.

## PDF pilot · Procurement

Dashboard par Cement pilot link ya sidebar se Procurement kholein. src/pages/Procurement.jsx form aur history dikhata hai. src/pilot.js posting rules aur balances calculate karta hai. MainLayout state navigation ke dauran entries rakhti hai. Refresh se entries aur optional photo clear ho jaate hain. Sirf dummy data use karein.

1. PO-001 expand karein. Delivery mein challan C1, delivered 80 aur rejected 2 enter karein. Accepted 78, open 22 aur accepted value ₹31,200 milegi.
2. Issue I1 mein 68 aur Return R1 mein 2 enter karein. Net 66 bags consume hue. Stock 12 bags aur work cost ₹26,400 hai. Fixed 20 m³ example par excess 10% hai.
3. Invoice B1 mein 100 bags enter karein. Held dikhna chahiye. Same B1 ko 78 bags aur ₹400 rate par recheck karke approve karein. Payment P1 mein 20000 record karein. ₹11,200 due bachega. Koi bank payment execute nahi hota.
4. Alag transfer test ke liye refresh karke step 1 repeat karein. Dispatch D1 mein 25 aur Receive R1 mein 23 post karein. Site A par 53, B par 23 aur transit mein 2 bags rahenge.
5. npm.cmd test se pilot.test.mjs aur frontend.test.mjs run hote hain.

### Pending work

Single PO, single revised bill aur fixed rate ka browser demo hai. Site B receipts aggregate transit se match hoti hain. Practice stock aur company totals separate sample data hain. Next steps mein project/site setup, login, company permissions, persistent API, database transactions, secure evidence storage, approval separation aur retry protection chahiye. Original plan mein MongoDB aur PDF mein PostgreSQL suggested hai. Database decision pending hai.

Indent, quotations, PO creation, reservations, dispatch-wise reconciliation, multiple invoice allocations, daily reports, accounts export, mobile offline sync aur backup restore tests bhi pending hain.

