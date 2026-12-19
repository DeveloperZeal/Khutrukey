import Link from './Link'

export default function PageHeader({ title, subtitle, crumbs, actions }) {
  return (
    <header className="page-head">
      <div className="page-head__text">
        {crumbs && crumbs.length > 0 && (
          <nav className="crumbs" aria-label="Breadcrumb">
            {crumbs.map((crumb, index) => {
              const isLast = index === crumbs.length - 1
              return (
                <span className="crumbs__item" key={crumb.label}>
                  {index > 0 && <span className="crumbs__sep">/</span>}
                  {crumb.to && !isLast ? (
                    <Link to={crumb.to} className="crumbs__link">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className={isLast ? 'crumbs__current' : ''}>{crumb.label}</span>
                  )}
                </span>
              )
            })}
          </nav>
        )}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-sub">{subtitle}</p>}
      </div>
      {actions && <div className="page-head__actions">{actions}</div>}
    </header>
  )
}
