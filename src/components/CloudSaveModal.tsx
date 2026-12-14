import {useCallback, useEffect, useRef, useState} from 'react';
import {User} from 'firebase/auth';
import {
  Check,
  Cloud,
  CloudUpload,
  Download,
  Edit3,
  Loader2,
  LogIn,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CloudSaveRecord,
  deleteCloudSaveSlot,
  hydrateCloudWorld,
  listCloudSaves,
  makeSafeSaveId,
  renameCloudSaveSlot,
  saveWorldToCloudSlot,
} from '../game/cloudSaves';
import {exportSaveToFile, parseAndValidateSaveFile} from '../game/storage';
import {WorldState} from '../game/types';

interface CloudSaveModalProps {
  user: User | null;
  authReady: boolean;
  canSaveCurrentRun: boolean;
  currentWorld: WorldState;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onLoadWorldFromCloud: (world: WorldState, slotName: string) => void;
  onSyncStats: () => void;
  onClose: () => void;
}

function formatUpdatedTime(ms: number): string {
  try {
    return new Date(ms).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

export function CloudSaveModal({
  user,
  authReady,
  canSaveCurrentRun,
  currentWorld,
  onSignIn,
  onSignOut,
  onLoadWorldFromCloud,
  onSyncStats,
  onClose,
}: CloudSaveModalProps) {
  const [saves, setSaves] = useState<CloudSaveRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newSlotName, setNewSlotName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const fetchSaves = useCallback(async () => {
    if (!user) {
      setSaves([]);
      return;
    }
    setLoading(true);
    try {
      const list = await listCloudSaves(user.uid);
      setSaves(list);
    } catch {
      setStatusMsg({
        kind: 'err',
        text: 'Could not load cloud saves right now. Please try refreshing.',
      });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void fetchSaves();
  }, [fetchSaves]);

  const showToast = (kind: 'ok' | 'err', text: string) => {
    setStatusMsg({kind, text});
    setTimeout(() => {
      setStatusMsg((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  };

  const handleCreateSlot = async () => {
    if (!user || !canSaveCurrentRun) return;
    const defaultName = `Day ${currentWorld.day} Expedition`;
    const slotName = (newSlotName.trim() || defaultName).slice(0, 60);
    const saveId = makeSafeSaveId(slotName);
    setBusyId('create');
    try {
      await saveWorldToCloudSlot(user.uid, currentWorld, {
        saveId,
        slotName,
        isAutoSave: false,
      });
      setNewSlotName('');
      onSyncStats();
      await fetchSaves();
      showToast('ok', `Saved "${slotName}" to your Google account!`);
    } catch {
      showToast('err', 'Failed to create cloud save.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveAutoSlot = async () => {
    if (!user || !canSaveCurrentRun) return;
    setBusyId('autosave');
    try {
      await saveWorldToCloudSlot(user.uid, currentWorld, {
        saveId: 'autosave',
        slotName: 'Cloud Auto-Save',
        isAutoSave: true,
      });
      onSyncStats();
      await fetchSaves();
      showToast('ok', 'Cloud Auto-Save updated!');
    } catch {
      showToast('err', 'Failed to update Cloud Auto-Save.');
    } finally {
      setBusyId(null);
    }
  };

  const handleOverwriteSlot = async (slot: CloudSaveRecord) => {
    if (!user || !canSaveCurrentRun) return;
    setBusyId(slot.id);
    try {
      await saveWorldToCloudSlot(user.uid, currentWorld, {
        saveId: slot.id,
        slotName: slot.slotName,
        isAutoSave: slot.isAutoSave,
      });
      onSyncStats();
      await fetchSaves();
      showToast('ok', `Updated "${slot.slotName}".`);
    } catch {
      showToast('err', 'Could not overwrite save slot.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCommitRename = async (slot: CloudSaveRecord) => {
    if (!user) return;
    const trimmed = editValue.trim().slice(0, 60);
    if (!trimmed || trimmed === slot.slotName) {
      setEditingId(null);
      return;
    }
    setBusyId(slot.id);
    try {
      await renameCloudSaveSlot(user.uid, slot.id, trimmed);
      setEditingId(null);
      await fetchSaves();
      showToast('ok', `Renamed save to "${trimmed}".`);
    } catch {
      showToast('err', 'Could not rename save slot.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteSlot = async (slot: CloudSaveRecord) => {
    if (!user) return;
    setBusyId(slot.id);
    try {
      await deleteCloudSaveSlot(user.uid, slot.id);
      setConfirmDeleteId(null);
      await fetchSaves();
      showToast('ok', `Deleted "${slot.slotName}".`);
    } catch {
      showToast('err', 'Could not delete save slot.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUploadJsonToCloud = async (file: File) => {
    if (!user) return;
    setBusyId('upload');
    try {
      const text = await file.text();
      const parsed = parseAndValidateSaveFile(text);
      if (!parsed.ok) {
        showToast('err', parsed.error);
        return;
      }
      const baseName = file.name.replace(/\.json$/i, '').slice(0, 40);
      const slotName = (
        baseName || `Imported Day ${parsed.world.day}`
      ).slice(0, 60);
      const saveId = makeSafeSaveId(slotName);
      await saveWorldToCloudSlot(user.uid, parsed.world, {
        saveId,
        slotName,
        isAutoSave: false,
      });
      onSyncStats();
      await fetchSaves();
      showToast('ok', `Uploaded "${slotName}" to Cloud Saves!`);
    } catch {
      showToast('err', 'Failed to upload save file to cloud.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/82 backdrop-blur-md flex items-center justify-center p-1.5 sm:p-4 safe-hud-padding">
      <div className="w-full max-w-3xl max-h-[94dvh] bg-[#181B1E] border border-white/15 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-3.5 sm:px-5 py-2.5 short:py-1.5 border-b border-white/10 bg-[#14171A] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-400 shrink-0">
              <Cloud className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl short:text-lg font-bold text-[#F3EFE6] leading-none truncate">
                Google Account & Cloud Saves
              </h2>
              <p className="text-[11px] sm:text-xs text-[#9CA3AF] mt-0.5 truncate">
                {user
                  ? `Signed in as ${user.email ?? user.displayName}`
                  : 'Sign in with Google to save, manage, and sync expeditions across devices'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close cloud saves"
            className="min-w-[34px] min-h-[34px] sm:min-w-[40px] sm:min-h-[40px] rounded-xl bg-white/10 hover:bg-white/15 text-[#E2DDD5] flex items-center justify-center transition shrink-0"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 custom-scroll p-2.5 sm:p-5 short:p-2.5 space-y-3 sm:space-y-4">
          {!authReady ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#9CA3AF]">
              <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
              <span>Checking Google account session...</span>
            </div>
          ) : !user ? (
            <div className="bg-[#111315] border border-white/10 rounded-2xl p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-400 mx-auto">
                <CloudUpload className="w-6 h-6" />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="font-display text-2xl font-bold text-[#F3EFE6]">
                  Connect Your Google Account
                </h3>
                <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">
                  Create multiple named cloud save slots, keep an automatic cloud backup, and load your Ashfall Bunker expeditions from any browser.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  setBusyId('auth');
                  try {
                    await onSignIn();
                  } catch {
                    showToast(
                      'err',
                      'Google sign-in popup was cancelled or blocked.'
                    );
                  } finally {
                    setBusyId(null);
                  }
                }}
                disabled={busyId === 'auth'}
                className="min-h-[44px] px-6 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#111315] font-bold text-sm inline-flex items-center gap-2 shadow-lg transition"
              >
                {busyId === 'auth' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                Sign in with Google
              </button>
            </div>
          ) : (
            <>
              {/* Account Bar */}
              <div className="bg-[#111315] border border-white/10 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName ?? 'Google avatar'}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full border border-white/20 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-sky-500/20 border border-sky-400/35 flex items-center justify-center text-sky-300 font-bold text-sm shrink-0">
                      {(user.displayName ?? user.email ?? 'U')[0]?.toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#F3EFE6] truncate">
                      {user.displayName || 'Survivor'}
                    </p>
                    <p className="text-xs text-[#9CA3AF] truncate">
                      {user.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void fetchSaves()}
                    disabled={loading}
                    className="min-h-[36px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-[#E2DDD5] text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                    />
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await onSignOut();
                    }}
                    className="min-h-[36px] px-3 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-red-200 text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>

              {/* Create / Upload Toolbar */}
              <div className="bg-[#14171A] border border-white/10 rounded-xl p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-amber-400">
                    Manage Save Slots ({saves.length}/20)
                  </p>

                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        await handleUploadJsonToCloud(file);
                      }}
                    />
                    <button
                      type="button"
                      disabled={busyId === 'upload'}
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[34px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-[#E2DDD5] text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload .json to Cloud
                    </button>

                    {canSaveCurrentRun && (
                      <button
                        type="button"
                        disabled={busyId === 'autosave'}
                        onClick={() => void handleSaveAutoSlot()}
                        className="min-h-[34px] px-3 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-sky-200 text-xs font-semibold flex items-center gap-1.5 transition"
                      >
                        {busyId === 'autosave' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        Sync Auto-Save
                      </button>
                    )}
                  </div>
                </div>

                {canSaveCurrentRun ? (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      maxLength={60}
                      value={newSlotName}
                      onChange={(e) => setNewSlotName(e.target.value)}
                      placeholder={`New save name (e.g. Day ${currentWorld.day} - Before Raid)`}
                      className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#111315] border border-white/15 text-xs text-[#F3EFE6] placeholder:text-[#6B7280] focus:outline-none focus:border-amber-400/60"
                    />
                    <button
                      type="button"
                      disabled={busyId === 'create'}
                      onClick={() => void handleCreateSlot()}
                      className="min-h-[38px] px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#111315] font-bold text-xs flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                    >
                      {busyId === 'create' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      Save Current Run
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#9CA3AF]">
                    Load an existing cloud save below, upload a .json save, or start an expedition to create new cloud saves.
                  </p>
                )}
              </div>

              {statusMsg && (
                <div
                  className={`rounded-xl px-3 py-2 text-xs font-medium border ${
                    statusMsg.kind === 'ok'
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : 'bg-red-500/15 border-red-500/35 text-red-300'
                  }`}
                >
                  {statusMsg.text}
                </div>
              )}

              {/* Saves List */}
              {loading && saves.length === 0 ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#9CA3AF]">
                  <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                  <span>Loading your cloud saves...</span>
                </div>
              ) : saves.length === 0 ? (
                <div className="bg-[#111315] border border-white/10 rounded-xl p-6 text-center text-xs text-[#9CA3AF]">
                  No cloud saves yet on this Google account. Save your current run or upload a .json save file above!
                </div>
              ) : (
                <div className="space-y-2.5">
                  {saves.map((slot) => {
                    const isBusy = busyId === slot.id;
                    const isEditing = editingId === slot.id;
                    const isDeleting = confirmDeleteId === slot.id;

                    return (
                      <div
                        key={slot.id}
                        className="bg-[#14171A] border border-white/10 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          {isEditing ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                maxLength={60}
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                className="flex-1 min-h-[32px] px-2.5 rounded-lg bg-[#111315] border border-amber-400/60 text-xs text-[#F3EFE6] focus:outline-none"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => void handleCommitRename(slot)}
                                className="min-h-[32px] px-2.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-semibold"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="min-h-[32px] px-2.5 rounded-lg bg-white/10 text-[#9CA3AF] text-xs"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-[#F3EFE6] truncate">
                                {slot.slotName}
                              </span>
                              {slot.isAutoSave && (
                                <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/35 text-sky-300 text-[10px] font-bold uppercase">
                                  Auto-Save
                                </span>
                              )}
                            </div>
                          )}

                          <p className="text-[11px] font-mono-tabular text-[#9CA3AF]">
                            Day {slot.day} · Saved {slot.rescuedCount}/
                            {slot.world?.survivors?.length ?? 12} · Bunkers{' '}
                            {slot.builtBunkersCount}/
                            {slot.world?.bunkers?.length ?? 6} ·{' '}
                            {slot.locationTitle} ·{' '}
                            {formatUpdatedTime(slot.updatedAtMs)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              const hydrated = hydrateCloudWorld(slot.world);
                              onLoadWorldFromCloud(hydrated, slot.slotName);
                            }}
                            className="min-h-[34px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#111315] font-bold text-xs flex items-center gap-1 transition"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            Load
                          </button>

                          {canSaveCurrentRun && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleOverwriteSlot(slot)}
                              title="Overwrite this slot with your current game"
                              className="min-h-[34px] px-2.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/35 text-emerald-300 font-semibold text-xs flex items-center gap-1 transition"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Overwrite</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setEditingId(slot.id);
                              setEditValue(slot.slotName);
                            }}
                            title="Rename save slot"
                            className="min-w-[34px] min-h-[34px] rounded-lg bg-white/10 hover:bg-white/15 text-[#D6CFC2] flex items-center justify-center transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              exportSaveToFile(hydrateCloudWorld(slot.world));
                              showToast('ok', `Exported "${slot.slotName}".`);
                            }}
                            title="Export this cloud save as .json"
                            className="min-w-[34px] min-h-[34px] rounded-lg bg-white/10 hover:bg-white/15 text-[#D6CFC2] flex items-center justify-center transition"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          {isDeleting ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDeleteSlot(slot)}
                                className="min-h-[34px] px-2.5 rounded-lg bg-red-500 hover:bg-red-400 text-white text-xs font-bold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[34px] px-2 rounded-lg bg-white/10 text-[#9CA3AF] text-xs"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(slot.id)}
                              title="Delete cloud save"
                              className="min-w-[34px] min-h-[34px] rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 flex items-center justify-center transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
