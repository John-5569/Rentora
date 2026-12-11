import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, Heart, LogOut, Menu, MessageSquare, ShieldCheck, Store, UserRound, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.js';
import { useWishlist } from '../context/WishlistContext.jsx';

const linkClass = ({ isActive }) =>
  `text-sm font-medium transition-colors ${isActive ? 'text-cobalt' : 'text-stone hover:text-ink'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const wishlist = useWishlist();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/');
  };

  const isOwner = user?.roles?.includes('owner');
  const isAdmin = user?.roles?.includes('admin');
  const unread = wishlist?.unreadNotifications || 0;

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4" aria-label="Main">
        <Link to="/" className="font-display text-xl font-bold tracking-tight text-ink">
          Rentora
        </Link>

        <div className="hidden items-center gap-5 md:flex">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/browse" className={linkClass}>
            Browse
          </NavLink>
          <NavLink to="/about" className={linkClass}>
            About
          </NavLink>
          {user ? (
            <>
              <NavLink to="/customer/dashboard" className={linkClass}>
                My Rentals
              </NavLink>
              {isOwner && (
                <NavLink to="/owner/dashboard" className={linkClass}>
                  <span className="inline-flex items-center gap-1">
                    <Store className="h-4 w-4" aria-hidden="true" />
                    Owner
                  </span>
                </NavLink>
              )}
              {isAdmin && (
                <NavLink to="/admin/dashboard" className={linkClass}>
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Admin
                  </span>
                </NavLink>
              )}
              <NavLink to="/customer/wishlist" className={linkClass} aria-label="Wishlist">
                <Heart className="h-4 w-4" aria-hidden="true" />
              </NavLink>
              <NavLink to="/messages" className={linkClass} aria-label="Messages">
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
              </NavLink>
              <NavLink to="/notifications" className={linkClass} aria-label="Notifications">
                <span className="relative inline-flex">
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  {unread > 0 && (
                    <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-cobalt px-1 text-[10px] font-bold text-white">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </span>
              </NavLink>
              <NavLink to="/profile" className={linkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                  {user.name.split(' ')[0]}
                </span>
              </NavLink>
              <button type="button" onClick={handleLogout} className="btn-secondary px-3 py-1.5">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Log in
              </NavLink>
              <Link to="/register" className="btn-primary">
                Sign up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle menu"
          className="rounded-lg border border-line p-2 md:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {menuOpen && (
        <div className="border-t border-line bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <NavLink to="/" end className={linkClass} onClick={() => setMenuOpen(false)}>Home</NavLink>
            <NavLink to="/browse" className={linkClass} onClick={() => setMenuOpen(false)}>Browse</NavLink>
            <NavLink to="/about" className={linkClass} onClick={() => setMenuOpen(false)}>About</NavLink>
            <NavLink to="/contact" className={linkClass} onClick={() => setMenuOpen(false)}>Contact</NavLink>
            {user ? (
              <>
                <NavLink to="/customer/dashboard" className={linkClass} onClick={() => setMenuOpen(false)}>Customer Dashboard</NavLink>
                {isOwner && <NavLink to="/owner/dashboard" className={linkClass} onClick={() => setMenuOpen(false)}>Owner Dashboard</NavLink>}
                {isAdmin && <NavLink to="/admin/dashboard" className={linkClass} onClick={() => setMenuOpen(false)}>Admin Dashboard</NavLink>}
                <NavLink to="/customer/wishlist" className={linkClass} onClick={() => setMenuOpen(false)}>Wishlist</NavLink>
                <NavLink to="/messages" className={linkClass} onClick={() => setMenuOpen(false)}>Messages</NavLink>
                <NavLink to="/notifications" className={linkClass} onClick={() => setMenuOpen(false)}>
                  Notifications {unread > 0 ? `(${unread})` : ''}
                </NavLink>
                <NavLink to="/profile" className={linkClass} onClick={() => setMenuOpen(false)}>Profile</NavLink>
                <button type="button" onClick={handleLogout} className="btn-secondary justify-start">
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass} onClick={() => setMenuOpen(false)}>Log in</NavLink>
                <Link to="/register" className="btn-primary" onClick={() => setMenuOpen(false)}>Sign up</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
