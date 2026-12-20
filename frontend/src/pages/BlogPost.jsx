import { useMemo } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import { Header, Footer, BuckstitchDivider, ImageSlot, BlogCard, Button } from '../components/index.js'
import { useBlogPosts } from '../lib/useContent.js'
import { useDocumentMeta } from '../hooks/useDocumentMeta.js'
import { resolveImage } from '../data/driveImages.js'
import './BlogPost.css'

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

export default function BlogPost() {
  const { slug } = useParams()
  const { posts, ready } = useBlogPosts()
  const post = posts.find((p) => p.slug === slug)

  const related = useMemo(() => {
    if (!post) return []
    return posts.filter((p) => p.slug !== post.slug && p.category === post.category).slice(0, 3)
  }, [post, posts])

  const fallback = useMemo(() => {
    if (!post || related.length > 0) return []
    return posts.filter((p) => p.slug !== post.slug).slice(0, 3)
  }, [post, related, posts])

  useDocumentMeta(post ? `${post.title} | Balius & Xanthus Saddlery` : undefined, post?.excerpt)

  if (!post && !ready) return <div style={{ padding: '120px 20px', textAlign: 'center', opacity: 0.6 }}>Loading…</div>
  if (!post) return <Navigate to="/blog" replace />

  const relatedPosts = related.length > 0 ? related : fallback

  return (
    <div className="bnx-page">
      <Header />

      <nav className="bnx-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link> / <Link to="/blog">Blog</Link> / {post.title}
      </nav>

      <article>
        <header className="bnx-blog-post__header">
          <div className="bnx-blog-post__category">{post.category}</div>
          <h1 className="bnx-blog-post__title">{post.title}</h1>
          <div className="bnx-blog-post__meta">
            {post.author} · {formatDate(post.date)} · {post.readTime}
          </div>
        </header>

        <div className="bnx-blog-post__photo">
          <ImageSlot
            id={`blog-post-${post.slug}`}
            label={post.title}
            src={resolveImage(post.image)}
            shape="rect"
          />
        </div>

        <div className="bnx-blog-post__body">
          {post.body.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </article>

      <BuckstitchDivider background="var(--leather-espresso)" />

      <section className="section bnx-blog-post__cta">
        <h2>You dream it. We build it.</h2>
        <p>Start a custom order and we&rsquo;ll send the first workshop photo before we&rsquo;re done.</p>
        <Button to="/custom" variant="rawhide">Start a custom order</Button>
      </section>

      {relatedPosts.length > 0 && (
        <section className="section bnx-blog-post__related">
          <h3>More from the blog</h3>
          <div className="bnx-blog-post__related-grid">
            {relatedPosts.map((p) => (
              <BlogCard key={p.slug} post={p} />
            ))}
          </div>
        </section>
      )}

      <Footer />
    </div>
  )
}
