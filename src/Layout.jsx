import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Grid3X3,
  Heart,
  Upload,
  Menu,
  X,
  User,
  LogOut,
  GraduationCap,
  Info,
  CreditCard,
  MessageCircle,
  Building2,
  Shield,
  Download,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import NotificationBell from './components/notifications/NotificationBell';

// Prince Mabandla's email gets automatic admin access
const ADMIN_EMAIL = 'lusindisomabandla72@gmail.com';

const navItems = [
  { name: 'Home', icon: Home, page: 'Home' },
  { name: 'Lessons', icon: Grid3X3, page: 'Categories' },
  { name: 'Pricing', icon: CreditCard, page: 'Pricing' },
  { name: 'About', icon: Info, page: 'About' },
  { name: 'Favourites', icon: Heart, page: 'Favorites', requiresAuth: true },
  { name: 'Messages', icon: MessageCircle, page: 'Messages', requiresAuth: true },
  { name: 'Dashboard', icon: GraduationCap, page: 'StudentDashboard', requiresAuth: true },
];

export default function Layout({ children, currentPageName }) {
  const [user, setUser] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    base44.auth.me().then(u => {
      // Auto-grant admin to Prince Mabandla
      if (u && u.email === ADMIN_EMAIL && u.role !== 'admin') {
        base44.auth.updateMe({ role: 'admin' }).then(() => {
          setUser({ ...u, role: 'admin' });
        }).catch(() => setUser(u));
      } else {
        setUser(u);
      }
    }).catch(() => setUser(null));
  }, []);

  const isAdmin = user?.role === 'admin' || user?.email === ADMIN_EMAIL;

  const initials = user?.full_name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase() || '?';

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation */}
      <nav className="glass border-b border-slate-200/60 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to={createPageUrl('Home')} className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 bg-gradient-to-br from-violet-600 to-purple-700 rounded-xl flex items-center justify-center shadow-md shadow-violet-200 group-hover:shadow-violet-300 transition-shadow">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div className="hidden sm:block">
                <span className="font-bold text-lg text-slate-900 tracking-tight">
                  Prince<span className="gradient-text">Math</span>
                </span>
                <p className="text-xs text-slate-400 -mt-0.5 leading-none">Academy</p>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-0.5">
              {navItems.map((item) => {
                if (item.requiresAuth && !user) return null;
                const isActive = currentPageName === item.page;
                return (
                  <Link key={item.name} to={createPageUrl(item.page)}>
                    <button className={`nav-link ${isActive ? 'nav-link-active' : 'nav-link-inactive'}`}>
                      <item.icon className="w-4 h-4" />
                      {item.name}
                    </button>
                  </Link>
                );
              })}

              {isAdmin && (
                <Link to={createPageUrl('AdminUpload')}>
                  <button className={`nav-link ${currentPageName === 'AdminUpload' ? 'nav-link-active' : 'nav-link-inactive'}`}>
                    <Shield className="w-4 h-4" />
                    Admin
                  </button>
                </Link>
              )}
            </div>

            {/* Right Side */}
            <div className="flex items-center gap-2">
              {user && <NotificationBell user={user} />}

              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2 p-1.5 hover:bg-slate-100 rounded-xl transition-all duration-200">
                      <Avatar className="w-8 h-8 ring-2 ring-violet-200">
                        <AvatarFallback className="bg-gradient-to-br from-violet-500 to-purple-600 text-white text-xs font-semibold">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-60 rounded-2xl shadow-xl border-slate-200 p-1">
                    <div className="px-3 py-3 bg-gradient-to-br from-violet-50 to-purple-50 rounded-xl mb-1">
                      <p className="font-semibold text-slate-900">{user.full_name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
                      {isAdmin && (
                        <span className="inline-flex items-center gap-1 mt-1.5 text-xs bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-medium">
                          <Shield className="w-3 h-3" /> Admin
                        </span>
                      )}
                    </div>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl('Profile')} className="cursor-pointer rounded-xl">
                        <User className="w-4 h-4 mr-2 text-violet-500" />
                        My Profile
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl('Profile') + '#banking'} className="cursor-pointer rounded-xl">
                        <Building2 className="w-4 h-4 mr-2 text-violet-500" />
                        Banking Details
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl('Favorites')} className="cursor-pointer rounded-xl">
                        <Heart className="w-4 h-4 mr-2 text-rose-500" />
                        My Favourites
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to={createPageUrl('DownloadApp')} className="cursor-pointer rounded-xl">
                        <Download className="w-4 h-4 mr-2 text-green-500" />
                        Download App
                      </Link>
                    </DropdownMenuItem>
                    {isAdmin && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                          <Link to={createPageUrl('AdminUpload')} className="cursor-pointer rounded-xl">
                            <Shield className="w-4 h-4 mr-2 text-violet-600" />
                            Admin Panel
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => base44.auth.logout()}
                      className="text-red-600 cursor-pointer rounded-xl focus:bg-red-50"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Sign Out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  <Link to={createPageUrl('Register')}>
                    <Button className="btn-primary text-sm px-4 h-9 rounded-xl" size="sm">
                      Start Free Trial
                    </Button>
                  </Link>
                  <Button
                    onClick={() => base44.auth.redirectToLogin(window.location.href)}
                    variant="outline"
                    size="sm"
                    className="rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 h-9"
                  >
                    Sign In
                  </Button>
                </div>
              )}

              {/* Mobile Menu Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 hover:bg-slate-100 rounded-xl transition-colors"
                aria-label="Toggle menu"
              >
                <AnimatePresence mode="wait">
                  {mobileMenuOpen ? (
                    <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
                      <X className="w-5 h-5 text-slate-700" />
                    </motion.div>
                  ) : (
                    <motion.div key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.15 }}>
                      <Menu className="w-5 h-5 text-slate-700" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden border-t border-slate-100 bg-white/95 backdrop-blur-xl"
            >
              <div className="px-4 py-4 space-y-1">
                {navItems.map((item) => {
                  if (item.requiresAuth && !user) return null;
                  const isActive = currentPageName === item.page;
                  return (
                    <Link
                      key={item.name}
                      to={createPageUrl(item.page)}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <button className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                        isActive ? 'bg-violet-100 text-violet-700' : 'text-slate-600 hover:bg-slate-50'
                      }`}>
                        <item.icon className="w-5 h-5" />
                        {item.name}
                      </button>
                    </Link>
                  );
                })}

                {isAdmin && (
                  <Link to={createPageUrl('AdminUpload')} onClick={() => setMobileMenuOpen(false)}>
                    <button className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      currentPageName === 'AdminUpload' ? 'bg-violet-100 text-violet-700' : 'text-slate-600 hover:bg-slate-50'
                    }`}>
                      <Shield className="w-5 h-5" />
                      Admin Panel
                    </button>
                  </Link>
                )}

                {!user && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <Link to={createPageUrl('Register')} className="block" onClick={() => setMobileMenuOpen(false)}>
                      <Button className="w-full btn-primary rounded-xl">
                        Start Free Trial
                      </Button>
                    </Link>
                    <Button
                      onClick={() => { base44.auth.redirectToLogin(window.location.href); setMobileMenuOpen(false); }}
                      variant="outline"
                      className="w-full rounded-xl border-slate-200"
                    >
                      Sign In
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Main Content */}
      <main className="min-h-[calc(100vh-4rem)]">{children}</main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-violet-600 to-purple-700 rounded-xl flex items-center justify-center shadow-md shadow-violet-200">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="font-bold text-slate-900">Prince<span className="gradient-text">Math</span> Academy</span>
                <p className="text-xs text-slate-400">Grade 10-12 Mathematics</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-slate-500">
              <Link to={createPageUrl('About')} className="hover:text-violet-600 transition-colors">About</Link>
              <Link to={createPageUrl('Pricing')} className="hover:text-violet-600 transition-colors">Pricing</Link>
              <Link to={createPageUrl('DownloadApp')} className="hover:text-violet-600 transition-colors">Download App</Link>
              <Link to={createPageUrl('Categories')} className="hover:text-violet-600 transition-colors">Lessons</Link>
            </div>
            <p className="text-xs text-slate-400">
              © {new Date().getFullYear()} Prince Mabandla. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
