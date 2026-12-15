import { Link } from "react-router-dom"

export default function ModulePage({title}) {
  return <article>
    <h1>{title || "Page not found"}</h1>
    <p>{title ? "This module is planned for a future phase." : "This address does not match a page."}</p>
    <Link to="/">Back to dashboard</Link>
  </article>
}
