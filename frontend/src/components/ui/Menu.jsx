import { useEffect, useRef, useState } from 'react'

/**
 * Small dropdown. `trigger({ open, toggle, props })` renders the button.
 * `children(close)` renders the panel content.
 */
export default function Menu({ trigger, children, align = 'right', className = '' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onDown = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false)
    }
    const onKey = (event) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const close = () => setOpen(false)
  return (
    <div className={`menu ${className}`} ref={ref}>
      {trigger({ open, toggle: () => setOpen((prev) => !prev), props: { 'aria-haspopup': 'menu', 'aria-expanded': open } })}
      {open && (
        <div className={`menu__panel menu__panel--${align}`} role="menu">
          {children(close)}
        </div>
      )}
    </div>
  )
}
