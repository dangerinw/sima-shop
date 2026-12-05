import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  normalizeReviewItem,
  reviewDedupKey,
  mergeUniqueReviews,
  parsePastedFacebookReviews
} from '../utils/reviewParser';

const VALID_ADMIN_PASSWORDS = ['pubgsiam2026', 'siam2026', 'pubgsiam', 'sima2026', 'admin1234'];

export default function ReviewImportModal({
  isOpen,
  initialItems = [],
  existingReviews = [],
  isAdminLoggedIn = false,
  onAdminUnlock,
  onSaveMergedReviews,
  onClose
}) {
  const [candidates, setCandidates] = useState([]);
  const [pasteText, setPasteText] = useState('');
  const [adminUser, setAdminUser] = useState('admin');
  const [adminPass, setAdminPass] = useState('');
  const [authError, setAuthError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const existingKeys = new Set(existingReviews.map(reviewDedupKey));
    const list = (Array.isArray(initialItems) ? initialItems : [])
      .map((item, idx) => {
        const norm = normalizeReviewItem(item, idx);
        const alreadyExists = existingKeys.has(reviewDedupKey(norm));
        return {
          ...norm,
          _selected: !alreadyExists,
          _alreadyExists: alreadyExists
        };
      });
    setCandidates(list);
    setAuthError('');
  }, [isOpen, initialItems, existingReviews]);

  if (!isOpen) return null;

  const selectedCount = candidates.filter((c) => c._selected && c.comment.trim()).length;

  const handleParsePaste = () => {
    const parsed = parsePastedFacebookReviews(pasteText);
    if (parsed.length === 0) {
      setAuthError('ยังจับคู่ชื่อและคอมเมนต์จากข้อความที่วางไม่ได้ ลองก๊อปช่วงคอมเมนต์จาก Facebook มาวางใหม่อีกครั้งครับ');
      return;
    }
    setAuthError('');
    const existingKeys = new Set(existingReviews.map(reviewDedupKey));
    const currentKeys = new Set(candidates.map(reviewDedupKey));
    const additions = parsed
      .filter((p) => !currentKeys.has(reviewDedupKey(p)))
      .map((p) => {
        const alreadyExists = existingKeys.has(reviewDedupKey(p));
        return {
          ...p,
          _selected: !alreadyExists,
          _alreadyExists: alreadyExists
        };
      });
    setCandidates((prev) => [...additions, ...prev]);
    setPasteText('');
  };

  const handleToggleItem = (idx) => {
    setCandidates((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, _selected: !item._selected } : item))
    );
  };

  const handleUpdateField = (idx, field, value) => {
    setCandidates((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const handleConfirmImport = async () => {
    const toImport = candidates
      .filter((c) => c._selected && c.name.trim() && c.comment.trim())
      .map(({ _selected, _alreadyExists, ...rest }, idx) => normalizeReviewItem(rest, idx));

    if (toImport.length === 0) {
      setAuthError('กรุณาเลือกรีวิวอย่างน้อย 1 รายการครับ');
      return;
    }

    if (!isAdminLoggedIn) {
      if (adminUser.trim().toLowerCase() !== 'admin' || !VALID_ADMIN_PASSWORDS.includes(adminPass)) {
        setAuthError('รหัสผ่านแอดมินไม่ถูกต้อง (ใช้ Username: admin และรหัสผ่านเดียวกับปุ่ม Admin)');
        return;
      }
      if (onAdminUnlock) onAdminUnlock();
    }

    setSaving(true);
    try {
      const merged = mergeUniqueReviews(toImport, existingReviews);
      await onSaveMergedReviews(merged);
      onClose();
    } catch (err) {
      setAuthError(err?.message || 'บันทึกล้มเหลว กรุณาลองใหม่');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] bg-black/85 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#111723] border-2 border-amber-500/50 rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between gap-3 bg-[#0c121e]">
          <div>
            <h3 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <span>⚡</span>
              <span>นำเข้ารีวิวลูกค้าเข้าหน้าเว็บ (ไม่ใช้ FB API)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              ตรวจเช็กรายการที่ดึงมา ติ๊กเอาเฉพาะรีวิวจริง แล้วกดบันทึกขึ้นหน้าร้านทันที (ซิงก์ผ่าน Firestore)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Quick Paste Section */}
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-amber-300">
                📋 วางข้อความที่ก๊อปมาจากคอมเมนต์ Facebook เพิ่มได้:
              </span>
              <button
                type="button"
                onClick={handleParsePaste}
                className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-black border border-amber-500/40 text-xs font-bold transition-colors cursor-pointer"
              >
                🔍 แยกรายการรีวิวจากข้อความ
              </button>
            </div>
            <textarea
              rows="2"
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="ลากคลุมช่วงคอมเมนต์บน Facebook แล้ว Ctrl+C -> Ctrl+V วางที่นี่..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-500"
            />
          </div>

          {/* Detected Review Candidates */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-300">
                พบทั้งหมด {candidates.length} รายการ (เลือกนำเข้า <strong className="text-amber-400">{selectedCount}</strong> รายการ)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCandidates((p) => p.map((c) => ({ ...c, _selected: true })))}
                  className="text-emerald-400 hover:underline font-bold cursor-pointer"
                >
                  เลือกทั้งหมด
                </button>
                <button
                  type="button"
                  onClick={() => setCandidates((p) => p.map((c) => ({ ...c, _selected: false })))}
                  className="text-slate-400 hover:underline cursor-pointer"
                >
                  ไม่เลือกเลย
                </button>
              </div>
            </div>

            {candidates.length === 0 ? (
              <div className="p-6 text-center rounded-2xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
                ยังไม่มีรายการรีวิว — ลองกด Bookmark บนหน้าโพสต์ Facebook หรือวางข้อความคอมเมนต์ด้านบนครับ
              </div>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {candidates.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className={`p-3.5 rounded-2xl border transition-all space-y-2 ${
                      item._selected
                        ? 'bg-slate-900/90 border-amber-500/50'
                        : 'bg-slate-950/50 border-slate-800/80 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={item._selected}
                          onChange={() => handleToggleItem(idx)}
                          className="w-4 h-4 accent-amber-500 rounded cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => handleUpdateField(idx, 'name', e.target.value)}
                          className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs font-bold text-white flex-1 min-w-0 focus:border-amber-500 outline-none"
                        />
                      </label>

                      {item._alreadyExists && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 shrink-0">
                          มีอยู่แล้ว
                        </span>
                      )}

                      <label className="flex items-center gap-1 text-[11px] text-pink-300 cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={item.hasAuthorHeart}
                          onChange={(e) => handleUpdateField(idx, 'hasAuthorHeart', e.target.checked)}
                          className="accent-pink-500"
                        />
                        <span>💖 ผู้เขียน</span>
                      </label>
                    </div>

                    <input
                      type="text"
                      value={item.comment}
                      onChange={(e) => handleUpdateField(idx, 'comment', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-500 outline-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Admin Auth Guard if not logged in yet */}
          {!isAdminLoggedIn && (
            <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/40 space-y-2.5">
              <div className="text-xs font-bold text-amber-300">
                🔐 ยืนยันรหัสแอดมินก่อนบันทึกขึ้นหน้าร้าน (ทำครั้งเดียวต่อรอบ):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={adminUser}
                  onChange={(e) => setAdminUser(e.target.value)}
                  placeholder="Username (admin)"
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none focus:border-amber-500"
                />
                <input
                  type="password"
                  value={adminPass}
                  onChange={(e) => setAdminPass(e.target.value)}
                  placeholder="รหัสผ่านแอดมิน"
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none focus:border-amber-500"
                />
              </div>
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs">
              ⚠️ {authError}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-slate-800 bg-[#0c121e] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={saving || selectedCount === 0}
            onClick={handleConfirmImport}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 disabled:opacity-50 text-black font-black text-xs sm:text-sm shadow-lg cursor-pointer"
          >
            {saving ? 'กำลังบันทึก...' : `✅ บันทึก ${selectedCount} รีวิวขึ้นหน้าร้านทันที`}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
