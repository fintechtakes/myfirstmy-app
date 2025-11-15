import { supabase } from './supabaseClient'

export async function uploadImage(file: File, userId: string, requestId?: string): Promise<string> {
  const fileExt = file.name.split('.').pop()
  const fileName = `${userId}/${requestId || 'temp'}/${Date.now()}.${fileExt}`
  const filePath = `request-images/${fileName}`

  const { error: uploadError, data } = await supabase.storage
    .from('request-images')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false
    })

  if (uploadError) {
    throw uploadError
  }

  const { data: { publicUrl } } = supabase.storage
    .from('request-images')
    .getPublicUrl(data.path)

  return publicUrl
}

export async function deleteImage(imageUrl: string): Promise<void> {
  // Extract the path from the full URL
  const urlParts = imageUrl.split('/request-images/')
  if (urlParts.length !== 2) {
    throw new Error('Invalid image URL')
  }

  const filePath = urlParts[1]

  const { error } = await supabase.storage
    .from('request-images')
    .remove([filePath])

  if (error) {
    throw error
  }
}

