import { useMemo, useState } from 'react'
import { Header, Footer, BlogCard } from '../components/index.js'
import { useBlogPosts } from '../lib/useContent.js'
import './Blog.css'

export default function Blog() {
  const { posts } = useBlogPosts()
  const categories = useMemo(() => ['All', ...new Set(posts.map((p) => p.category))], [posts])
  const [category, setCategory] = useState('All')

  const filtered = useMemo(() => {
    const items = category === 'All' ? posts : posts.filter((p) => p.category === category)
    return [...items].sort((a, b) => new Date(b.date) - new Date(a.date))
  }, [category, posts])

  return (
    <div className="bnx-page">
      <Header />

      <section className="bnx-blog-hero">
        <div className="bnx-blog-hero__eyebrow">Blog</div>
        <h1 className="bnx-blog-hero__title">Notes from the Bench</h1>
        <p className="bnx-blog-hero__intro">
          Craft notes, buying guides, and the occasional look behind the workshop door — from the
          people building your saddle.
        </p>
      </section>

      <section className="bnx-blog-body">
        <div className="bnx-blog-filters">
          {categories.map((c) => (
            <button
              key={c}
              className={c === category ? 'is-active' : ''}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="bnx-blog-grid">
          {filtered.map((post) => (
            <BlogCard key={post.slug} post={post} />
          ))}
        </div>
      </section>

      <Footer />
    </div>
  )
}
