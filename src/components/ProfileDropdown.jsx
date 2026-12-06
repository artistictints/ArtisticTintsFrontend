import { useEffect, useRef, useState } from 'react';

export default function ProfileDropdown({ username, onLogout }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function closeOnOutsideClick(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  return (
    <div className="profile-menu" ref={menuRef}>
      <button className="profile-trigger" type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span className="profile-avatar" aria-hidden="true">{(username || 'U').slice(0, 1).toUpperCase()}</span>
        <span className="profile-name">{username || 'My account'}</span>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
      </button>
      {open && (
        <div className="profile-popover" role="menu">
          <div className="popover-identity"><span>Signed in as</span><strong>{username || 'Customer'}</strong></div>
          <a href="/orders" role="menuitem" onClick={() => setOpen(false)}>Orders <span aria-hidden="true">→</span></a>
          <a href="/addresses" role="menuitem" onClick={() => setOpen(false)}>Delivery address <span aria-hidden="true">→</span></a>
          <button type="button" role="menuitem" onClick={onLogout}>Log out <span aria-hidden="true">↗</span></button>
        </div>
      )}
    </div>
  );
}
