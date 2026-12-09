import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, Clock, XCircle, ShieldCheck, ArrowLeft } from 'lucide-react';
import api from '../../api/axios';

const VerifyCertificate = () => {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [cert, setCert] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/complaints/verify-certificate/${id}`);
        if (!cancelled) setCert(data?.data || null);
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Certificate record not found');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [id]);

  return (
    <div className="max-w-xl mx-auto px-4 py-8 space-y-4">
      <Link to="/panchayat?tab=certificates" className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Panchayat Portal
      </Link>

      <div className="bg-card rounded-2xl border border-border p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 border-b border-border/60 pb-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-black text-foreground">GramSathi Digital Verification</h1>
            <p className="text-[11px] text-muted-foreground">Ref ID: {(id || '').slice(-8).toUpperCase()}</p>
          </div>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs text-muted-foreground">Verifying certificate record...</div>
        ) : error || !cert ? (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" /> {error || 'Record not found'}
          </div>
        ) : (
          <div className="space-y-3">
            <div className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-bold ${
              ['Approved', 'Completed'].includes(cert.status)
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : cert.status === 'Rejected'
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-700'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-700'
            }`}>
              {['Approved', 'Completed'].includes(cert.status) ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
              <span>Status: {cert.status}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div><span className="text-muted-foreground block text-[10px] uppercase font-bold">Applicant</span><strong>{cert.citizenName}</strong></div>
              <div><span className="text-muted-foreground block text-[10px] uppercase font-bold">Certificate / Scheme</span><strong>{cert.schemeOrCrop}</strong></div>
              <div><span className="text-muted-foreground block text-[10px] uppercase font-bold">Gram Panchayat / District</span><strong>{[cert.village, cert.district, cert.state].filter(Boolean).join(', ') || '—'}</strong></div>
              <div><span className="text-muted-foreground block text-[10px] uppercase font-bold">Last Updated</span><strong>{new Date(cert.updatedAt || cert.createdAt).toLocaleDateString('en-IN')}</strong></div>
            </div>

            {cert.expertReply && (
              <div className="p-2.5 rounded-lg bg-secondary/40 text-xs">
                <span className="text-[10px] font-bold uppercase text-muted-foreground block">Officer Remark</span>
                <span>{cert.expertReply}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default VerifyCertificate;
