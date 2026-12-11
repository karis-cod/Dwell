// Shown when a listing has no photo.
export default function Art({className=''}:{className?:string}){return <div className={`grid place-items-center bg-gradient-to-br from-panel to-line ${className}`}>
<svg viewBox="0 0 120 80" className="h-3/4 w-3/4" aria-hidden="true"><circle cx="96" cy="18" r="9" fill="#fff"/><path d="M8 72h104" stroke="#10386B" strokeWidth="2"/><path d="M28 72V40l26-22 26 22v32" fill="#28145C"/><path d="M80 72V48h22v24" fill="#10386B"/><path d="M47 72V54h14v18M36 44h9v9h-9zM63 44h9v9h-9zM87 54h8v8h-8z" fill="#fff"/></svg></div>}
