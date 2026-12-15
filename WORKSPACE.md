# Construct360 local workspace

## 1. Run

Node 24.20 aur Microsoft Edge par test hua hai. Fresh checkout mein npm.cmd ci chalayein. Is machine par dependencies installed hain.

```powershell
npm.cmd run dev
```

Open http://localhost:5173/company or use the Local URL printed by Vite. Use localhost over HTTP on this computer only. Vite runs the local API too. A static copy of dist alone cannot run it.

## 2. Company aur login

Sign out ke baad Dashboard aur Procurement practice mode dikhate hain. Company page se sample company banayein. Unique test email aur 12–128 character ka test password use karein. Real client records abhi use na karein. Password reset aur email verification pending hain.

Company page par Owner, Store, Accounts ya Viewer account banayein. Owner sab records manage kar sakta hai. Store material requests, deliveries, movements aur daily progress record karta hai. Accounts invoices, external payments aur expenses enter karta hai. Viewer read-only hai. Har member poori company ka data dekh sakta hai. Site-level restrictions pending hain.

## 3. Projects aur sites

Owner se Projects open karein. Budget poore rupees mein enter karein. Project create, edit, archive aur restore kar sakte hain. Linked non-rejected requests ke saath archive blocked hai. Do alag site names add karein. BOQ form mein quantity aur rate se estimate banta hai. Suppliers register mein vendor aur contact add karein.

## 4. Material workflow

1. Store account se Procurement open karein. Calculator mein verified free, incoming aur transferable quantities daalein. Request mein total need enter karein. Free local PO stock automatically reserve hota hai. Incoming, transferred aur other-site quantities manually verify karein. Calculator sirf simulation hai.
2. Sign out karke Owner se login karein. Alag approver reason ke saath Accept ya Reject kare. Quotes add karke supplier aur selection justification se PO issue karein.
3. Example ke liye 100 cement bags at ₹400 order karein. Store se Delivery mein 80 delivered aur 2 rejected enter karein. Alag Owner se inspection notes ke saath Approve GRN karein. Issue 68, Return 2 se stock 12 aur net work cost ₹26,400 banta hai. Har movement ke liye unique reference use karein.
4. Invoice 100 par held rahega. Usi reference se 78 at ₹400 enter karein. Owner approve kare. ₹20,000 external payment record karne par due ₹11,200 hai. App bank payment execute nahi karta.
5. Stock Management mein site summary dekhein. Alag example mein 25 dispatch aur 23 receive par 2 in transit rehte hain. Har order ka ek destination aur ek invoice supported hai. Destination se further issue, multi-invoice allocation, per-dispatch reconciliation aur weighted average pending hain.
6. Reports mein daily progress aur CSV order review hai. CSV mein held invoices bhi hain. Finance mein sirf additional direct expenses enter karein. Material issues dobara expense mein enter na karein.
7. Workforce, Equipment aur Documents basic registers hain. Documents mein reference store hota hai. File uploads, payroll aur maintenance workflows pending hain.

## 5. Code aur storage

- src/layouts/MainLayout.jsx session load karke demo ya saved workspace select karta hai.
- src/pages/Company.jsx registers aur project costs dikhata hai. src/pages/Orders.jsx purchase workflow chalata hai.
- src/components/Entry.jsx common form hai. src/components/Planning.jsx stock summary, calculator aur export banata hai.
- vite.config.js local middleware attach karta hai. backend/api.js mein POST /api/workspace session, password hashing, company scope aur SQLite transaction handle karta hai. backend/business.js permissions aur validation lagata hai. src/pilot.js shared balance rules rakhta hai.
- Database Windows profile ke .construct360/local.sqlite mein hai. Company snapshot version conflict aaye toh refresh karke current data check karein. Reload unsaved form entries hata deta hai. Session 8 hours ka hai.
- Same browser tabs login cookie share karte hain. Role switch ke baad purane tabs reload karein. Passwords, cookies aur database kabhi Git mein share na karein.

## 6. Tests aur pending delivery

```powershell
npm.cmd run lint
npm.cmd test
```

Tests isolated in-memory SQLite use karte hain. pilot.test.mjs calculations check karta hai. frontend.test.mjs Edge mein demo aur workspace.test.mjs company workflow test karte hain. Production database restore, concurrency under load, mobile devices aur client acceptance test nahi hue hain.

API 404 ya workspace unavailable ho toh running Vite terminal mein Ctrl+C ke baad npm.cmd run dev chalayein. Port busy ho toh already running Local URL check karein. Editor mein files save karne ke baad existing tab refresh karein.

Production ke liye standalone API, normalized database, migrations, per-site roles, secure file storage, account recovery, audit retention, backups, HTTPS deployment, mobile offline sync, notification delivery aur independent security review baaki hain. PostgreSQL vs MongoDB final decision pending hai.
