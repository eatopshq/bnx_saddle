import { useEffect, useState } from 'react'
import staticPosts from '../data/blog.json'
import { fetchBlogPosts, fetchReviews, fetchSettings } from './api.js'

const byDateDesc = (a, b) => String(b.date).localeCompare(String(a.date))

/**
 * Blog posts: the built-in posts until an admin saves one in the database;
 * from then on the database is the source of truth.
 */
export function useBlogPosts() {
  const [posts, setPosts] = useState([...staticPosts].sort(byDateDesc))
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let live = true
    fetchBlogPosts()
      .then((data) => {
        if (live && data.total > 0) setPosts([...data.posts].sort(byDateDesc))
      })
      .catch(() => {})
      .finally(() => live && setReady(true))
    return () => {
      live = false
    }
  }, [])
  return { posts, ready }
}

/** Approved reviews from the database (website submissions and Facebook reviews added in admin). */
export function useReviews() {
  const [reviews, setReviews] = useState([])
  useEffect(() => {
    let live = true
    fetchReviews()
      .then((data) => live && setReviews(data.reviews || []))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])
  return reviews
}

/** Site-wide settings (currently the homepage top pick). */
export function useSiteSettings() {
  const [settings, setSettings] = useState({ topPickSku: null })
  useEffect(() => {
    let live = true
    fetchSettings()
      .then((data) => live && setSettings(data))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])
  return settings
}
