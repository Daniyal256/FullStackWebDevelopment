import React from 'react';

// Original storefront content, rendered as basic React components.
export function Hero() {
  return <><section id="hero" className="py-5" style={{"background": "linear-gradient(180deg,var(--pl) 0%,var(--body-bg) 100%)"}}>
  <div className="container">
    <div className="row align-items-center g-5">
      <div className="col-lg-6">
        <div className="d-inline-flex align-items-center gap-2 px-3 py-1.5 rounded-pill mb-3 border bg-white shadow-sm">
          <i className="bi bi-award-fill" style={{"color": "var(--p)"}}></i>
          <span className="small fw-bold text-dark">Designed for Everyday Living in Pakistan</span>
        </div>
        <h1 className="fw-extrabold display-5 mb-3" style={{"fontWeight": "800", "lineHeight": "1.15", "letterSpacing": "-0.5px"}}>
          Curated Essentials.<br/><span style={{"color": "var(--p)"}}>Zero Compromise.</span>
        </h1>
        <p className="text-secondary lead fs-6 mb-4 pe-lg-3">
          High-performance electronics, active footwear, and weather-resistant travel gear without inflated import markups. Lab-tested and shipped directly across Pakistan with Cash on Delivery.
        </p>
        <div className="d-flex gap-3 flex-wrap mb-4">
          <a href="#popular" className="btn btn-p px-4 py-2.5 shadow-sm">Explore Collection <i className="bi bi-arrow-down-short ms-1"></i></a>
          <a href="#story" className="btn btn-op px-4 py-2.5">Read Our Story</a>
        </div>
        <div className="row g-3 pt-3 border-top" style={{"borderColor": "#e7e5e4"}}>
          <div className="col-4"><div className="fw-bold fs-5 text-dark">50,000+</div><div className="text-secondary" style={{"fontSize": "0.75rem"}}>Orders Delivered</div></div>
          <div className="col-4 border-start ps-3" style={{"borderColor": "#e7e5e4"}}><div className="fw-bold fs-5 text-dark">4.8 / 5.0</div><div className="text-secondary" style={{"fontSize": "0.75rem"}}>Verified Rating</div></div>
          <div className="col-4 border-start ps-3" style={{"borderColor": "#e7e5e4"}}><div className="fw-bold fs-5 text-dark">Free COD</div><div className="text-secondary" style={{"fontSize": "0.75rem"}}>Nationwide Delivery</div></div>
        </div>
      </div>
      <div className="col-lg-6">
        <div className="position-relative">
          <img src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=900&q=80" alt="Showcase" className="img-fluid rounded-4 shadow-lg w-100" style={{"maxHeight": "400px", "objectFit": "cover"}}/>
          <div className="position-absolute bottom-0 start-0 m-3 p-3 bg-white rounded-3 shadow-lg border d-none d-sm-flex align-items-center gap-3" style={{"maxWidth": "260px"}}>
            <div className="rounded-circle d-flex align-items-center justify-content-center text-white" style={{"width": "40px", "height": "40px", "background": "var(--p)", "flexShrink": "0"}}>
              <i className="bi bi-lightning-charge-fill"></i>
            </div>
            <div className="small"><div className="fw-bold text-dark">2–3 Days Fast Dispatch</div><div className="text-secondary" style={{"fontSize": "0.74rem"}}>Karachi, Lahore, Islamabad &amp; all cities</div></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<section className="py-4 bg-white border-top border-bottom">
  <div className="container">
    <div className="row g-4 text-center">
      <div className="col-6 col-md-3"><i className="bi bi-shield-check fs-3 d-block mb-1" style={{"color": "var(--p)"}}></i><h6 className="fw-bold mb-1 text-dark">100% Genuine</h6><p className="text-secondary small mb-0">Certified makers</p></div>
      <div className="col-6 col-md-3"><i className="bi bi-cash-stack fs-3 d-block mb-1" style={{"color": "var(--p)"}}></i><h6 className="fw-bold mb-1 text-dark">Cash on Delivery</h6><p className="text-secondary small mb-0">Pay at doorstep</p></div>
      <div className="col-6 col-md-3"><i className="bi bi-arrow-repeat fs-3 d-block mb-1" style={{"color": "var(--p)"}}></i><h6 className="fw-bold mb-1 text-dark">7-Day Returns</h6><p className="text-secondary small mb-0">Hassle-free policy</p></div>
      <div className="col-6 col-md-3"><i className="bi bi-whatsapp fs-3 d-block mb-1" style={{"color": "var(--p)"}}></i><h6 className="fw-bold mb-1 text-dark">WhatsApp Support</h6><p className="text-secondary small mb-0">+92 300 1234567</p></div>
    </div>
  </div>
</section>

</>;
}

