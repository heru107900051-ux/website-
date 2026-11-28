import React, { useState } from 'react';
import { LogOut, X } from 'lucide-react';
import { MemberAccount, RoleAccounts, UserRole } from '../types/classroom';
import { OFFICER_ROLES, ROLE_LABELS } from '../utils/permissions';

interface RoleSwitchModalProps {
  currentRole: UserRole;
  activeMember: MemberAccount | null;
  accounts: RoleAccounts;
  memberAccounts: MemberAccount[];
  onSelectSession: (role: UserRole, memberId?: string | null) => void;
  onClose: () => void;
}

export function RoleSwitchModal({
  currentRole,
  activeMember,
  accounts,
  memberAccounts,
  onSelectSession,
  onClose,
}: RoleSwitchModalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    const matchedMember = memberAccounts.find(
      (m) =>
        m.username.toLowerCase() === cleanUser &&
        m.password === cleanPass
    );

    if (matchedMember) {
      if (!matchedMember.active) {
        setErrorMsg('Akun ini sedang dinonaktifkan.');
        return;
      }
      onSelectSession('anggota', matchedMember.id);
      onClose();
      return;
    }

    const matchedOfficerRole = OFFICER_ROLES.find((r) => {
      const acc = accounts[r];
      return (
        acc.username.toLowerCase() === cleanUser &&
        acc.pin === cleanPass
      );
    });

    if (matchedOfficerRole) {
      onSelectSession(matchedOfficerRole, null);
      onClose();
      return;
    }

    setErrorMsg('Username atau password tidak sesuai.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Masuk Akun
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800"
            aria-label="Tutup halaman login"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleLoginSubmit} className="p-6 space-y-4">
          {currentRole !== 'tamu' && (
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800 text-xs">
              <span className="text-slate-600 dark:text-slate-300 truncate">
                Aktif:{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {currentRole === 'anggota' && activeMember
                    ? activeMember.name
                    : ROLE_LABELS[currentRole]}
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  onSelectSession('tamu', null);
                  onClose();
                }}
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          )}

          <div>
            <label
              htmlFor="login-username"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Username
            </label>
            <input
              id="login-username"
              type="text"
              required
              autoComplete="username"
              autoFocus
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setErrorMsg('');
              }}
              placeholder="Masukkan username"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrorMsg('');
              }}
              placeholder="Masukkan password"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-red-600 dark:text-red-400">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
          >
            Masuk
          </button>
        </form>
      </div>
    </div>
  );
}
