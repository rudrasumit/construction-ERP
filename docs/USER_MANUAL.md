# Company workspace

Select SQLite for existing local accounts. For a separate account on Express, switch to MongoDB before registration. [Instructions](PHASE2.md).

1. Company page par fictional company register karein. Signed-out demo alag hai.
2. Owner login se Projects mein project banayein, site add karein aur BOQ enter karein. Search mein client, location ya project name use karein. Archive se record history rehti hai.
3. Material Master → Add material mein code, name, category, specification, unit aur rate bharein. Minimum ≤ reorder ≤ maximum rakhein. Teen zero se alerts band hote hain. Manage se edit ya deactivate karein.
4. Company mein Store account banayein. Suppliers mein vendor add karein. Store login se active material select karke request banayein. Approval doosra Owner karega. First use ke baad unit aur code lock ho jayenge.
5. Procurement mein quote aur PO complete karein. Stock Management mein site-wise balance aur reorder status dekhein. Dashboard mein project aur site filter lagayein. Site filter se cost badalta hai, project budget poora dikhta hai.
6. Agar stale version error aaye to unsaved values note karke reload karein. Saved record verify karke retry karein.

## Site workflows

- Signed-in Procurement mein total required quantity submit karein. Free source-site PO lots reserve hote hain. Issue aur Dispatch reserved units use nahi kar sakte. Rejection se reservation release hota hai. Approval ke baad Issue reserved materials se quantity consume karein. Covered request ka PO nahi banta. Partial coverage mein PO sirf gap ke liye hai. Incoming orders aur transferred stock automatically allocate nahi hote.
- Store se GRN submit karke alag Owner account se inspection notes enter karein. Approve GRN se accepted units add honge. Reject GRN se stock unchanged rahega. Rejected challan reference history mein locked hai. Signed-out cement practice direct posting simulate karti hai.
- Workforce mein employee register karke date aur attendance status choose karein. One entry per employee per date. Dates India time mein validate hoti hain.
- Quality mein Pass ya Defect record karein. Safety mein incident aur severity enter karein. Open items Owner corrective action ke saath close kar sakta hai. Open issue ke saath project archive blocked hai.
- SQLite aur MongoDB mode mein Store ya Owner attendance, inspections aur incidents enter kar sakte hain. Site-limited MongoDB members sirf assigned site access karte hain.

[Detailed local example](../WORKSPACE.md)

## Planning aur Notifications

Planning mein Owner site select karke New task se start date, due date, priority aur assignee ka naam enter karein. Complete after dropdown ek same-site dependency support karta hai. Owner ya Store member progress increase kar sakta hai. 100% ke baad progress lock hoti hai. Assignee naam sirf display ke liye hai, access permissions role aur site se aati hain. Open tasks complete hone tak project archive nahi hoga.

Timeline ki bar select karke task history dekhein. Bell se pending approvals, overdue tasks, deliveries, site issues aur dues khulte hain. Yeh current snapshot ka view hai. Kisi aur device ka update dekhne ke liye refresh karein. Ctrl+K se search karein aur Enter se pehla result kholein. Supplier directory mein contact, order value aur approved dues check karein. Signed-out practice entries reload par reset hoti hain.
