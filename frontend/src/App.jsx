import { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import CustomCursor from './components/CustomCursor.jsx'
import { trackPageView } from './lib/analytics.js'
import Home from './pages/Home.jsx'
import ProductDetail from './pages/ProductDetail.jsx'
import SaddleCustomizer from './pages/SaddleCustomizer.jsx'
import Collection from './pages/Collection.jsx'
import CustomSaddles from './pages/CustomSaddles.jsx'
import OurStory from './pages/OurStory.jsx'
import SaddleBuilder from './pages/SaddleBuilder.jsx'
import OrderTrack from './pages/OrderTrack.jsx'
import AdminBlog from './admin/AdminBlog.jsx'
import AdminReviews from './admin/AdminReviews.jsx'
import RiddenBy from './pages/RiddenBy.jsx'
import SaddleCare from './pages/SaddleCare.jsx'
import Contact from './pages/Contact.jsx'
import Cart from './pages/Cart.jsx'
import Policies from './pages/Policies.jsx'
import Blog from './pages/Blog.jsx'
import BlogPost from './pages/BlogPost.jsx'
import ComingSoon from './pages/ComingSoon.jsx'
import AdminLayout from './admin/AdminLayout.jsx'
import AdminLogin from './admin/AdminLogin.jsx'
import AdminProducts from './admin/AdminProducts.jsx'
import AdminProductForm from './admin/AdminProductForm.jsx'
import AdminOrders from './admin/AdminOrders.jsx'
import AdminOrderDetail from './admin/AdminOrderDetail.jsx'
import AdminNewsletter from './admin/AdminNewsletter.jsx'
import AdminInvoices from './admin/AdminInvoices.jsx'
import AdminPricing from './admin/AdminPricing.jsx'
import Search from './pages/Search.jsx'
import Account from './pages/Account.jsx'

export default function App() {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')

  useEffect(() => {
    trackPageView(location.pathname + location.search)
  }, [location.pathname, location.search])

  // Start every new page at the top (but keep scroll when only query/filters change).
  useEffect(() => {
    if (location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
  }, [location.pathname, location.hash])

  return (
    <>
      {!isAdmin && <CustomCursor />}
      <Routes>
      <Route path="/" element={<Home />} />

      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminOrders />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="orders/:id" element={<AdminOrderDetail />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="products/new" element={<AdminProductForm />} />
        <Route path="products/:sku" element={<AdminProductForm />} />
        <Route path="newsletter" element={<AdminNewsletter />} />
        <Route path="invoices" element={<AdminInvoices />} />
        <Route path="pricing" element={<AdminPricing />} />
        <Route path="blog" element={<AdminBlog />} />
        <Route path="reviews" element={<AdminReviews />} />
      </Route>

      <Route path="/saddles" element={<Collection mode="saddles" />} />
      <Route path="/saddles/:discipline" element={<Collection mode="saddles" />} />
      <Route path="/popular" element={<Collection mode="popular" />} />
      <Route path="/tack" element={<Collection mode="tack" />} />
      <Route path="/tack/sets" element={<Collection mode="tack" fixedCategory="Tack Set" />} />
      <Route path="/tack/western-bags" element={<Collection mode="tack" fixedCategory="Western Bag" />} />
      <Route path="/in-stock" element={<Collection mode="in-stock" />} />
      <Route path="/search" element={<Search />} />
      <Route path="/account" element={<Account />} />

      <Route path="/product/:sku" element={<ProductDetail />} />
      <Route path="/customize/:sku" element={<SaddleCustomizer />} />

      <Route path="/custom" element={<CustomSaddles />} />
      <Route path="/build" element={<SaddleBuilder />} />
      <Route path="/build/:style" element={<SaddleBuilder />} />
      <Route path="/order/:id" element={<OrderTrack />} />
      <Route path="/story" element={<OurStory />} />
      <Route path="/ridden-by" element={<RiddenBy />} />
      <Route path="/care" element={<SaddleCare />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/blog" element={<Blog />} />
      <Route path="/blog/:slug" element={<BlogPost />} />

      <Route path="/faq" element={<Policies />} />
      <Route path="/shipping-returns" element={<Policies />} />
      <Route path="/product-registration" element={<Policies />} />
      <Route path="/privacy" element={<Policies />} />
      <Route path="/terms" element={<Policies />} />

      <Route path="*" element={<ComingSoon />} />
      </Routes>
    </>
  )
}
