import { Star } from 'lucide-react';
interface Testimonial {
  id: number;
  name: string;
  avatar: string;
  role: string;
  text: string;
  rating: number;
  result: string;
}

interface TestimonialsProps {
  testimonials: Testimonial[];
  title?: string;
}

export default function Testimonials({ testimonials, title = 'Відгуки членів' }: TestimonialsProps) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-4xl font-bold text-white mb-2">{title}</h2>
        <p className="text-slate-400">Дивіться як наші члени трансформують своє життя</p>
      </div>

      {/* Testimonials Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {testimonials.map((testimonial) => (
          <div
            key={testimonial.id}
            className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-6 border border-slate-700/50 hover:border-blue-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/10"
          >
            {/* Rating */}
            <div className="flex space-x-1 mb-4">
              {Array.from({ length: testimonial.rating }).map((_, i) => (
                <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
              ))}
              {Array.from({ length: 5 - testimonial.rating }).map((_, i) => (
                <Star key={i} className="w-5 h-5 text-slate-600" />
              ))}
            </div>

            {/* Quote */}
            <p className="text-slate-300 mb-6 italic">"{testimonial.text}"</p>

            {/* Result */}
            <div className="bg-gradient-to-r from-green-900/30 to-emerald-900/30 border border-green-700/30 rounded-lg p-3 mb-4">
              <p className="text-green-300 text-sm font-semibold">{testimonial.result}</p>
            </div>

            {/* Author */}
            <div className="flex items-center space-x-4">
              <img
                src={testimonial.avatar}
                alt={testimonial.name}
                className="w-12 h-12 rounded-full object-cover border-2 border-blue-500"
              />
              <div>
                <h4 className="text-white font-bold">{testimonial.name}</h4>
                <p className="text-slate-400 text-sm">{testimonial.role}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
