import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import AdminTabs from '../components/AdminTabs';
import { BACKUP_PHOTOS } from '../../home/backupPhotos';
import { ExternalLink, Image as ImageIcon, Loader2, LogOut, Pencil, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { toast } from 'react-toastify';

const MAX_IMAGE_MB = 8;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const inputClass = 'w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:border-yellow-400';
const buttonClass = 'flex items-center justify-center gap-1.5 px-[12px] py-1.5 text-sm rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 disabled:opacity-40 disabled:hover:bg-zinc-800';

const fileProblem = (file) => {
  if (!IMAGE_TYPES.includes(file.type)) return 'Use a JPG, PNG or WebP photo';
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `The photo is larger than ${MAX_IMAGE_MB} MB`;
  return null;
};

const toForm = ({ title, alt, file }) => {
  const data = new FormData();
  data.append('title', title.trim());
  data.append('alt', alt.trim());
  if (file) data.append('image', file);
  return data;
};

// Adds a photo, or edits one when `photo` is given
const PhotoForm = ({ photo, saving, onSave, onCancel }) => {
  const [title, setTitle] = useState(photo?.title || '');
  const [alt, setAlt] = useState(photo?.alt || '');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [inputKey, setInputKey] = useState(0);
  const id = photo?._id || 'new';

  useEffect(() => {
    if (!file) {
      setPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (e) => {
    const chosen = e.target.files?.[0] || null;
    const problem = chosen && fileProblem(chosen);
    if (problem) {
      toast.error(problem);
      setInputKey((k) => k + 1);
      setFile(null);
      return;
    }
    setFile(chosen);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!photo && !file) {
      toast.error('Choose a photo to upload');
      return;
    }
    const saved = await onSave({ title, alt, file });
    if (saved && !photo) {
      setTitle('');
      setAlt('');
      setFile(null);
      setInputKey((k) => k + 1);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor={`photo-file-${id}`} className="block text-sm text-zinc-300 mb-1">{photo ? 'Replace photo (optional)' : 'Photo'}</label>
        <input
          key={inputKey}
          id={`photo-file-${id}`}
          type="file"
          accept={IMAGE_TYPES.join(',')}
          onChange={pick}
          className="block w-full text-sm text-zinc-300 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-zinc-800 file:text-zinc-200 hover:file:bg-zinc-700"
        />
        <p className="text-xs text-zinc-500 mt-2 mb-0">JPG, PNG or WebP, up to {MAX_IMAGE_MB} MB. Landscape photos look best.</p>
        {preview && <img src={preview} alt="Preview" className="mt-3 w-full h-40 object-contain rounded-lg bg-black" />}
      </div>
      <div>
        <label htmlFor={`photo-title-${id}`} className="block text-sm text-zinc-300 mb-1">Caption</label>
        <input id={`photo-title-${id}`} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} required placeholder="Open House 2027" className={inputClass} />
      </div>
      <div>
        <label htmlFor={`photo-alt-${id}`} className="block text-sm text-zinc-300 mb-1">Description for screen readers</label>
        <input id={`photo-alt-${id}`} value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={200} placeholder="Students showing a robot at a stall" className={inputClass} />
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 text-black font-semibold">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {photo ? 'Save changes' : 'Add photo'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={saving} className={buttonClass}>
            <X className="w-4 h-4" /> Cancel
          </button>
        )}
      </div>
    </form>
  );
};

// Photos in the home page carousel
const HomePhotosDashboard = () => {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const { token, logout, API_BASE } = useAuth();
  const navigate = useNavigate();
  const url = `${API_BASE}/api/home-photos`;

  const load = useCallback(
    () =>
      axios.get(`${url}/all`, { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => { setData(res.data.data); setFailed(false); })
        .catch(() => { setFailed(true); toast.error('Failed to load the home page photos'); }),
    [url, token]
  );

  useEffect(() => { load(); }, [load]);

  // Runs one change, reports the result and reloads the list. Returns true if it worked.
  const change = async (request, success) => {
    setBusy(true);
    let ok = true;
    try {
      await request({ headers: { Authorization: `Bearer ${token}` } });
      toast.success(success);
    } catch (err) {
      ok = false;
      toast.error(err.response?.data?.message || err.message || 'Could not save the change');
    }
    await load();
    setBusy(false);
    return ok;
  };

  const add = (values) => change((auth) => axios.post(url, toForm(values), auth), 'Photo added to the home page');

  const edit = async (photo, values) => {
    const ok = await change((auth) => axios.put(`${url}/${photo._id}`, toForm(values), auth), 'Photo updated');
    if (ok) setEditingId(null);
  };

  // Puts the photo at the chosen position; the ones in between shift along by one
  const moveTo = (from, to) => {
    const ids = data.shown.map((p) => p._id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    return change((auth) => axios.put(`${url}/order`, { ids }, auth), 'Order saved');
  };

  const remove = (photo) => {
    if (!window.confirm(`Take "${photo.title}" off the home page? You can put it back later.`)) return;
    change((auth) => axios.post(`${url}/${photo._id}/remove`, {}, auth), 'Photo taken off the home page');
  };

  const restore = (photo) => change((auth) => axios.post(`${url}/${photo._id}/restore`, {}, auth), 'Photo is back on the home page');

  const destroy = (photo) => {
    if (!window.confirm(`Delete "${photo.title}" from Firebase for good? This cannot be undone.`)) return;
    change((auth) => axios.delete(`${url}/${photo._id}`, auth), 'Photo deleted');
  };

  // Copies the backup photos to Firebase, so there is something to begin with.
  // Skips any already copied, so it can be run again if it stops halfway.
  const copyDefaults = () =>
    change(async (auth) => {
      const have = new Set([...data.shown, ...data.removed].map((p) => p.title));
      for (const photo of BACKUP_PHOTOS.filter((p) => !have.has(p.title))) {
        const blob = await (await fetch(photo.src)).blob();
        const file = new File([blob], `${photo.title}.jpg`, { type: 'image/jpeg' });
        await axios.post(url, toForm({ ...photo, file }), auth);
      }
    }, 'Photos copied to Firebase. You can edit them now.');

  const renderShown = () => (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 p-0 m-0 list-none">
      {data.shown.map((photo, i) => (
        <li key={photo._id} className="bg-zinc-900 border-[1px] border-zinc-800 rounded-xl p-[16px]">
          <div className="relative mb-3">
            <img src={photo.url} alt={photo.alt} className="w-full h-40 object-cover rounded-lg bg-black" />
            <span aria-hidden="true" className="absolute top-2 left-2 min-w-[28px] h-7 px-2 flex items-center justify-center rounded-full bg-yellow-400 text-black text-sm font-bold">{i + 1}</span>
          </div>
          {editingId === photo._id ? (
            <PhotoForm photo={photo} saving={busy} onSave={(values) => edit(photo, values)} onCancel={() => setEditingId(null)} />
          ) : (
            <>
              <p className="m-0 font-semibold text-white break-words">{photo.title}</p>
              <p className="mt-1 mb-3 text-xs text-zinc-500 break-words">{photo.alt}</p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 text-sm text-zinc-300">
                  Position
                  <select
                    value={i}
                    onChange={(e) => moveTo(i, Number(e.target.value))}
                    disabled={busy}
                    aria-label={`Position of ${photo.title}`}
                    className="bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1.5 text-white focus:outline-none focus:border-yellow-400 disabled:opacity-40"
                  >
                    {data.shown.map((p, n) => <option key={p._id} value={n}>{n + 1}</option>)}
                  </select>
                </label>
                <button type="button" onClick={() => setEditingId(photo._id)} disabled={busy} className={buttonClass}><Pencil className="w-4 h-4" /> Edit</button>
                <button type="button" onClick={() => remove(photo)} disabled={busy || data.shown.length <= data.min} className={buttonClass}><X className="w-4 h-4" /> Remove</button>
              </div>
            </>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <ImageIcon className="text-yellow-400 w-8 h-8" />
            Home <span className="text-yellow-400">Page</span>
          </h1>
          <p className="text-zinc-400 mt-1">Photos in the home page carousel</p>
        </div>
        <div className="flex gap-2">
          <a href="/" target="_blank" rel="noopener noreferrer" className={buttonClass}><ExternalLink className="w-4 h-4" /> View home page</a>
          <button
            onClick={() => { logout(); navigate('/admin/login'); }}
            className="flex items-center justify-center p-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 rounded-lg border border-zinc-700 transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <AdminTabs />

      {!data ? (
        <div className="flex justify-center items-center py-20">
          {failed
            ? <button type="button" onClick={load} className={buttonClass}><RotateCcw className="w-4 h-4" /> Try again</button>
            : <Loader2 className="w-10 h-10 text-yellow-400 animate-spin" />}
        </div>
      ) : (
        <div className="max-w-7xl mx-auto grid gap-6 lg:grid-cols-[minmax(0,320px)_1fr]">
          <div className="bg-zinc-900 border-[1px] border-zinc-800 rounded-xl p-[20px] self-start">
            <h2 className="text-lg font-semibold mt-0 mb-4">Add a photo</h2>
            {data.shown.length >= data.max
              ? <p className="text-sm text-zinc-400 m-0">The home page is full ({data.max} photos). Remove one to add another.</p>
              : <PhotoForm saving={busy} onSave={add} />}
          </div>

          <div className="min-w-0">
            {data.shown.length < data.min && (
              <div className="bg-zinc-900 border-[1px] border-yellow-400/40 rounded-xl p-[20px] mb-6">
                <p className="mt-0 mb-3 text-zinc-300">
                  The home page is showing its {BACKUP_PHOTOS.length} backup photos. It switches to the photos below once there are at least {data.min}. You can copy the backup photos here to start with.
                </p>
                <button type="button" onClick={copyDefaults} disabled={busy} className={buttonClass}>
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Copy backup photos to Firebase
                </button>
              </div>
            )}
            <h2 className="text-lg font-semibold mt-0 mb-4">On the home page ({data.shown.length} of up to {data.max})</h2>
            {data.shown.length > 1 && <p className="text-sm text-zinc-400 mb-4">Photo 1 is in the centre when the page opens. Change a photo's position number to move it.</p>}
            {data.shown.length > 0 ? renderShown() : <p className="text-zinc-400">No photos added yet.</p>}

            {data.removed.length > 0 && (
              <>
                <h2 className="text-lg font-semibold mt-8 mb-1">Removed ({data.removed.length})</h2>
                <p className="text-sm text-zinc-400 mb-4">Not on the home page, but still stored in Firebase.</p>
                <ul className="space-y-3 p-0 m-0 list-none">
                  {data.removed.map((photo) => (
                    <li key={photo._id} className="bg-zinc-900 border-[1px] border-zinc-800 rounded-xl p-[12px] flex flex-wrap items-center gap-3">
                      <img src={photo.url} alt={photo.alt} className="w-20 h-14 object-cover rounded-lg bg-black" />
                      <p className="m-0 flex-1 min-w-[120px] font-semibold text-white break-words">{photo.title}</p>
                      <button type="button" onClick={() => restore(photo)} disabled={busy || data.shown.length >= data.max} className={buttonClass}><RotateCcw className="w-4 h-4" /> Put back</button>
                      <button type="button" onClick={() => destroy(photo)} disabled={busy} className={`${buttonClass} hover:bg-red-600`}><Trash2 className="w-4 h-4" /> Delete for good</button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default HomePhotosDashboard;
