import { useState } from 'react';
import { supabase } from '../db/supabase';

export default function DoctorForm() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    
    // Enviamos los datos a la tabla nueva
    const { error } = await supabase.from('leads_doctores').insert({
      nombre_doctor: formData.get('nombre'),
      especialidad: formData.get('especialidad'),
      telefono: formData.get('telefono'),
      ciudad: formData.get('ciudad'),
      mensaje: formData.get('mensaje'),
    });

    setLoading(false);

    if (!error) {
      setSuccess(true);
      e.currentTarget.reset(); // Limpiar formulario
    } else {
      alert('Hubo un error al enviar. Intenta de nuevo.');
      console.error(error);
    }
  }

  if (success) {
    return (
      <div className="bg-green-50 border border-green-200 p-8 rounded-xl text-center">
        <div className="text-4xl mb-4">✅</div>
        <h3 className="text-2xl font-bold text-green-800 mb-2">¡Solicitud Recibida!</h3>
        <p className="text-green-700">
          Gracias por tu interés. Revisaremos tu perfil y te contactaremos al número proporcionado en menos de 24 horas.
        </p>
        <button onClick={() => setSuccess(false)} className="mt-6 text-green-600 underline">
          Enviar otra solicitud
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nombre del Especialista</label>
          <input required name="nombre" type="text" className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none" placeholder="Dr. Juan Pérez" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Especialidad</label>
          <input required name="especialidad" type="text" className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none" placeholder="Ej. Dentista, Pediatra..." />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Teléfono (WhatsApp)</label>
          <input required name="telefono" type="tel" className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none" placeholder="999 123 4567" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Ciudad</label>
          <select name="ciudad" className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none">
            <option>Mérida</option>
            <option>Valladolid</option>
            <option>Tizimín</option>
            <option>Oxkutzcab</option>
            <option>Progreso</option>
            <option>Otra</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Mensaje adicional (Opcional)</label>
        <textarea name="mensaje" rows={3} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none" placeholder="Cuéntanos un poco sobre tu consultorio..."></textarea>
      </div>

      <button 
        type="submit" 
        disabled={loading}
        className="w-full bg-primary hover:bg-teal-700 text-white font-bold py-4 rounded-lg transition-colors shadow-md disabled:opacity-50"
      >
        {loading ? 'Enviando...' : 'Solicitar Unirme al Directorio'}
      </button>
      
      <p className="text-xs text-center text-slate-500 mt-4">
        Al enviar, aceptas ser contactado para verificar tu cédula profesional.
      </p>
    </form>
  );
}