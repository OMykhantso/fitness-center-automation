import { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
interface GalleryImage {
  id: number;
  title: string;
  image: string;
  category: 'gym' | 'yoga' | 'cardio' | 'weights';
}

interface GalleryProps {
  images: GalleryImage[];
  title?: string;
}

export default function Gallery({ images, title = 'Наша галерея' }: GalleryProps) {
  const [selectedImageId, setSelectedImageId] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const categories = ['gym', 'yoga', 'cardio', 'weights'];
  const categoryLabels = {
    gym: '🏋️ Залу',
    yoga: '🧘 Йога',
    cardio: '🏃 Кардіо',
    weights: '💪 Ваги',
  };

  const filteredImages = selectedCategory
    ? images.filter((img) => img.category === selectedCategory)
    : images;

  const selectedImage = images.find((img) => img.id === selectedImageId);
  const selectedIndex = filteredImages.findIndex((img) => img.id === selectedImageId);

  const handleNext = () => {
    if (selectedIndex < filteredImages.length - 1) {
      setSelectedImageId(filteredImages[selectedIndex + 1].id);
    }
  };

  const handlePrev = () => {
    if (selectedIndex > 0) {
      setSelectedImageId(filteredImages[selectedIndex - 1].id);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-4xl font-bold text-white mb-2">{title}</h2>
        <p className="text-slate-400">Подивіться на наші сучасні помещення та обладнання</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => setSelectedCategory(null)}
          className={`px-4 py-2 rounded-lg font-medium transition-all ${
            selectedCategory === null
              ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          Всі
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              selectedCategory === cat
                ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {categoryLabels[cat as keyof typeof categoryLabels]}
          </button>
        ))}
      </div>

      {/* Gallery Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredImages.map((image) => (
          <div
            key={image.id}
            onClick={() => setSelectedImageId(image.id)}
            className="group relative overflow-hidden rounded-xl cursor-pointer h-64 md:h-72"
          >
            <img
              src={image.image}
              alt={image.title}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
              <div>
                <h3 className="text-white font-bold text-lg">{image.title}</h3>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {selectedImage && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <button
            onClick={() => setSelectedImageId(null)}
            className="absolute top-6 right-6 text-white hover:text-gray-300 transition-colors z-60"
          >
            <X className="w-8 h-8" />
          </button>

          <div className="relative max-w-4xl w-full">
            <img
              src={selectedImage.image}
              alt={selectedImage.title}
              className="w-full rounded-xl max-h-[80vh] object-contain"
            />
            <h3 className="text-white text-2xl font-bold mt-4 text-center">{selectedImage.title}</h3>

            {/* Navigation */}
            {selectedIndex > 0 && (
              <button
                onClick={handlePrev}
                className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-16 bg-white/20 hover:bg-white/40 text-white p-3 rounded-full transition-all"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}
            {selectedIndex < filteredImages.length - 1 && (
              <button
                onClick={handleNext}
                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-16 bg-white/20 hover:bg-white/40 text-white p-3 rounded-full transition-all"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}

            {/* Counter */}
            <p className="text-center text-gray-400 mt-4">
              {selectedIndex + 1} / {filteredImages.length}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
