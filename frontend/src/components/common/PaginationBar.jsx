import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const PaginationBar = ({ page = 1, totalPages = 1, total = 0, onPageChange, isHi = false }) => {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/60 text-xs">
      <span className="text-[11px] text-muted-foreground font-medium">
        {isHi ? `पृष्ठ ${page} / ${totalPages} (कुल ${total})` : `Page ${page} of ${totalPages} (${total} total)`}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-secondary text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> {isHi ? 'पिछला' : 'Previous'}
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-secondary text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
        >
          {isHi ? 'अगला' : 'Next'} <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default PaginationBar;
