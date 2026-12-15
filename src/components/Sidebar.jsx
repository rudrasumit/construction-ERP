import { NavLink } from "react-router-dom"
import { HardHat, X } from "lucide-react"
import { navigation } from "../data"

export default function Sidebar({close}) {
  return <aside>
    <div className="brand"><HardHat size={31}/><span>Construct<b>360</b></span>
      <button className="mobile" onClick={close} aria-label="Close menu"><X/></button>
    </div>
    <nav>
      {[...new Set(navigation.map(([group])=>group))].map(section =>
        <section key={section}>
          <small>{section}</small>
          {navigation.filter(([group]) => group === section).map(([,path,title,Icon]) =>
            <NavLink key={path} to={path} title={title} aria-label={title} onClick={close}>
              <Icon size={19}/><span>{title}</span>
            </NavLink>
          )}
        </section>
      )}
    </nav>
    <footer><span>Build Smarter. Manage Better.</span></footer>
  </aside>
}
