import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import AdminTabs from '../components/AdminTabs';
import { FileText, LogOut, Loader2, Trash2, Upload, ExternalLink } from 'lucide-react';
import { toast } from 'react-toastify';

const MAX_PDF_MB = 30;

// Academic year the default suggestion points at, e.g. "2025-26" in Dec 2025
const currentAcademicYear = () => {
  const now = new Date();
  const start = now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
};

// Annual reports shown on the public Reports page
const ReportsDashboard = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [year, setYear] = useState(currentAcademicYear());
  const [mode, setMode] = useState('file');
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState('');
  const [fileInputKey, setFileInputKey] = useState(0);
  const { token, logout, API_BASE } = useAuth();
  const navigate = useNavigate();
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  const load = () =>
    axios.get(`${API_BASE}/api/reports`)
      .then(res => setReports(res.data.data || []))
      .catch(() => toast.error('Failed to load reports'))
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, [API_BASE]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault();
    if (mode === 'file') {
      if (!file) return toast.error('Choose a PDF to upload');
      if (file.type && file.type !== 'application/pdf') return toast.error('The file must be a PDF');
      if (file.size > MAX_PDF_MB * 1024 * 1024) return toast.error(`The PDF is larger than ${MAX_PDF_MB} MB`);
    } else if (!url.trim()) {
      return toast.error('Paste a link to the report');
    }

    const existing = reports.find(r => r.year.replace('–', '-') === year.trim().replace(/[–—/]/, '-'));
    if (existing && !window.confirm(`A report for ${existing.year} is already on the site. Replace it?`)) return;

    const data = new FormData();
    data.append('year', year.trim());
    if (mode === 'file') data.append('file', file);
    else data.append('url', url.trim());

    setSaving(true);
    try {
      const res = await axios.post(`${API_BASE}/api/reports`, data, auth);
      toast.success(res.data.replaced ? `Report for ${res.data.data.year} replaced` : `Report for ${res.data.data.year} added`);
      setFile(null);
      setUrl('');
      setFileInputKey(k => k + 1);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save the report');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (report) => {
    if (!window.confirm(`Delete the ${report.year} annual report? This cannot be undone.`)) return;
    try {
      await axios.delete(`${API_BASE}/api/reports/${report._id}`, auth);
      setReports(prev => prev.filter(r => r._id !== report._id));
      toast.success('Report deleted');
    } catch {
      toast.error('Could not delete the report');
    }
  };

  const inputClass = 'w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-white placeholder-zinc-500 focus:outline-none focus:border-yellow-400';

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <FileText className="text-yellow-400 w-8 h-8" />
            Annual <span className="text-yellow-400">Reports</span>
          </h1>
          <p className="text-zinc-400 mt-1">Reports listed on the website's Reports page</p>
        </div>
        <button
          onClick={() => { logout(); navigate('/admin/login'); }}
          className="self-start md:self-auto flex items-center justify-center p-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 rounded-lg border border-zinc-700 transition-colors"
          title="Logout"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Tabs */}
      <AdminTabs />

      <div className="max-w-7xl mx-auto grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
        <form onSubmit={submit} className="bg-zinc-900 border-[1px] border-zinc-800 rounded-xl p-[20px] self-start space-y-4">
          <h2 className="text-lg font-semibold m-0">Add a report</h2>

          <div>
            <label htmlFor="report-year" className="block text-sm text-zinc-300 mb-1">Academic year</label>
            <input
              id="report-year"
              value={year}
              onChange={e => setYear(e.target.value)}
              placeholder="2025-26"
              className={inputClass}
              required
            />
          </div>

          <div className="flex bg-zinc-950 border border-zinc-800 p-1 rounded-lg gap-1">
            {[['file', 'Upload PDF'], ['url', 'Paste link']].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                className={`flex-1 px-3 py-1.5 rounded-md text-sm font-semibold ${mode === value ? 'bg-yellow-400 text-black' : 'text-zinc-400 hover:text-white'}`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'file' ? (
            <div>
              <input
                key={fileInputKey}
                type="file"
                accept="application/pdf,.pdf"
                onChange={e => setFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-zinc-300 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-zinc-800 file:text-zinc-200 hover:file:bg-zinc-700"
              />
              <p className="text-xs text-zinc-500 mt-2 mb-0">PDF, up to {MAX_PDF_MB} MB.</p>
            </div>
          ) : (
            <div>
              <input
                type="url"
                value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="https://…"
                className={inputClass}
              />
              <p className="text-xs text-zinc-500 mt-2 mb-0">A public link to the PDF (Drive, Firebase Storage, …).</p>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 text-black font-semibold"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {saving ? 'Saving…' : 'Add report'}
          </button>
          <p className="text-xs text-zinc-500 m-0">Adding a report for a year that already has one replaces it on the site.</p>
        </form>

        <div>
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <Loader2 className="w-10 h-10 text-yellow-400 animate-spin" />
            </div>
          ) : reports.length === 0 ? (
            <div className="bg-zinc-900 border-[1px] border-zinc-800 rounded-xl p-12 text-center">
              <FileText className="w-16 h-16 text-zinc-700 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-white mb-2">No reports added yet</h3>
              <p className="text-zinc-400 m-0">Reports you add here appear on the Reports page alongside the existing ones.</p>
            </div>
          ) : (
            <ul className="space-y-3 p-0 m-0 list-none">
              {reports.map(report => (
                <li key={report._id} className="bg-zinc-900 border-[1px] border-zinc-800 rounded-xl p-[16px] flex items-center gap-4">
                  <FileText className="w-6 h-6 text-yellow-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="m-0 font-semibold text-white">Annual Report {report.year}</p>
                    <p className="m-0 text-xs text-zinc-500">
                      {report.storagePath ? 'Uploaded PDF' : 'Linked PDF'} · added {new Date(report.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                  <a
                    href={report.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-[12px] py-1.5 text-sm rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                  >
                    <ExternalLink className="w-4 h-4" /> View
                  </a>
                  <button
                    type="button"
                    onClick={() => remove(report)}
                    className="flex items-center gap-1.5 px-[12px] py-1.5 text-sm rounded-lg bg-zinc-800 hover:bg-red-600 text-zinc-200"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReportsDashboard;
