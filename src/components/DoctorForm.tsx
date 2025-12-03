import { useState, useEffect, useRef } from 'react';
import { supabase } from '../db/supabase';

// --- TIPOS ---
interface FormData {
  nombre: string;
  especialidad: string;
  telefono: string;
  email: string;
  ciudad: string;
  mensaje: string;
  foto: File | null;
}

interface FormErrors {
  [key: string]: string | undefined;
}

interface TouchedFields {
  [key: string]: boolean;
}

// --- CONSTANTES DE VALIDACIÓN (REGEX) ---
// Solo letras, espacios y acentos. NO números, NO símbolos.
const TEXT_ONLY_REGEX = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s\.]+$/;
// Exactamente 10 dígitos numéricos.
const PHONE_EXACT_REGEX = /^\d{10}$/;
// Validación estándar de email
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export default function DoctorForm() {
  const [formData, setFormData] = useState<FormData>({
    nombre: '',
    especialidad: '',
    telefono: '',
    email: '',
    ciudad: 'Mérida',
    mensaje: '',
    foto: null
  });

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<TouchedFields>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Referencia para limpiar el input file después del envío
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- LÓGICA DE VALIDACIÓN ---
  const validate = (values: FormData): FormErrors => {
    const newErrors: FormErrors = {};

    // 1. Nombre: Solo letras
    if (!values.nombre.trim()) {
      newErrors.nombre = 'El nombre es obligatorio.';
    } else if (values.nombre.length < 3) {
      newErrors.nombre = 'Mínimo 3 caracteres.';
    } 
    else if (!TEXT_ONLY_REGEX.test(values.nombre)) {
      newErrors.nombre = 'No se permiten números ni símbolos especiales.';
    }

    // 2. Especialidad: Solo letras
    if (!values.especialidad.trim()) {
      newErrors.especialidad = 'La especialidad es obligatoria.';
    } else if (!TEXT_ONLY_REGEX.test(values.especialidad)) {
      newErrors.especialidad = 'No se permiten números ni símbolos.';
    }

    // 3. Teléfono: Exactamente 10 números
    if (!values.telefono) {
      newErrors.telefono = 'El teléfono es obligatorio.';
    } else if (!PHONE_EXACT_REGEX.test(values.telefono)) {
      newErrors.telefono = 'Debe ser exactamente de 10 dígitos numéricos.';
    }

    // 4. Email: Formato correcto
    if (!values.email.trim()) {
      newErrors.email = 'El correo es obligatorio.';
    } else if (!EMAIL_REGEX.test(values.email)) {
      newErrors.email = 'Ingresa un correo válido (ej: usuario@dominio.com).';
    }

    // 5. Foto: Obligatoria (Nivel profesional)
    if (!values.foto) {
      newErrors.foto = 'Debes subir una foto de perfil profesional.';
    }

    return newErrors;
  };

  useEffect(() => {
    setErrors(validate(formData));
  }, [formData]);

  // --- HANDLERS ---

  // Maneja cambios en inputs de texto con restricciones en tiempo real
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    // UX: Restricción activa para el TELÉFONO (Bloquea letras y símbolos)
    if (name === 'telefono') {
      const numericValue = value.replace(/\D/g, ''); // Elimina todo lo que no sea dígito
      if (numericValue.length > 10) return; // No permite más de 10 caracteres
      setFormData(prev => ({ ...prev, [name]: numericValue }));
      return;
    }

    // UX: Restricción activa para NOMBRE y ESPECIALIDAD (Bloquea números y símbolos raros)
    if (name === 'nombre' || name === 'especialidad') {
      // Reemplaza cualquier caracter que NO sea letra (a-z, acentos, ñ, punto) o espacio por vacío.
      const textOnlyValue = value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s\.]/g, '');
      setFormData(prev => ({ ...prev, [name]: textOnlyValue }));
      return;
    }

    setFormData(prev => ({ ...prev, [name]: value }));
    if (serverError) setServerError(null);
  };

  // Maneja la subida de la foto
  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    
    if (file) {
      // Validación de tipo
      if (!file.type.startsWith('image/')) {
        alert('Solo se permiten archivos de imagen (JPG, PNG, WEBP).');
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      
      // Validación de tamaño (Max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        alert('La imagen es muy pesada. Máximo 2MB.');
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }

      setFormData(prev => ({ ...prev, foto: file }));
      
      // Crear URL temporal para previsualización
      const objectUrl = URL.createObjectURL(file);
      setPhotoPreview(objectUrl);
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  };

  // --- ENVÍO (SUBMIT) ---
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    
    // Marcar todo como tocado
    const allTouched: TouchedFields = {};
    Object.keys(formData).forEach(key => allTouched[key] = true);
    setTouched(allTouched);

    const currentErrors = validate(formData);
    if (Object.keys(currentErrors).length > 0) return;

    setLoading(true);
    setServerError(null);

    try {
      let publicImageUrl = null;

      // 1. Subir Imagen a Supabase Storage
      if (formData.foto) {
        const fileExt = formData.foto.name.split('.').pop();
        // Generar nombre único limpio
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `solicitudes/${fileName}`;

        // Subir al bucket 'doctors'
        const { error: uploadError } = await supabase.storage
          .from('doctors') 
          .upload(filePath, formData.foto);

        if (uploadError) throw new Error(`Error subiendo imagen: ${uploadError.message}`);

        // Obtener URL pública (Corregido: 'doctors' sin paréntesis extra)
        const { data: urlData } = supabase.storage
          .from('doctors')
          .getPublicUrl(filePath);
          
        publicImageUrl = urlData.publicUrl;
      }

      // 2. Guardar datos en la base de datos
      const { error: dbError } = await supabase.from('leads_doctores').insert({
        nombre_doctor: formData.nombre,
        especialidad: formData.especialidad,
        telefono: formData.telefono,
        email_contacto: formData.email,
        ciudad: formData.ciudad,
        mensaje: formData.mensaje,
        image_url: publicImageUrl // Guardamos la URL de la foto
      });

      if (dbError) throw dbError;

      setSuccess(true);
      setFormData({ nombre: '', especialidad: '', telefono: '', email: '', ciudad: 'Mérida', mensaje: '', foto: null });
      setPhotoPreview(null);
      setTouched({});
      if (fileInputRef.current) fileInputRef.current.value = '';

    } catch (err: any) {
      console.error('Error completo:', err);
      // Mensaje amigable si es error de RLS (seguridad)
      const message = err.message.includes('row-level security') 
        ? 'Error de permisos: Faltan las políticas de seguridad (RLS) en Supabase para permitir la subida pública.'
        : err.message;
      setServerError(message);
    } finally {
      setLoading(false);
    }
  }

  // --- UI ---
  const getInputClass = (fieldName: string) => {
    const base = "w-full p-3 pl-4 border rounded-lg transition-all duration-200 outline-none";
    const isError = touched[fieldName] && errors[fieldName];
    const isValid = touched[fieldName] && !errors[fieldName] && formData[fieldName as keyof FormData] !== '';

    if (isError) return `${base} border-red-300 bg-red-50 text-red-900 focus:ring-2 focus:ring-red-200`;
    if (isValid) return `${base} border-green-300 bg-white focus:ring-2 focus:ring-green-100`;
    return `${base} border-slate-300 bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary`;
  };

  if (success) {
    return (
      <div className="bg-green-50 border border-green-200 p-8 rounded-xl text-center animate-fade-in">
        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">✓</div>
        <h3 className="text-2xl font-bold text-slate-800 mb-2">¡Solicitud Enviada!</h3>
        <p className="text-slate-600 mb-6">Tu perfil está en revisión. Te contactaremos pronto.</p>
        <button onClick={() => setSuccess(false)} className="text-primary font-medium hover:underline">Nueva solicitud</button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {serverError && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg text-red-700 text-sm">
          <strong>Error:</strong> {serverError}
        </div>
      )}

      {/* Sección Foto de Perfil */}
      <div className="flex flex-col items-center justify-center mb-6">
        <div className="relative w-32 h-32 mb-4 group cursor-pointer">
          <div className={`w-full h-full rounded-full overflow-hidden border-4 ${errors.foto && touched.foto ? 'border-red-300' : 'border-slate-100'} shadow-md bg-slate-50 flex items-center justify-center`}>
            {photoPreview ? (
              <img src={photoPreview} alt="Previsualización" className="w-full h-full object-cover" />
            ) : (
              <span className="text-4xl text-slate-300">📷</span>
            )}
          </div>
          
          {/* Overlay para cambiar foto */}
          <label htmlFor="foto-upload" className="absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity rounded-full font-medium text-xs text-center cursor-pointer">
            Cambiar Foto
          </label>
          <input 
            id="foto-upload"
            name="foto"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handlePhotoChange}
            ref={fileInputRef}
          />
        </div>
        
        <p className="text-sm font-medium text-slate-600">Foto de Perfil <span className="text-red-500">*</span></p>
        <p className="text-xs text-slate-400 mt-1">Recomendado: Fondo neutro, rostro visible.</p>
        
        {touched.foto && errors.foto && (
          <p className="text-red-600 text-xs mt-2 animate-slide-down">🚫 {errors.foto}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Nombre */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">Nombre Completo <span className="text-red-500">*</span></label>
          <input 
            name="nombre" 
            type="text" 
            value={formData.nombre}
            onChange={handleChange}
            onBlur={handleBlur}
            className={getInputClass('nombre')}
            placeholder="Ej. Juan Pérez"
          />
          {touched.nombre && errors.nombre && <p className="text-red-600 text-xs mt-1">🚫 {errors.nombre}</p>}
        </div>

        {/* Especialidad */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">Especialidad <span className="text-red-500">*</span></label>
          <input 
            name="especialidad" 
            type="text"
            value={formData.especialidad}
            onChange={handleChange}
            onBlur={handleBlur}
            className={getInputClass('especialidad')}
            placeholder="Ej. Cardiología" 
          />
          {touched.especialidad && errors.especialidad && <p className="text-red-600 text-xs mt-1">🚫 {errors.especialidad}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Teléfono */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">Teléfono (10 dígitos) <span className="text-red-500">*</span></label>
          <input 
            name="telefono" 
            type="tel"
            value={formData.telefono}
            onChange={handleChange}
            onBlur={handleBlur}
            className={getInputClass('telefono')}
            placeholder="9991234567"
            maxLength={10} // Límite duro HTML
            inputMode="numeric" // Teclado numérico en móviles
          />
          {touched.telefono && errors.telefono && <p className="text-red-600 text-xs mt-1">🚫 {errors.telefono}</p>}
        </div>

        {/* Email */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">Correo Electrónico <span className="text-red-500">*</span></label>
          <input 
            name="email" 
            type="email" 
            value={formData.email}
            onChange={handleChange}
            onBlur={handleBlur}
            className={getInputClass('email')}
            placeholder="dr@ejemplo.com" 
          />
          {touched.email && errors.email && <p className="text-red-600 text-xs mt-1">🚫 {errors.email}</p>}
        </div>
      </div>

      {/* Ciudad y Mensaje (Sin cambios mayores, solo clases) */}
      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">Ciudad <span className="text-red-500">*</span></label>
        <div className="relative">
          <select 
            name="ciudad" 
            value={formData.ciudad}
            onChange={handleChange}
            className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary appearance-none bg-white"
          >
            <option>Mérida</option>
            <option>Valladolid</option>
            <option>Tizimín</option>
            <option>Oxkutzcab</option>
            <option>Progreso</option>
            <option>Otra</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500">▼</div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-slate-700 mb-1.5">Mensaje (Opcional)</label>
        <textarea 
          name="mensaje" 
          rows={3} 
          value={formData.mensaje}
          onChange={handleChange}
          className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary resize-none"
          placeholder="Descripción breve..."
        ></textarea>
      </div>

      <button 
        type="submit" 
        disabled={loading}
        className={`w-full py-4 rounded-lg font-bold text-white shadow-md transition-all ${loading ? 'bg-slate-400' : 'bg-primary hover:bg-teal-700'}`}
      >
        {loading ? 'Subiendo datos y foto...' : 'Solicitar Unirme'}
      </button>
    </form>
  );
}