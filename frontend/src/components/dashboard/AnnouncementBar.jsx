import React, { useState, useEffect } from 'react';
import { Megaphone, ExternalLink } from 'lucide-react';
import api from '../../api/axios';

const AnnouncementBar = ({ village }) => {
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const villageParam = village ? `?village=${encodeURIComponent(village)}` : '';
        const response = await api.get(`/dashboard/announcements${villageParam}`);
        setAnnouncements(response.data || []);
      } catch (error) {
        console.error('Failed to load announcements:', error);
      }
    };
    fetchAnnouncements();
  }, [village]);

  if (announcements.length === 0) return null;

  return (
    <div className="bg-amber-500 text-white py-1.5 px-3 rounded-xl shadow-xs relative overflow-hidden flex items-center border border-amber-600/30">
      <div className="flex items-center gap-1.5 font-bold text-[10px] uppercase bg-amber-700/80 px-2 py-0.5 rounded-md tracking-wider shrink-0 z-10">
        <Megaphone size={11} className="shrink-0" />
        Notice
      </div>
      <div className="w-full overflow-hidden whitespace-nowrap relative ml-2.5">
        <div className="inline-block animate-[marquee_28s_linear_infinite] pl-[100%] text-xs font-medium">
          {announcements.map((ann) => (
            <span key={ann._id} className="mr-12">
              <strong className="font-bold">{ann.title}:</strong> {ann.content}
              {ann.link && (
                <a
                  href={ann.link}
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-amber-100 ml-1 inline-flex items-center gap-0.5 font-bold"
                >
                  Details <ExternalLink size={10} />
                </a>
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AnnouncementBar;
