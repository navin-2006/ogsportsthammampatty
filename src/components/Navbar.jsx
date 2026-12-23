import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Users,
  ShoppingBag,
  Mail,
  Search,
  ShoppingCart,
  User,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const NAV_LINKS = [
  { label: 'Home', to: '/', icon: Home, end: true },
  { label: 'About', to: '/about', icon: Users },
  { label: 'Shop', to: '/shop', icon: ShoppingBag },
  { label: 'Contact', to: '/support#contact-form', icon: Mail },
];

export default function Navbar() {
  const { user, isOwner } = useAuth();
  const { cartCount, setCartOpen } = useCart();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F3EADB]/95 backdrop-blur-md pt-3 pb-2">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5">
        <div className="rounded-2xl bg-[#2D493B] text-[#F3EADB] px-4 sm:px-6 h-[68px] flex items-center justify-between gap-3 shadow-md">
          {/* Left: Stylized OG Monogram + Brand Wordmark */}
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 shrink-0 group focus:outline-none"
          >
            <svg
              viewBox="0 0 64 40"
              className="h-8 w-12 shrink-0 transition-transform duration-300 group-hover:scale-105"
              aria-hidden="true"
            >
              <path
                d="M22 6C12.6 6 6 12.2 6 20s6.6 14 16 14c7.3 0 13.3-3.7 15.2-10h-7.8c-1.3 2.5-4 4-7.4 4-5.2 0-8.6-3.4-8.6-8s3.4-8 8.6-8c3.4 0 6 1.4 7.3 3.7h7.7C35.2 9.7 29.2 6 22 6Z"
                fill="#F3EADB"
              />
              <path
                d="M44 6c-8.8 0-15 6.2-15 14s6.2 14 15 14c7.8 0 13.8-4.8 14.7-12.5V18H43.5v5.5h7.3c-1.1 2.8-3.5 4.4-6.8 4.4-4.7 0-7.7-3.4-7.7-7.9s3-7.9 7.7-7.9c3.1 0 5.5 1.3 6.8 3.6h7.4C56.4 9.6 51.1 6 44 6Z"
                fill="#FF7F50"
              />
            </svg>

            <span className="hidden sm:block h-7 w-px bg-[#F3EADB]/25" />

            <div className="flex flex-col leading-none">
              <span className="font-display font-extrabold italic text-lg sm:text-xl tracking-wide">
                <span className="text-[#F3EADB]">OG </span>
                <span className="text-[#FF7F50]">SPORTS</span>
              </span>
              <span className="text-[9px] font-semibold tracking-[0.26em] uppercase text-[#F3EADB]/80 mt-0.5">
                PLAY • WEAR • WIN
              </span>
            </div>
          </Link>

          {/* Center: Desktop Pill Navigation */}
          <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-2">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                      isActive
                        ? 'bg-[#FF7F50] text-[#F3EADB] shadow-sm'
                        : 'text-[#F3EADB]/90 hover:bg-[#F3EADB]/10 hover:text-[#F3EADB]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Search, Cart, Account, Owner Admin (only if owner) */}
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden sm:block h-6 w-px bg-[#F3EADB]/20" />

            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search products"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#F3EADB] hover:bg-[#F3EADB]/10 hover:text-[#FF7F50] transition-colors"
            >
              <Search className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open shopping cart"
              className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#F3EADB] hover:bg-[#F3EADB]/10 hover:text-[#FF7F50] transition-colors"
            >
              <ShoppingCart className="h-5 w-5" />
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF7F50] text-[#F3EADB] text-[10px] font-bold flex items-center justify-center ring-2 ring-[#2D493B]">
                {cartCount}
              </span>
            </button>

            <Link
              to="/account"
              aria-label={user ? 'My Account' : 'Sign In'}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#F3EADB]/25 px-3 py-1.5 text-xs font-semibold text-[#F3EADB] hover:border-[#FF7F50] hover:bg-[#FF7F50] transition-colors"
            >
              <User className="h-3.5 w-3.5" />
              <span>{user ? 'Account' : 'Sign In'}</span>
            </Link>

            {isOwner && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#FF7F50] px-3 py-1.5 text-xs font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B] transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Admin</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-full bg-[#F3EADB]/10 text-[#F3EADB]"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Inline Expandable Search Bar */}
        {searchOpen && (
          <form
            onSubmit={handleSearchSubmit}
            className="mt-2 rounded-2xl bg-[#2D493B] px-4 py-3 flex items-center gap-3 shadow-lg animate-fade-in"
          >
            <Search className="h-4 w-4 text-[#FF7F50] shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search cricket bats, badminton rackets, sports wear, trophies..."
              className="w-full bg-transparent text-sm text-[#F3EADB] placeholder:text-[#F3EADB]/55 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-[#FF7F50] px-4 py-1.5 text-xs font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B] transition-colors shrink-0"
            >
              Search
            </button>
          </form>
        )}

        {/* Mobile Drawer Navigation */}
        {mobileOpen && (
          <div className="lg:hidden mt-2 rounded-2xl bg-[#2D493B] p-4 space-y-2 shadow-xl animate-fade-in">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-[#FF7F50] text-[#F3EADB]'
                        : 'text-[#F3EADB] hover:bg-[#F3EADB]/10'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            <div className="pt-2 border-t border-[#F3EADB]/15 flex flex-wrap gap-2">
              <Link
                to="/customized-jerseys"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center rounded-full border border-[#F3EADB]/30 px-4 py-2 text-xs font-bold text-[#F3EADB]"
              >
                OG Jerseys
              </Link>
              <Link
                to="/account"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center rounded-full bg-[#F3EADB] px-4 py-2 text-xs font-bold text-[#2D493B]"
              >
                {user ? 'My Account' : 'Sign In'}
              </Link>
              {isOwner && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center rounded-full bg-[#FF7F50] px-4 py-2 text-xs font-bold text-[#F3EADB]"
                >
                  Owner Dashboard
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
