import { supabase } from './supabase';
import type { Favorite } from './types';

export async function getFavorites(parentId: string): Promise<Favorite[]> {
  const { data } = await supabase
    .from('favorites')
    .select('*')
    .eq('parent_id', parentId)
    .order('created_at', { ascending: false });
  return (data ?? []) as Favorite[];
}

export async function isFavorite(parentId: string, teacherId: string): Promise<boolean> {
  const { data } = await supabase
    .from('favorites')
    .select('id')
    .eq('parent_id', parentId)
    .eq('teacher_id', teacherId)
    .maybeSingle();
  return !!data;
}

export async function toggleFavorite(parentId: string, teacherId: string): Promise<boolean> {
  const existing = await isFavorite(parentId, teacherId);
  if (existing) {
    await supabase.from('favorites').delete().eq('parent_id', parentId).eq('teacher_id', teacherId);
    return false;
  }
  await supabase.from('favorites').insert({ parent_id: parentId, teacher_id: teacherId });
  return true;
}
