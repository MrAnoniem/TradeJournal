// Hook: keeps personal tags synchronized with Supabase.

import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { TradeTag, TradeTagLink } from '../models/tag'
import { listTags, listTagLinks, createTag, deleteTag } from '../dal/tagRepository'
export function useTradeTags(session: Session | null) {
  const [tags, setTags] = useState<TradeTag[]>([])
  const [links, setLinks] = useState<TradeTagLink[]>([])
  const [tagsError, setTagsError] = useState('')
  const reloadTags = useCallback(async () => {
    if (!session) {
      setTags([]);
      setLinks([]);
      return
    }
    try {
      const [t, l] = await Promise.all([listTags(), listTagLinks()]);
      setTags(t);
      setLinks(l);
      setTagsError('')
    }
    catch (e) { setTagsError(e instanceof Error ? e.message : 'Tags laden mislukt') }
  }, [session])
  useEffect(() => { void reloadTags() }, [reloadTags])
  const addTag = async (name: string, color: string) => {
    if (!session) throw Error('Niet ingelogd');
    const tag = await createTag(session.user.id, name, color);
    await reloadTags();
    return tag
  }
  const removeTag = async (id: string) => {
    await deleteTag(id);
    await reloadTags()
  }
  return { tags, links, tagsError, reloadTags, addTag, removeTag }
}
