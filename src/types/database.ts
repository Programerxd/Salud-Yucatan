// src/types/database.ts

export interface Profile {
  id: string;
  name: string;
  slug: string;
  category: string; // Luego lo cambiaremos a relacion
  city: string;     // Luego lo cambiaremos a relacion
  description: string | null;
  phone: string | null;
  is_verified: boolean;
  image_url: string | null;
}