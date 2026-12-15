export default function DashboardCard({title, value, icon: Icon, color, detail}) {
  return <article className={"metric tone-"+color}>
    <div className="row">{title}<i className={color}><Icon size={19}/></i></div>
    <strong>{value}</strong>
    <span>{detail}</span>
  </article>
}
