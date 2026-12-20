import { Link } from 'react-router-dom'
import ImageSlot from './ImageSlot.jsx'
import { resolveImage } from '../data/driveImages.js'
import './BlogCard.css'

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

export default function BlogCard({ post }) {
  return (
    <Link to={`/blog/${post.slug}`} className="bnx-blog-card">
      <div className="bnx-blog-card__photo">
        <ImageSlot
          id={`blog-${post.slug}`}
          label={post.title}
          src={resolveImage(post.image)}
          shape="rect"
        />
      </div>
      <div className="bnx-blog-card__category">{post.category}</div>
      <h3 className="bnx-blog-card__title">{post.title}</h3>
      <p className="bnx-blog-card__excerpt">{post.excerpt}</p>
      <div className="bnx-blog-card__meta">
        {formatDate(post.date)} · {post.readTime}
      </div>
    </Link>
  )
}
