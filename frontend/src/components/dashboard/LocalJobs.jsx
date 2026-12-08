import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../api/axios';

const PER_PAGE = 3;

const LocalJobs = () => {
  const { t } = useTranslation();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        setLoading(true);
        const response = await api.get('/jobs?limit=12');
        let data = [];
        if (response.data) {
          data = Array.isArray(response.data)
            ? response.data
            : (response.data?.data || response.data?.jobs || []);
        }

        if (data && data.length > 0) {
          setJobs(data.map(job => ({
            role: job.role || job.title,
            company: job.company || job.employerName || 'Local Employer',
            location: job.location || 'Local District',
            salary: job.salary || (job.wage ? `₹${job.wage}` : '₹15,000'),
            time: job.createdAt ? new Date(job.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Today',
          })));
        } else {
          setJobs([]);
        }
      } catch (err) {
        console.error('Failed to load jobs:', err);
        setJobs([]);
      } finally {
        setLoading(false);
      }
    };
    fetchJobs();
  }, []);

  return (
    <div className="bg-card rounded-2xl border border-border shadow-xs p-3.5 flex flex-col h-full">
      
      {/* ── Header ── */}
      <header className="flex justify-between items-center border-b border-border/60 pb-2 mb-2 shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-purple-50 dark:bg-purple-950/40 rounded-xl text-purple-600 dark:text-purple-400">
            <Briefcase className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-foreground text-sm leading-tight">
              {t('dashboard.jobs', 'Local Jobs & Vacancies')}
            </h3>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">Verified Rural Openings</span>
          </div>
        </div>
        <Link to="/jobs" className="text-xs font-bold text-primary hover:underline">{t('dashboard.viewMore')}</Link>
      </header>

      {/* ── Jobs List Area ── */}
      <div className="flex-1 space-y-2 overflow-y-auto no-scrollbar py-1">
        {loading ? (
          <div className="space-y-2.5 py-1">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex justify-between items-center animate-pulse py-2 border-b border-border/40">
                <div className="flex gap-3 items-center w-2/3">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-900 shrink-0"></div>
                  <div className="space-y-1.5 w-full">
                    <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-3/4"></div>
                    <div className="h-2.5 bg-slate-200 dark:bg-slate-800 rounded w-1/2"></div>
                  </div>
                </div>
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-16 shrink-0"></div>
              </div>
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground space-y-1">
            <Briefcase className="w-6 h-6 mx-auto opacity-40" />
            <p className="text-xs font-semibold">No live job openings posted yet</p>
          </div>
        ) : (
          jobs.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((job, idx) => (
            <Link
              key={idx}
              to="/jobs"
              className="flex items-center justify-between gap-2.5 p-2 rounded-xl border border-border/60 hover:border-purple-300 dark:hover:border-purple-900/60 hover:bg-accent/50 transition-colors"
            >
              <div className="flex gap-2.5 items-center min-w-0 flex-1">
                <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0 border border-purple-200/40">
                  <Briefcase className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-extrabold text-[11px] text-slate-800 dark:text-slate-200 truncate leading-snug">
                    {job.role}
                  </h4>
                  <div className="flex items-center gap-1.5 text-[9px] text-slate-500 dark:text-slate-400 mt-0.5">
                    <span className="truncate">{job.company}</span>
                    <span className="shrink-0">•</span>
                    <span className="truncate text-slate-400">{job.location}</span>
                  </div>
                </div>
              </div>
              
              <div className="text-right shrink-0">
                <div className="text-[11px] font-black text-emerald-600 dark:text-emerald-400">
                  {job.salary}
                  {!/\/|\bmo\b|month/i.test(String(job.salary || '')) && (
                    <span className="text-[8px] text-slate-400 font-medium">/mo</span>
                  )}
                </div>
                <div className="text-[8px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                  {job.time}
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
      
      {/* ── Footer Pagination ── */}
      <footer className="pt-2 border-t border-border/40 mt-3 shrink-0 flex items-center justify-between">
        <span className="text-[10px] font-bold text-muted-foreground">
          {jobs.length > 0 ? `${page + 1} / ${Math.max(1, Math.ceil(jobs.length / PER_PAGE))}` : '0 / 0'}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            aria-label="Previous jobs"
            className="p-1.5 rounded-lg border border-border bg-secondary/60 hover:bg-accent text-foreground disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPage((p) => (p + 1 < Math.ceil(jobs.length / PER_PAGE) ? p + 1 : p))}
            disabled={page + 1 >= Math.ceil(jobs.length / PER_PAGE)}
            aria-label="Next jobs"
            className="p-1.5 rounded-lg border border-border bg-secondary/60 hover:bg-accent text-foreground disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </footer>
    </div>
  );
};

export default LocalJobs;
