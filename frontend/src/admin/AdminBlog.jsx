import { useEffect, useState } from 'react'
import staticPosts from '../data/blog.json'
import { listBlogPosts, saveBlogPost, deleteBlogPost, importBlogPosts } from '../lib/adminApi.js'
import { useConfirm } from './ConfirmDialog.jsx'
import './admin.css'

const EMPTY = { id: null, slug: '', title: '', category: 'Craft', excerpt: '', body: '', image: '', author: 'BnX Workshop', readTime: '', published: true }

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)

export default function AdminBlog() {
  const [confirm, confirmDialog] = useConfirm()
  const [posts, setPosts] = useState(null)
  const [needsMigration, setNeedsMigration] = useState(false)
  const [editing, setEditing] = useState(null)
  const [slugTouched, setSlugTouched] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function load() {
    return listBlogPosts()
      .then((d) => {
        setPosts(d.posts)
        setNeedsMigration(Boolean(d.needsMigration))
      })
      .catch((e) => setError(e.message))
  }
  useEffect(() => {
    load()
  }, [])

  async function handleImport() {
    setBusy(true)
    setError('')
    try {
      const r = await importBlogPosts(staticPosts)
      setMessage(`Imported ${r.imported} built-in post${r.imported === 1 ? '' : 's'}${r.skipped ? ` (${r.skipped} already there)` : ''}.`)
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  function startEdit(p) {
    setError('')
    setMessage('')
    setSlugTouched(Boolean(p.id))
    setEditing({
      id: p.id,
      slug: p.slug,
      title: p.title,
      category: p.category,
      excerpt: p.excerpt || '',
      body: p.body || '',
      image: p.image || '',
      author: p.author || 'BnX Workshop',
      readTime: p.read_time || '',
      published: p.published,
    })
  }

  async function handleSave(e) {
    e.preventDefault()
    const ok = await confirm(
      editing.published
        ? { title: editing.id ? 'Save and publish changes?' : 'Publish this post?', message: 'It will be visible on the public blog.', confirmLabel: editing.id ? 'Save changes' : 'Publish' }
        : { title: 'Save this draft?', message: 'It stays hidden from the public blog.', confirmLabel: 'Save draft' },
    )
    if (!ok) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      // The first database post replaces the built-in ones, so carry them over first.
      if ((posts || []).length === 0 && !editing.id) await importBlogPosts(staticPosts)
      await saveBlogPost(editing.id, editing)
      setEditing(null)
      setMessage('Saved.')
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(p) {
    const ok = await confirm({ title: `Delete “${p.title}”?`, message: 'This post is removed permanently.', confirmLabel: 'Delete post', danger: true })
    if (!ok) return
    try {
      await deleteBlogPost(p.id)
      setMessage('Deleted.')
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  const set = (k, v) => setEditing((p) => ({ ...p, [k]: v }))

  if (editing) {
    return (
      <div>
        <div className="bnx-admin__title-row">
          <h1>{editing.id ? 'Edit post' : 'New post'}</h1>
          <button className="bnx-admin-btn bnx-admin-btn--secondary" onClick={() => setEditing(null)}>
            Cancel
          </button>
        </div>
        {error && <div className="bnx-admin__error">{error}</div>}
        <form className="bnx-admin-form" onSubmit={handleSave} style={{ maxWidth: 720 }}>
          <label>
            Title
            <input
              value={editing.title}
              required
              maxLength={200}
              onChange={(e) => {
                set('title', e.target.value)
                if (!slugTouched && !editing.id) set('slug', slugify(e.target.value))
              }}
            />
          </label>
          <label>
            Link name (slug)
            <input
              value={editing.slug}
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              title="Lowercase letters, numbers and hyphens"
              onChange={(e) => {
                setSlugTouched(true)
                set('slug', e.target.value.toLowerCase())
              }}
            />
            <small>Shown as /blog/{editing.slug || '…'}. Changing it breaks old links.</small>
          </label>
          <label>
            Category
            <input value={editing.category} list="blog-cats" onChange={(e) => set('category', e.target.value)} />
            <datalist id="blog-cats">
              {['Craft', 'Buying Guide', 'Workshop', 'Saddle Care', 'Behind the Scenes'].map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>
          <label>
            Short summary (shown on the blog list)
            <textarea rows={2} maxLength={400} value={editing.excerpt} onChange={(e) => set('excerpt', e.target.value)} />
          </label>
          <label>
            Article text
            <textarea rows={14} value={editing.body} onChange={(e) => set('body', e.target.value)} />
            <small>Leave a blank line between paragraphs.</small>
          </label>
          <label>
            Cover image path
            <input value={editing.image} placeholder="/images/build-03.jpg" onChange={(e) => set('image', e.target.value)} />
            <small>A file in the site’s images folder, e.g. /images/build-03.jpg, or an https link.</small>
          </label>
          <label>
            Author
            <input value={editing.author} maxLength={80} onChange={(e) => set('author', e.target.value)} />
          </label>
          <label>
            Reading time (optional)
            <input value={editing.readTime} placeholder="5 min read" maxLength={30} onChange={(e) => set('readTime', e.target.value)} />
          </label>
          <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={editing.published} onChange={(e) => set('published', e.target.checked)} />
            Published (visible on the site)
          </label>
          <button className="bnx-admin-btn" type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save post'}
          </button>
        </form>
        {confirmDialog}
      </div>
    )
  }

  return (
    <div>
      <div className="bnx-admin__title-row">
        <h1>Blog</h1>
        <button className="bnx-admin-btn" onClick={() => startEdit(EMPTY)}>
          New post
        </button>
      </div>
      {error && <div className="bnx-admin__error">{error}</div>}
      {message && <div style={{ fontSize: 13.5, marginBottom: 12 }}>{message}</div>}
      {needsMigration && (
        <div className="bnx-admin__error">
          The blog backend needs database migration 004 first — run supabase/migrations/004_content_backend.sql in the Supabase SQL Editor.
        </div>
      )}
      {!posts && !error && <div className="bnx-admin__loading">Loading…</div>}

      {posts && posts.length === 0 && !needsMigration && (
        <div className="bnx-admin__empty">
          <p>The site is currently showing its {staticPosts.length} built-in posts. Import them to edit, unpublish or delete them here.</p>
          <button className="bnx-admin-btn" onClick={handleImport} disabled={busy}>
            {busy ? 'Importing…' : `Import the ${staticPosts.length} built-in posts`}
          </button>
        </div>
      )}

      {posts && posts.length > 0 && (
        <table className="bnx-admin-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Status</th>
              <th>Published</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {posts.map((p) => (
              <tr key={p.id}>
                <td>
                  <button className="bnx-admin-linkbtn" onClick={() => startEdit(p)}>
                    {p.title}
                  </button>
                  <div style={{ fontSize: 12, opacity: 0.6 }}>/blog/{p.slug}</div>
                </td>
                <td>{p.category}</td>
                <td>{p.published ? <span className="bnx-admin__badge bnx-admin__badge--shipped">Published</span> : <span className="bnx-admin__badge">Draft</span>}</td>
                <td>{p.published_at ? new Date(p.published_at).toLocaleDateString() : '—'}</td>
                <td>
                  <button className="bnx-admin-btn bnx-admin-btn--secondary" onClick={() => startEdit(p)}>
                    Edit
                  </button>{' '}
                  <button className="bnx-admin-btn bnx-admin-btn--secondary" onClick={() => handleDelete(p)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {confirmDialog}
    </div>
  )
}
