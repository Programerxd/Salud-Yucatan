import { useState } from 'react';
import { supabase } from '../db/supabase';

// Define una interfaz para los errores para mejorar el tipado
interface FormErrors {
  nombre?: string;
  especialidad?: string;
  telefono?: string;
  email?: string;
}

export default function DoctorForm() {
  // Estado para manejar todos los campos del formulario
  const [formData, setFormData] = useState({
    nombre: '',
    especialidad: '',
    telefono: '',
    email: '', // Nuevo campo de email
    ciudad: 'Mérida',
    mensaje: ''
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  // Función de validación centralizada
  const validateForm = () => {
    const newErrors: FormErrors = {};

    // Validación de nombre: obligatorio, longitud mínima y solo letras/espacios
    if (!formData.nombre) {
      newErrors.nombre = 'El nombre es obligatorio.';
    } else if (formData.nombre.length < 3) {
      newErrors.nombre = 'El nombre debe tener al menos 3 caracteres.';
    } else if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(formData.nombre)) {
      newErrors.nombre = 'El nombre solo puede contener letras y espacios.';
    }

    // Validación de especialidad: obligatoria
    if (!formData.especialidad) {
      newErrors.especialidad = 'La especialidad es obligatoria.';
    }

    // Validación de teléfono: obligatorio
    if (!formData.telefono) {
      newErrors.telefono = 'El teléfono es obligatorio.';
    }
    
    // Validación de email: obligatorio y formato válido
    if (!formData.email) {
      newErrors.email = 'El correo electrónico es obligatorio.';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'El formato del correo no es válido.';
    }

    setErrors(newErrors);
    // Devuelve true si el objeto de errores está vacío
    return Object.keys(newErrors).length === 0;
  };

  // Manejador para actualizar el estado en cada cambio de un input
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Manejador del envío del formulario
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    
    // Detiene el envío si la validación falla
    if (!validateForm()) {
      return; 
    }

    setLoading(true);

    // Envía los datos del estado a Supabase
    const { error } = await supabase.from('leads_doctores').insert({
      nombre_doctor: formData.nombre,
      especialidad: formData.especialidad,
      telefono: formData.telefono,
      email_contacto: formData.email, // Añadido el campo de email
      ciudad: formData.ciudad,
      mensaje: formData.mensaje,
    });

    setLoading(false);

    if (!error) {
      setSuccess(true);
      // Limpiar el formulario reseteando el estado
      setFormData({
        nombre: '',
        especialidad: '',
        telefono: '',
        email: '',
        ciudad: 'Mérida',
        mensaje: ''
      });
      setErrors({});
    } else {
      alert('Hubo un error al enviar. Intenta de nuevo.');
      console.error(error);
    }
  }

  // Vista de éxito que se muestra después de un envío correcto
  if (success) {
    return (
      <div className="bg-green-50 border border-green-200 p-8 rounded-xl text-center">
        <div className="text-4xl mb-4">✅</div>
        <h3 className="text-2xl font-bold text-green-800 mb-2">¡Solicitud Recibida!</h3>
        <p className="text-green-700">
          Gracias por tu interés. Revisaremos tu perfil y te contactaremos en menos de 24 horas.
        </p>
        <button onClick={() => setSuccess(false)} className="mt-6 text-green-600 underline">
          Enviar otra solicitud
        </button>
      </div>
    );
  }

  // Renderizado del formulario
  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nombre del Especialista</label>
          <input 
            name="nombre" 
            type="text" 
            value={formData.nombre}
            onChange={handleChange}
            className={`w-full p-3 border rounded-lg focus:ring-2 focus:outline-none ${errors.nombre ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-primary'}`}
            placeholder="Dr. Juan Pérez" 
          />
          {errors.nombre && <p className="text-red-600 text-sm mt-1">{errors.nombre}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Especialidad</label>
          <input 
            name="especialidad" 
            type="text"
            value={formData.especialidad}
            onChange={handleChange}
            className={`w-full p-3 border rounded-lg focus:ring-2 focus:outline-none ${errors.especialidad ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-primary'}`}
            placeholder="Ej. Dentista, Pediatra..." 
          />
          {errors.especialidad && <p className="text-red-600 text-sm mt-1">{errors.especialidad}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Teléfono (WhatsApp)</label>
          <input 
            name="telefono" 
            type="tel"
            value={formData.telefono}
            onChange={handleChange}
            className={`w-full p-3 border rounded-lg focus:ring-2 focus:outline-none ${errors.telefono ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-primary'}`}
            placeholder="999 123 4567" 
          />
          {errors.telefono && <p className="text-red-600 text-sm mt-1">{errors.telefono}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Correo Electrónico</label>
          <input 
            name="email" 
            type="email" 
            value={formData.email}
            onChange={handleChange}
            className={`w-full p-3 border rounded-lg focus:ring-2 focus:outline-none ${errors.email ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-primary'}`}
            placeholder="ejemplo@correo.com" 
          />
          {errors.email && <p className="text-red-600 text-sm mt-1">{errors.email}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Ciudad</label>
          <select 
            name="ciudad" 
            value={formData.ciudad}
            onChange={handleChange}
            className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none"
          >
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
        <textarea 
          name="mensaje" 
          rows={3} 
          value={formData.mensaje}
          onChange={handleChange}
          className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:outline-none" 
          placeholder="Cuéntanos un poco sobre tu consultorio..."
        ></textarea>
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