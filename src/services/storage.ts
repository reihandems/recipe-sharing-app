import * as ImagePicker from 'expo-image-picker';

import { getSupabase } from '@/lib/supabase';

export async function pickRecipeImage() {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error('Gallery permission is required.');

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [4, 3],
    quality: 0.8,
  });
  if (result.canceled) return null;
  return result.assets[0];
}

export async function uploadRecipeImage(uri: string) {
  const {
    data: { user },
  } = await getSupabase().auth.getUser();
  if (!user) throw new Error('You must be signed in.');

  const response = await fetch(uri);
  const arrayBuffer = await response.arrayBuffer();
  const fileName = `${user.id}/${Date.now()}.jpg`;
  const { error } = await getSupabase().storage
    .from('recipe-images')
    .upload(fileName, arrayBuffer, {
      contentType: 'image/jpeg',
      upsert: false,
    });
  if (error) throw error;

  const { data } = getSupabase().storage.from('recipe-images').getPublicUrl(fileName);
  return data.publicUrl;
}