export function Story() {
  return <><section id="story" className="py-5 bg-white border-top border-bottom">
  <div className="container">
    <div className="row align-items-center g-5">
      <div className="col-lg-6">
        <span className="badge px-3 py-1.5 rounded-pill mb-2 fw-bold text-uppercase" style={{"background": "var(--pl)", "color": "var(--p)", "border": "1px solid var(--p)", "fontSize": "0.7rem"}}>
          Our Transparent Promise
        </span>
        <h2 className="fw-bold text-dark mb-3">Why Over 50,000 Pakistanis Shop With Us</h2>
        <p className="text-secondary small mb-3" style={{"lineHeight": "1.7"}}>
          Shopping online shouldn't feel like a gamble. We partner directly with ISO-certified makers, verify every piece through our 8-point physical check, and dispatch directly from Karachi and Islamabad warehouses.
        </p>
        <div className="row g-3 pt-2">
          <div className="col-sm-6"><div className="p-3 rounded-3 border bg-light"><div className="fw-bold small text-dark mb-1"><i className="bi bi-truck text-success me-1"></i>Tracked Dispatch</div><div className="text-secondary" style={{"fontSize": "0.75rem"}}>Courier tracking SMS on shipment</div></div></div>
          <div className="col-sm-6"><div className="p-3 rounded-3 border bg-light"><div className="fw-bold small text-dark mb-1"><i className="bi bi-shield-check me-1" style={{"color": "var(--p)"}}></i>Real 7-Day Returns</div><div className="text-secondary" style={{"fontSize": "0.75rem"}}>Easy return without disputes</div></div></div>
        </div>
      </div>
      <div className="col-lg-6">
        <div className="p-4 rounded-4 shadow-sm border" style={{"background": "var(--pl)", "borderColor": "var(--nav-border)"}}>
          <div className="d-flex align-items-center gap-3 mb-3">
            <div className="rounded-circle d-flex align-items-center justify-content-center text-white" style={{"width": "44px", "height": "44px", "background": "var(--p)"}}><i className="bi bi-quote fs-4"></i></div>
            <div><div className="fw-bold text-dark">Our Mission Statement</div><div className="text-secondary small">Authentic. Affordable. Accessible.</div></div>
          </div>
          <p className="text-secondary small fst-italic mb-3">"We founded ShopEase to deliver premium-grade lifestyle products at fair Pakistani prices without cutting corners on durability or customer care."</p>
          <div className="fw-bold small text-dark">— Founders &amp; Quality Team, ShopEase</div>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="reviews" className="py-5">
  <div className="container">
    <div className="text-center mb-5">
      <span className="fw-bold small text-uppercase" style={{"color": "var(--p)", "letterSpacing": "0.8px"}}>Verified Feedback</span>
      <h2 className="fw-bold fs-3 text-dark">Trusted Across Every City in Pakistan</h2>
      <p className="text-secondary small">Real buyer stories from Karachi, Lahore, and Islamabad.</p>
    </div>
    <div className="row g-4">
      <div className="col-md-4">
        <div className="rev-card h-100">
          <div className="stars small mb-2">★★★★★</div>
          <p className="text-secondary small mb-3">"Headphones arrived in Karachi within 48h. Crystal clear sound and battery lasts 3 work days. Impressed with the packaging!"</p>
          <div className="d-flex align-items-center gap-2">
            <div className="rounded-circle text-white fw-bold d-flex align-items-center justify-content-center small" style={{"width": "34px", "height": "34px", "background": "var(--p)"}}>A</div>
            <div><div className="fw-semibold small text-dark">Ahmed Raza</div><div className="text-secondary" style={{"fontSize": "0.72rem"}}>Karachi &middot; Verified Buyer</div></div>
          </div>
        </div>
      </div>
      <div className="col-md-4">
        <div className="rev-card h-100">
          <div className="stars small mb-2">★★★★★</div>
          <p className="text-secondary small mb-3">"Smart watch syncs instantly with Android and iPhone. Looks like a 30k device for less than half. Very happy with Lahore delivery."</p>
          <div className="d-flex align-items-center gap-2">
            <div className="rounded-circle text-white fw-bold d-flex align-items-center justify-content-center small" style={{"width": "34px", "height": "34px", "background": "var(--p)"}}>S</div>
            <div><div className="fw-semibold small text-dark">Sara Khan</div><div className="text-secondary" style={{"fontSize": "0.72rem"}}>Lahore &middot; Verified Buyer</div></div>
          </div>
        </div>
      </div>
      <div className="col-md-4">
        <div className="rev-card h-100">
          <div className="stars small mb-2">★★★★★</div>
          <p className="text-secondary small mb-3">"Running shoes are lightweight and cushioned for morning jogs in F-9 Islamabad. Cash on delivery was seamless."</p>
          <div className="d-flex align-items-center gap-2">
            <div className="rounded-circle text-white fw-bold d-flex align-items-center justify-content-center small" style={{"width": "34px", "height": "34px", "background": "var(--p)"}}>U</div>
            <div><div className="fw-semibold small text-dark">Usman Malik</div><div className="text-secondary" style={{"fontSize": "0.72rem"}}>Islamabad &middot; Verified Buyer</div></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

</>;
}
