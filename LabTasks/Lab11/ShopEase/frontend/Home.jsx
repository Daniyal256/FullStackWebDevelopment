import React, { useEffect, useState } from 'react';
import { filterProducts, money, request } from './store';
import { Hero, Story } from './Marketing';
export function AddButton({shop, product, children = 'Add to Cart'}) {
  const { busy, mutateCart, notify } = shop;
  async function add() {
    if (await mutateCart('/cart', 'POST', {productId: product.id, quantity: 1})) notify(`${product.name} added to cart.`);
  }
  return <button className="btn btn-p" disabled={busy || !product.stock} onClick={add}>{product.stock ? children : 'Sold out'}</button>;
}
export function ProductCard({shop, product}) {
  return <div className="col-6 col-md-4 col-lg-3"><article className="pcard h-100 d-flex flex-column">
    {product.imageUrl && <img className="product-image" src={product.imageUrl} alt={product.name} loading="lazy"/>}
    <div className="p-3 d-flex flex-column flex-grow-1"><small className="text-secondary text-capitalize">{product.category}</small><h3 className="fs-6 fw-bold mt-2">{product.name}</h3>
    <p className="fw-bold mt-auto">{money(product.price)}</p><AddButton shop={shop} product={product}/></div></article></div>;
}
export default function Home({shop}) {
  const { notify } = shop;
  const [products, setProducts] = useState([]), [categories, setCategories] = useState([]);
  const [query, setQuery] = useState(''), [category, setCategory] = useState(''), [sort, setSort] = useState('name');
  const [loading, setLoading] = useState(true), [failed, setFailed] = useState(false);
  async function load() {
    setLoading(true); setFailed(false);
    try { const [p,c] = await Promise.all([request('/products'), request('/categories')]); setProducts(p); setCategories(c); }
    catch (error) { setFailed(true); notify(error.message, true); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  const shown = filterProducts(products, query, category, sort);
  const featured = products.find(p => p.id === '1');
  return <>
    <Hero/>
    <section id="categories" className="container py-5"><h2 className="fw-bold">Shop by Category</h2><div className="d-flex flex-wrap gap-2 mt-3">
      <button className={`btn ${!category ? 'btn-p' : 'btn-outline-secondary'}`} aria-pressed={!category} onClick={()=>setCategory('')}>All products</button>
      {categories.map(c => <button className={`btn text-capitalize ${category === c ? 'btn-p' : 'btn-outline-secondary'}`} aria-pressed={category === c} key={c} onClick={()=>setCategory(c)}>{c}</button>)}</div></section>
    {featured && <section id="featured-deal" className="bg-white border-top border-bottom py-5"><div className="container"><div className="row align-items-center g-4"><div className="col-md-6"><span className="badge bg-success">Featured Deal</span><h2 className="mt-3">{featured.name}</h2><p className="fs-3 fw-bold">{money(featured.price)}</p><AddButton shop={shop} product={featured}>Claim Deal &amp; Add to Cart</AddButton></div><div className="col-md-6">{featured.imageUrl && <img src={featured.imageUrl} alt={featured.name} className="img-fluid rounded-4" style={{maxHeight:340}}/>}</div></div></div></section>}
    <section id="popular" className="container py-5"><h2 className="fw-bold">Popular Products</h2><div className="row g-3 mb-4"><div className="col-md-8"><label htmlFor="search" className="form-label">Search products</label><input id="search" className="form-control" placeholder="Search gear, gadgets…" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="col-md-4"><label htmlFor="sort" className="form-label">Sort by</label><select id="sort" className="form-select" value={sort} onChange={e=>setSort(e.target.value)}><option value="name">Name</option><option value="low">Price: Low to High</option><option value="high">Price: High to Low</option></select></div></div>
    {loading ? <p role="status">Loading products…</p> : failed ? <button className="btn btn-p" onClick={load}>Retry loading products</button> : shown.length ? <div className="row g-4">{shown.map(p=><ProductCard shop={shop} key={p.id} product={p}/>)}</div> : <p role="status">No products match your search.</p>}</section>
    <Story/>
  </>;
}
