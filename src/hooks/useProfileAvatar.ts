// Store a personal avatar in a private Supabase Storage bucket.

import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

const BUCKET = 'profile-avatars'
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const ACCEPTED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp'])

// Square-crop and compress before upload to keep private image files small.
async function resizeAvatar(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 448
    canvas.height = 448
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Afbeelding verwerken is niet mogelijk in deze browser.')
    const size = Math.min(bitmap.width, bitmap.height)
    context.drawImage(bitmap, (bitmap.width - size) / 2, (bitmap.height - size) / 2, size, size, 0, 0, 448, 448)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Kon de foto niet verwerken.')), 'image/webp', 0.85)
    })
  } finally {
    bitmap.close()
  }
}

export function useProfileAvatar(session: Session | null) {
  const avatarPath = (session?.user.user_metadata?.tradejournal_avatar_path as string | null | undefined) ?? null
  const userId = session?.user.id ?? null
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const getSignedUrl = useCallback(async (path: string) => {
    const { data, error: signingError } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24)
    if (signingError) throw signingError
    return data.signedUrl
  }, [])

  useEffect(() => {
    let active = true
    if (!userId || !avatarPath || !avatarPath.startsWith(`${userId}/`)) {
      setAvatarUrl(null)
      return
    }
    getSignedUrl(avatarPath).then(url => {
      if (active) setAvatarUrl(url)
    }).catch(() => {
      if (active) setAvatarUrl(null)
    })
    return () => { active = false }
  }, [avatarPath, getSignedUrl, userId])

  const uploadAvatar = useCallback(async (file: File) => {
    if (!userId) throw new Error('Log opnieuw in om je profielfoto aan te passen.')
    if (!ACCEPTED_TYPES.has(file.type)) throw new Error('Kies een JPG-, PNG- of WEBP-afbeelding.')
    if (file.size > MAX_UPLOAD_BYTES) throw new Error('De afbeelding mag maximaal 5 MB zijn.')
    setSaving(true)
    setError(null)
    let uploadedPath: string | null = null
    try {
      const image = await resizeAvatar(file)
      const path = `${userId}/${crypto.randomUUID()}.webp`
      const { error: storageError } = await supabase.storage.from(BUCKET).upload(path, image, { contentType: 'image/webp', cacheControl: '3600', upsert: false })
      if (storageError) throw storageError
      uploadedPath = path
      const url = await getSignedUrl(path)
      const { error: authError } = await supabase.auth.updateUser({ data: { tradejournal_avatar_path: path } })
      if (authError) throw authError
      setAvatarUrl(url)
      if (avatarPath?.startsWith(`${userId}/`)) {
        void supabase.storage.from(BUCKET).remove([avatarPath])
      }
    } catch (cause) {
      if (uploadedPath) await supabase.storage.from(BUCKET).remove([uploadedPath])
      const message = cause instanceof Error ? cause.message : 'Profielfoto uploaden is mislukt.'
      setError(message)
      throw new Error(message)
    } finally {
      setSaving(false)
    }
  }, [avatarPath, getSignedUrl, userId])

  const removeAvatar = useCallback(async () => {
    if (!userId) return
    setSaving(true)
    setError(null)
    try {
      const { error: authError } = await supabase.auth.updateUser({ data: { tradejournal_avatar_path: null } })
      if (authError) throw authError
      setAvatarUrl(null)
      if (avatarPath?.startsWith(`${userId}/`)) {
        void supabase.storage.from(BUCKET).remove([avatarPath])
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Profielfoto verwijderen is mislukt.'
      setError(message)
      throw new Error(message)
    } finally {
      setSaving(false)
    }
  }, [avatarPath, userId])

  return { avatarUrl, saving, error, uploadAvatar, removeAvatar }
}
