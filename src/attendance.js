export function attendanceSummary(rows,from,to) {
  const months=new Map()
  let days=0
  for(const row of rows) {
    if(row.date<from || row.date>to) continue
    const month=row.date.slice(0,7)
    const entry=months.get(month) || {month,days:0,count:0}
    const value=row.status==="Present"?1:row.status==="Half day"?0.5:0
    days+=value
    entry.days+=value
    entry.count++
    months.set(month,entry)
  }
  return {days,months:[...months.values()].sort((a,b)=>a.month.localeCompare(b.month))}
}
