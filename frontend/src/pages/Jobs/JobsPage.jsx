import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Briefcase, MapPin, Search, ChevronRight, Award, IndianRupee, Plus, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import api from '../../api/axios';
import { useTranslation } from 'react-i18next';
import { useLocationContext } from '../../context/LocationContext';

const JobsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const { district, state } = useLocationContext();

  const [search, setSearch] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [jobsList, setJobsList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Post Local Job Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    role: '',
    company: '',
    location: district && state ? `${district}, ${state}` : '',
    salary: '',
    type: 'Full Time',
    qualification: '',
    desc: '',
  });

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const url = search ? `/jobs?search=${encodeURIComponent(search)}` : '/jobs';
      const response = await api.get(url);
      const raw = Array.isArray(response.data) ? response.data : (response.data?.data || []);
      setJobsList(
        raw.map((item) => ({
          id: item._id,
          role: item.role,
          company: item.company || 'Local Employer',
          location: item.location || 'Local Area',
          salary: item.salary || 'Negotiable',
          time: item.createdAt
            ? new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
            : 'Today',
          type: item.type || 'Full Time',
          qualification: item.qualification || 'Open to all',
          desc: item.desc || '',
        }))
      );
    } catch (err) {
      console.error('Failed to load jobs list:', err);
      setJobsList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Local Job Portal | GramSathi';
    fetchJobs();
  }, [search]);

  const handleOpenPostModal = () => {
    if (!isAuthenticated) {
      toast('Please log in to post a local job vacancy.');
      navigate('/login');
      return;
    }
    setFormData((prev) => ({
      ...prev,
      location: prev.location || (district && state ? `${district}, ${state}` : ''),
    }));
    setIsModalOpen(true);
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    if (!formData.role.trim() || !formData.company.trim()) {
      toast.error('Please enter job role and employer/shop name.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/jobs', {
        role: formData.role.trim(),
        company: formData.company.trim(),
        location: formData.location.trim(),
        salary: formData.salary.trim() || 'Negotiable',
        type: formData.type,
        qualification: formData.qualification.trim() || 'No strict requirement',
        desc: formData.desc.trim(),
      });
      toast.success('Local job posted live!');
      setIsModalOpen(false);
      setFormData({
        role: '',
        company: '',
        location: district && state ? `${district}, ${state}` : '',
        salary: '',
        type: 'Full Time',
        qualification: '',
        desc: '',
      });
      fetchJobs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post job.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApply = (jobId, jobTitle) => {
    if (appliedJobs.includes(jobId)) return;
    setAppliedJobs((prev) => [...prev, jobId]);
    toast.success(`Applied for ${jobTitle}! Employer will contact you.`);
  };

  const filteredJobs = jobsList.filter(
    (job) =>
      job.role.toLowerCase().includes(search.toLowerCase()) ||
      job.company.toLowerCase().includes(search.toLowerCase()) ||
      job.location.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-3 text-left">
      {/* Unified Compact Header */}
      <header className="bg-card rounded-2xl border border-border p-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white flex items-center justify-center shrink-0">
            <Briefcase className="w-4.5 h-4.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-foreground leading-tight">
              Local Job Portal (स्थानीय नौकरियां)
            </h1>
            <p className="text-[11px] text-muted-foreground">
              Live verified employment & skill-based openings in your area
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenPostModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" /> Post Local Job
        </button>
      </header>

      {/* Search Bar */}
      <div className="bg-card rounded-2xl border border-border p-3 shadow-xs">
        <div className="relative max-w-md">
          <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            placeholder="Search roles, shops, or locations..."
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-background text-xs text-foreground border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">
        <div className="lg:col-span-2 space-y-2.5">
          {loading ? (
            [...Array(3)].map((_, i) => (
              <div key={i} className="bg-card rounded-2xl border border-border p-4 animate-pulse space-y-2">
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
              </div>
            ))
          ) : filteredJobs.length === 0 ? (
            <div className="text-center py-12 px-4 bg-card rounded-2xl border border-dashed border-border space-y-2">
              <Briefcase className="w-7 h-7 mx-auto text-muted-foreground/50" />
              <p className="text-xs font-bold text-foreground">No live local jobs posted yet</p>
              <p className="text-[11px] text-muted-foreground">Shop owners & contractors can post local openings directly.</p>
              <button
                type="button"
                onClick={handleOpenPostModal}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Post First Job
              </button>
            </div>
          ) : (
            filteredJobs.map((job) => (
              <article
                key={job.id}
                onClick={() => setSelectedJob(job)}
                className={`bg-card rounded-2xl border shadow-xs p-3.5 hover:border-emerald-500/50 transition-all cursor-pointer flex justify-between items-center gap-3 ${
                  selectedJob?.id === job.id ? 'border-emerald-600 ring-1 ring-emerald-500/20' : 'border-border'
                }`}
              >
                <div className="flex gap-3 items-center min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                    <Briefcase className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="font-bold text-xs sm:text-sm text-foreground truncate">{job.role}</h2>
                    <p className="text-[11px] text-muted-foreground truncate">{job.company}</p>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-semibold">
                      <span className="flex items-center gap-0.5 truncate"><MapPin className="w-3 h-3 shrink-0" /> {job.location}</span>
                      <span>•</span>
                      <span className="text-purple-600 dark:text-purple-400 font-bold">{job.type}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 space-y-0.5">
                  <div className="text-xs font-black text-emerald-600 dark:text-emerald-400">{job.salary}</div>
                  <div className="text-[9px] text-muted-foreground uppercase font-bold">{job.time}</div>
                  <span className="inline-flex items-center text-[10px] font-bold text-primary">
                    Details <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Right Details Panel */}
        <div className="lg:col-span-1 lg:sticky lg:top-14">
          {selectedJob ? (
            <div className="bg-card rounded-2xl border border-border shadow-xs p-4 space-y-3">
              <div className="flex gap-3 items-center">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-extrabold text-sm text-foreground truncate">{selectedJob.role}</h2>
                  <p className="text-[11px] text-muted-foreground truncate">{selectedJob.company}</p>
                </div>
              </div>

              <div className="space-y-2 pt-2.5 border-t border-border/60 text-xs">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[9px] font-bold uppercase text-muted-foreground block">Location</span>
                    <span className="font-semibold text-foreground">{selectedJob.location}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <IndianRupee className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[9px] font-bold uppercase text-muted-foreground block">Salary</span>
                    <span className="font-extrabold text-emerald-600 dark:text-emerald-400">{selectedJob.salary}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Award className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[9px] font-bold uppercase text-muted-foreground block">{t('jobsPage.qualification')}</span>
                    <span className="font-medium text-foreground">{selectedJob.qualification}</span>
                  </div>
                </div>
              </div>

              {selectedJob.desc && (
                <div className="pt-2.5 border-t border-border/60 space-y-1">
                  <span className="text-[9px] font-bold uppercase text-muted-foreground block">Description</span>
                  <p className="text-xs text-muted-foreground leading-relaxed">{selectedJob.desc}</p>
                </div>
              )}

              <button
                type="button"
                onClick={() => handleApply(selectedJob.id, selectedJob.role)}
                disabled={appliedJobs.includes(selectedJob.id)}
                className={`w-full py-2 text-xs font-bold text-white rounded-xl transition-colors cursor-pointer ${
                  appliedJobs.includes(selectedJob.id)
                    ? 'bg-emerald-600 cursor-default'
                    : 'bg-purple-600 hover:bg-purple-700'
                }`}
              >
                {appliedJobs.includes(selectedJob.id) ? 'Application Submitted ✓' : 'Apply For This Position'}
              </button>
            </div>
          ) : (
            <div className="bg-card rounded-2xl border border-dashed border-border p-6 text-center text-muted-foreground">
              <Briefcase className="w-7 h-7 mx-auto mb-2 opacity-40" />
              <p className="text-xs font-semibold">Select any job card to view qualification, salary & apply.</p>
            </div>
          )}
        </div>
      </div>

      {/* Post Local Job Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-950/60">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl max-w-md w-full p-4 space-y-3 max-h-[90vh] overflow-y-auto thin-scrollbar">
            <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
              <h3 className="text-sm font-extrabold text-foreground">Post a Local Job Vacancy</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-accent text-muted-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePostJob} className="space-y-2.5">
              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Job Role / Title</label>
                <input
                  type="text"
                  placeholder="e.g. Tractor Driver, Shop Helper, Computer Operator"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Employer / Shop Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Kisan Agro Center"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Job Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none"
                  >
                    <option value="Full Time">Full Time</option>
                    <option value="Part Time">Part Time</option>
                    <option value="Contract Basis">Contract / Daily Wage</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Salary / Wage</label>
                  <input
                    type="text"
                    placeholder="e.g. ₹15,000/mo"
                    value={formData.salary}
                    onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Gonda, Uttar Pradesh"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Qualification / Skills</label>
                <input
                  type="text"
                  placeholder="e.g. 10th Pass, Valid Driving License"
                  value={formData.qualification}
                  onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-muted-foreground uppercase mb-1">Job Details</label>
                <textarea
                  rows={2}
                  placeholder="Work timings, contact info, responsibilities..."
                  value={formData.desc}
                  onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
                  className="w-full px-2.5 py-1.5 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                {submitting ? 'Publishing...' : 'Publish Job Live'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobsPage;
