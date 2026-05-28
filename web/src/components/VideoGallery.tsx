import { Play } from 'lucide-react';
interface VideoItem {
  id: number;
  title: string;
  thumbnail: string;
  videoUrl: string;
  duration: string;
}

interface VideoGalleryProps {
  videos: VideoItem[];
  title?: string;
}

export default function VideoGallery({ videos, title = 'Наші відео' }: VideoGalleryProps) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-4xl font-bold text-white mb-2">{title}</h2>
        <p className="text-slate-400">Подивіться як тренуються наші члени</p>
      </div>

      {/* Videos Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {videos.map((video) => (
          <div
            key={video.id}
            className="group relative overflow-hidden rounded-xl h-72 cursor-pointer"
          >
            {/* Thumbnail */}
            <img
              src={video.thumbnail}
              alt={video.title}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
            />

            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

            {/* Play Button */}
            <div className="absolute inset-0 flex items-center justify-center">
              <a
                href={video.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-20 h-20 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-full flex items-center justify-center hover:scale-110 transition-transform duration-300 shadow-lg"
              >
                <Play className="w-8 h-8 text-white fill-white" />
              </a>
            </div>

            {/* Info */}
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent transform translate-y-12 group-hover:translate-y-0 transition-transform duration-300">
              <h3 className="text-white font-bold text-lg mb-2">{video.title}</h3>
              <span className="text-sm text-gray-300">{video.duration}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
