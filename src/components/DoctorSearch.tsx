import { useState } from 'react';
import type { Profile } from '../types/database';

interface Props {
  initialDoctors: Profile[];
}

export default function DoctorSearch({ initialDoctors }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todos');

  // Extraemos las categorías únicas de los doctores para el filtro
  const categories = ['Todos', ...new Set(initialDoctors.map(d => d.category))];

  // Lógica de filtrado
  const filteredDoctors = initialDoctors.filter((doc) => {
    const matchesSearch = doc.name.toLowerCase().includes(query.toLowerCase()) || 
                          doc.city.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category === 'Todos' || doc.category === category;
    
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="w-full">
      {/* --- BARRA DE BÚSQUEDA --- */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-8 flex flex-col md:flex-row gap-4">
        <div className="flex-grow relative">
          <span className="absolute left-3 top-3 text-slate-400">🔍</span>
          <input 
            type="text"
            placeholder="Buscar por nombre o ciudad..."
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <select 
          className="p-2 border border-slate-200 rounded-lg text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      {/* --- RESULTADOS --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDoctors.map((doc) => (
          <article key={doc.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow duration-300">
            
            {/* Imagen */}
            <div className="h-32 bg-slate-100 w-full relative">
              {doc.image_url ? (
                <img src={doc.image_url} alt={doc.name} className="w-full h-full object-cover"/>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400">Sin foto</div>
              )}
            </div>

            <div className="p-5">
              <div className="flex justify-between items-start mb-2">
                <span className="bg-teal-50 text-primary text-xs font-bold px-2 py-1 rounded-full uppercase">
                  {doc.category}
                </span>
                {doc.is_verified && (
                  <span className="text-blue-500 text-xs" title="Verificado">✓ Verificado</span>
                )}
              </div>

              <h2 className="text-xl font-bold text-slate-800 mb-1">{doc.name}</h2>
              <p className="text-sm text-slate-500 mb-4">📍 {doc.city}</p>
              
              <a href={`/doctor/${doc.slug}`} className="block w-full text-center bg-primary text-white font-medium py-2 rounded-lg hover:bg-teal-700 transition-colors">
                Ver Perfil
              </a>
            </div>
          </article>
        ))}

        {filteredDoctors.length === 0 && (
          <div className="col-span-full text-center py-10 text-slate-500">
            No encontramos doctores con esa búsqueda. 😢
          </div>
        )}
      </div>
    </div>
  );
}