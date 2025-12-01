import { useEffect, useState } from 'react';
import { supabase } from '../db/supabase';

export default function AdminDashboard() {
    const [leads, setLeads] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // 1. Cargar las solicitudes al entrar
    useEffect(() => {
        fetchLeads();
    }, []);

    async function fetchLeads() {
        // Solo traemos los que NO están aprobados
        const { data } = await supabase
            .from('leads_doctores')
            .select('*')
            .neq('estado', 'aprobado') 
            .order('created_at', { ascending: false });
        
        setLeads(data || []);
        setLoading(false);
    }

   // 2. Lógica para APROBAR un doctor (VERSIÓN MEJORADA)
    async function approveLead(lead: any) {
        const confirmacion = confirm(`¿Seguro que quieres aprobar a ${lead.nombre_doctor}?`);
        if (!confirmacion) return;

        console.log("Intentando aprobar a:", lead); // Para depurar

        // A. Generar Slug ÚNICO (Agregamos milisegundos para que nunca se repita)
        // Ejemplo: juan-perez-17453920
        const slugBase = lead.nombre_doctor.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
        const uniqueSlug = `${slugBase}-${Date.now()}`;

        // B. Insertar en la tabla OFICIAL (profiles)
        const { data, error: insertError } = await supabase.from('profiles').insert({
            name: lead.nombre_doctor,
            slug: uniqueSlug,
            category: lead.especialidad,
            city: lead.ciudad || "Mérida", // Valor por defecto si viene vacío
            phone: lead.telefono,
            description: lead.mensaje || "Descripción pendiente...",
            is_verified: true, 
            is_premium: false,
            // Asegúrate de mandar null si no hay imagen, no undefined
            image_url: null 
        }).select(); // .select() es importante para confirmar que se guardó

        // C. MANEJO DE ERRORES (¡Mira la consola si falla!)
        if (insertError) {
            console.error("❌ Error de Supabase:", insertError);
            alert('ERROR: No se pudo guardar el perfil. Revisa la consola (F12) para más detalles.\n\nMensaje: ' + insertError.message);
            return;
        }

        console.log("✅ Perfil creado:", data);

        // D. Marcar el lead como APROBADO en la tabla vieja
        const { error: updateError } = await supabase
            .from('leads_doctores')
            .update({ estado: 'aprobado' })
            .eq('id', lead.id);

        if (updateError) {
            console.error("Error actualizando lead:", updateError);
        }

        // E. Éxito
        alert('¡Doctor publicado exitosamente! 🎉\n\nNOTA: Recuerda reiniciar el servidor para verlo en la web pública.');
        fetchLeads();
    }

    // 3. Lógica para RECHAZAR/ARCHIVAR
    async function archiveLead(id: string) {
        if (!confirm('¿Archivar esta solicitud?')) return;
        
        await supabase.from('leads_doctores').update({ estado: 'archivado' }).eq('id', id);
        fetchLeads();
    }

    // 4. LOGOUT
    async function handleLogout() {
        await supabase.auth.signOut();
        window.location.href = '/login';
    }

    if (loading) return <div className="p-10 text-center">Cargando panel...</div>;

    return (
        <div className="min-h-screen bg-slate-50 p-6">
            <div className="max-w-6xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl font-bold text-slate-900">Panel de Administración</h1>
                    <button onClick={handleLogout} className="text-red-600 hover:text-red-800 font-medium">
                        Cerrar Sesión
                    </button>
                </div>

                <div className="bg-white rounded-xl shadow border border-slate-200 overflow-hidden">
                    <div className="p-6 border-b border-slate-200 bg-slate-50">
                        <h2 className="font-bold text-lg">Solicitudes Pendientes ({leads.length})</h2>
                    </div>

                    {leads.length === 0 ? (
                        <div className="p-10 text-center text-slate-500">No hay solicitudes nuevas hoy. 😴</div>
                    ) : (
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="text-sm text-slate-500 border-b border-slate-100">
                                    <th className="p-4 font-medium">Fecha</th>
                                    <th className="p-4 font-medium">Doctor</th>
                                    <th className="p-4 font-medium">Especialidad/Ciudad</th>
                                    <th className="p-4 font-medium">Teléfono</th>
                                    <th className="p-4 font-medium text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {leads.map((lead) => (
                                    <tr key={lead.id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                                        <td className="p-4 text-sm text-slate-400">
                                            {new Date(lead.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="p-4 font-medium text-slate-900">{lead.nombre_doctor}</td>
                                        <td className="p-4 text-slate-600">
                                            <span className="block text-sm font-bold">{lead.especialidad}</span>
                                            <span className="text-xs">{lead.ciudad}</span>
                                        </td>
                                        <td className="p-4 text-slate-600 font-mono text-sm">{lead.telefono}</td>
                                        <td className="p-4 text-right space-x-2">
                                            <button 
                                                onClick={() => archiveLead(lead.id)}
                                                className="px-3 py-1 text-xs font-medium text-slate-500 hover:text-red-600 border border-slate-200 rounded"
                                            >
                                                Archivar
                                            </button>
                                            <button 
                                                onClick={() => approveLead(lead)}
                                                className="px-3 py-1 text-xs font-bold text-white bg-green-600 hover:bg-green-700 rounded shadow-sm"
                                            >
                                                Aprobar ✅
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}