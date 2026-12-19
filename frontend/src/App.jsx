
import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  Route,
  Routes,
  useNavigate,
  useParams,
} from "react-router-dom";
import { FiSearch, FiShoppingCart, FiUser } from "react-icons/fi";
import {
  apiFetch,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from "./api";

function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function getErrorMessage(data) {
  if (data?.detail) return data.detail;
  const key = data && Object.keys(data)[0];
  if (key) return Array.isArray(data[key]) ? data[key][0] : String(data[key]);
  return "Something went wrong.";
}

function getImage(product) {
  return product?.imageUrl || product?.image_url || "";
}

function Nav() {
  const loggedIn = Boolean(getAccessToken());
  const navigate = useNavigate();

  const logout = async () => {
    try {
      const refresh = getRefreshToken();
      await apiFetch("/api/users/logout/", {
        method: "POST",
        body: JSON.stringify({ refresh }),
      });
    } catch (error) {
      console.error("Logout error:", error);
    }
    clearTokens();
    navigate("/login");
  };

  return (
    <header className="nav">
      <Link className="logo" to="/">
        Gadget<span>Hub</span>
      </Link>
      <nav>
        <Link to="/products">Products</Link>
        {loggedIn && <Link to="/orders">My Orders</Link>}
        {loggedIn && <Link to="/seller">Seller</Link>}
      </nav>
      <div className="nav-actions">
        <Link to="/products" aria-label="Search"><FiSearch /></Link>
        <Link to="/cart" aria-label="Cart"><FiShoppingCart /></Link>
        {loggedIn ? (
          <button className="link-button" onClick={logout}>Logout</button>
        ) : (
          <Link to="/login"><FiUser /> Login</Link>
        )}
      </div>
    </header>
  );
}

function Protected({ children }) {
  return getAccessToken() ? children : <Navigate to="/login" replace />;
}

function ProductCard({ product }) {
  return (
    <article className="product-card">
      <Link to={`/products/${product.id}`}>
        <img src={getImage(product)} alt={product.title || "Gadget"} />
      </Link>
      <div className="product-card-body">
        <small>{product.brand} · {product.model_code}</small>
        <h3>
          <Link to={`/products/${product.id}`}>{product.title}</Link>
        </h3>
        <div className="rating">
          ★ {Number(product.rating || 0).toFixed(1)}
          <span> ({product.total_reviews || 0})</span>
        </div>
        <strong>{formatMoney(product.price)}</strong>
      </div>
    </article>
  );
}

function Home() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/api/products/?page_size=8")
      .then(async (r) => {
        if (!r.ok) throw new Error("Products load avvaledu.");
        return r.json();
      })
      .then((d) => setProducts(Array.isArray(d) ? d : d.results || []))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <section className="hero">
        <div>
          <small>NEW COLLECTION 2026</small>
          <h1>Technology that<br />moves you.</h1>
          <p>Discover the latest gadgets, premium devices and refurbished favourites.</p>
          <Link className="primary" to="/products">Shop Now</Link>
        </div>
        <img
          src="https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=900"
          alt="Technology"
        />
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <small>DISCOVER</small>
            <h2>Featured Gadgets</h2>
          </div>
          <Link to="/products">View all →</Link>
        </div>

        {error && <div className="empty">{error}</div>}
        <div className="product-grid">
          {products.slice(0, 4).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        {!error && products.length === 0 && (
          <div className="empty">Loading gadgets...</div>
        )}
      </section>
    </>
  );
}

function ProductList() {
  const [data, setData] = useState({ results: [], count: 0 });
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [rating, setRating] = useState("");
  const [ordering, setOrdering] = useState("");
  const [typedSearch, setTypedSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams({ page, page_size: 5 });
    if (category) params.set("category", category);
    if (brand) params.set("brand", brand);
    if (rating) params.set("rating", rating);
    if (ordering) params.set("ordering", ordering);
    if (submittedSearch) params.set("search", submittedSearch);

    apiFetch(`/api/products/?${params}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Products load avvaledu.");
        return r.json();
      })
      .then((d) => {
        setData(Array.isArray(d) ? { results: d, count: d.length } : d);
        setError("");
      })
      .catch((err) => setError(err.message));
  }, [category, brand, rating, ordering, submittedSearch, page]);

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSubmittedSearch(typedSearch);
  };

  const categoryOptions = ["Mobiles", "Laptops", "Audio", "Cameras", "Smart Home"];

  return (
    <main className="products-page">
      {getAccessToken() && <RefurbishedStrip />}
      {!getAccessToken() && (
        <div className="login-strip">
          Certified Refurbished gadgets are available to members.
          <Link to="/login">Log in to view them</Link>
        </div>
      )}

      <div className="toolbar">
        <form onSubmit={submitSearch} className="search">
          <FiSearch />
          <input
            value={typedSearch}
            onChange={(e) => setTypedSearch(e.target.value)}
            placeholder="Search products or brands"
          />
        </form>

        <select value={ordering} onChange={(e) => setOrdering(e.target.value)}>
          <option value="">Featured</option>
          <option value="price">Price Low-High</option>
          <option value="-price">Price High-Low</option>
          <option value="-rating">Top Rated</option>
        </select>
      </div>

      <div className="catalog">
        <aside className="filters">
          <h3>Filters</h3>
          <label>
            Category
            <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
              <option value="">All categories</option>
              {categoryOptions.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>

          <label>
            Brand
            <select value={brand} onChange={(e) => { setBrand(e.target.value); setPage(1); }}>
              <option value="">All brands</option>
              {["Apple", "Samsung", "OnePlus", "Dell", "HP", "Lenovo", "Sony", "JBL", "Boat", "Canon", "Nikon"].map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>

          <label>
            Minimum rating
            <select value={rating} onChange={(e) => { setRating(e.target.value); setPage(1); }}>
              <option value="">Any rating</option>
              {[5, 4, 3].map((r) => <option value={r} key={r}>{r}+ stars</option>)}
            </select>
          </label>
        </aside>

        <div>
          <p className="results-count">{data.count || 0} gadgets found</p>
          {error && <div className="empty">{error}</div>}

          <div className="product-grid">
            {(data.results || []).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {!error && (data.results || []).length === 0 && (
            <div className="empty">No gadgets found.</div>
          )}

          <div className="pagination">
            <button disabled={!data.previous} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <span>Page {page}</span>
            <button disabled={!data.next} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

function RefurbishedStrip() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    apiFetch("/api/products/?is_refurbished=true&page_size=6")
      .then((r) => r.ok ? r.json() : { results: [] })
      .then((d) => setItems(d.results || []))
      .catch(() => setItems([]));
  }, []);

  if (!items.length) return null;

  return (
    <section className="refurb">
      <div>
        <small>CERTIFIED</small>
        <h2>Refurbished Finds</h2>
      </div>
      <div className="mini-grid">
        {items.map((p) => (
          <Link key={p.id} to={`/products/${p.id}`}>
            <img src={getImage(p)} alt="" />
            <span>{p.title}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [similar, setSimilar] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/products/${id}/`)
      .then((r) => r.ok ? r.json() : null)
      .then(setProduct)
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!product) return;
    apiFetch(`/api/products/?category=${encodeURIComponent(product.category || "")}&page_size=5`)
      .then((r) => r.ok ? r.json() : { results: [] })
      .then((d) => setSimilar((d.results || []).filter((p) => p.id !== product.id).slice(0, 4)))
      .catch(() => setSimilar([]));
  }, [product]);

  const addToCart = async () => {
    if (!getAccessToken()) {
      setMessage("Please log in to add items to cart.");
      return;
    }

    try {
      const r = await apiFetch("/api/cart/add/", {
        method: "POST",
        body: JSON.stringify({ product: Number(id), quantity }),
      });
      setMessage(r.ok ? "Added to cart!" : getErrorMessage(await r.json()));
    } catch {
      setMessage("Cart request failed.");
    }
  };

  if (loading) return <main className="detail"><div className="empty">Loading gadget...</div></main>;
  if (!product) return <main className="detail"><div className="empty">Gadget not found or access denied.</div></main>;

  return (
    <main className="detail">
      <div className="detail-main">
        <img src={getImage(product)} alt={product.title || "Gadget"} />
        <div>
          <small>{product.brand}</small>
          <h1>{product.title}</h1>
          <p className="model">Model: {product.model_code}</p>
          <div className="rating">
            ★ {Number(product.rating || 0).toFixed(1)}
            <span> ({product.total_reviews || 0} reviews)</span>
          </div>
          <h2>{formatMoney(product.price)}</h2>
          <p className={product.availability === "In Stock" ? "in-stock" : "out-stock"}>
            {product.availability}
          </p>
          <p>{product.description}</p>
          <h3>Specifications</h3>
          <ul>
            {(product.specs || "").split("\n").map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          <p><b>Warranty:</b> {product.warranty}</p>
          <div className="buy-row">
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
            />
            <button className="primary" onClick={addToCart}>ADD TO CART</button>
          </div>
          {message && <p className="notice">{message}</p>}
        </div>
      </div>

      <section className="section">
        <h2>Similar Gadgets</h2>
        <div className="product-grid">
          {similar.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>
    </main>
  );
}

function Cart() {
  const [cart, setCart] = useState({ items: [], total_price: "0.00", total_items: 0 });

  const getCart = () =>
    apiFetch("/api/cart/")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => d && setCart(d))
      .catch(() => {});

  useEffect(() => { getCart(); }, []);

  const update = async (item, quantity) => {
    await apiFetch(`/api/cart/items/${item.id}/`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    });
    getCart();
  };

  const remove = async (item) => {
    await apiFetch(`/api/cart/items/${item.id}/`, { method: "DELETE" });
    getCart();
  };

  return (
    <main className="cart-page">
      <h1>Shopping Cart</h1>
      {cart.items.length === 0 ? (
        <div className="empty">Your cart is empty.</div>
      ) : (
        <>
          <div className="cart-list">
            {cart.items.map((item) => (
              <div className="cart-row" key={item.id}>
                <div>
                  <b>{item.product_title}</b>
                  <small>{item.product_model_code}</small>
                </div>
                <strong>{formatMoney(item.product_price)}</strong>
                <div className="qty">
                  <button onClick={() => update(item, item.quantity - 1)} disabled={item.quantity <= 1}>−</button>
                  <span>{item.quantity}</span>
                  <button onClick={() => update(item, item.quantity + 1)}>+</button>
                </div>
                <button className="remove" onClick={() => remove(item)}>Remove</button>
              </div>
            ))}
          </div>
          <aside className="cart-summary">
            <h3>Order Summary</h3>
            <p><span>Items</span><b>{cart.total_items}</b></p>
            <p><span>Total</span><b>{formatMoney(cart.total_price)}</b></p>
            <Link className="primary" to="/checkout">Checkout</Link>
          </aside>
        </>
      )}
    </main>
  );
}

function Checkout() {
  const [cart, setCart] = useState({ items: [], total_price: "0.00" });
  const [payment, setPayment] = useState("COD");
  const [delivery, setDelivery] = useState("STANDARD");
  const [address, setAddress] = useState({
    full_name: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });
  const navigate = useNavigate();

  useEffect(() => {
    apiFetch("/api/cart/")
      .then((r) => r.ok ? r.json() : { items: [], total_price: "0.00" })
      .then(setCart)
      .catch(() => {});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const r = await apiFetch("/api/orders/", {
        method: "POST",
        body: JSON.stringify({
          payment_method: payment,
          delivery_type: delivery,
          address,
        }),
      });
      const data = await r.json();
      if (r.ok) navigate(`/orders/${data.id}`);
      else alert(getErrorMessage(data));
    } catch {
      alert("Order request failed.");
    }
  };

  return (
    <main className="checkout">
      <h1>Checkout</h1>
      <form onSubmit={submit}>
        <section className="form-panel">
          <h3>Delivery Address</h3>
          <div className="address-grid">
            {Object.entries(address).map(([key, value]) => (
              <label key={key}>
                {key.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                <input
                  required
                  value={value}
                  onChange={(e) => setAddress((a) => ({ ...a, [key]: e.target.value }))}
                />
              </label>
            ))}
          </div>
          <h3>Payment Method</h3>
          <label>
            <input type="radio" name="payment" checked={payment === "COD"} onChange={() => setPayment("COD")} />
            Cash on Delivery
          </label>
          <label>
            <input type="radio" name="payment" checked={payment === "CARD"} onChange={() => setPayment("CARD")} />
            Card
          </label>
          <h3>Delivery Choice</h3>
          <select value={delivery} onChange={(e) => setDelivery(e.target.value)}>
            <option value="STANDARD">Standard</option>
            <option value="EXPRESS">Express</option>
          </select>
        </section>

        <aside className="cart-summary">
          <h3>Your Order</h3>
          {cart.items.map((i) => (
            <p key={i.id}>
              <span>{i.product_title} × {i.quantity}</span>
              <b>{formatMoney(Number(i.product_price) * i.quantity)}</b>
            </p>
          ))}
          <p><span>Total</span><b>{formatMoney(cart.total_price)}</b></p>
          <button className="primary" disabled={!cart.items.length}>Place Order</button>
        </aside>
      </form>
    </main>
  );
}

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    try {
      const r = await apiFetch("/api/users/login/", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      const data = await r.json();
      if (!r.ok) {
        setError(getErrorMessage(data));
        return;
      }
      saveTokens(data);
      navigate(data?.access ? "/products" : "/");
    } catch {
      setError("Login request failed.");
    }
  };

  return (
    <main className="auth">
      <form onSubmit={submit}>
        <h1>Welcome back</h1>
        <p>Sign in to continue to GadgetHub.</p>
        {error && <div className="error">{error}</div>}
        <label>Username<input value={username} onChange={(e) => setUsername(e.target.value)} required /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        <button className="primary">Login</button>
        <p>New here? <Link to="/register">Create an account</Link></p>
      </form>
    </main>
  );
}

function Register() {
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      const r = await apiFetch("/api/users/register/", {
        method: "POST",
        body: JSON.stringify({
          username: form.username,
          email: form.email,
          password: form.password,
          user_type: "customer",
        }),
      });
      const data = await r.json();
      if (!r.ok) {
        setError(getErrorMessage(data));
        return;
      }
      navigate("/login");
    } catch {
      setError("Registration request failed.");
    }
  };

  return (
    <main className="auth">
      <form onSubmit={submit}>
        <h1>Create Account</h1>
        {error && <div className="error">{error}</div>}
        <label>Username<input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required /></label>
        <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
        <label>Confirm Password<input type="password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} required /></label>
        <button className="primary">Register</button>
        <p>Already have an account? <Link to="/login">Login</Link></p>
      </form>
    </main>
  );
}

function Orders() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    apiFetch("/api/orders/")
      .then((r) => r.ok ? r.json() : [])
      .then((d) => setOrders(Array.isArray(d) ? d : d.results || []))
      .catch(() => setOrders([]));
  }, []);

  return (
    <main className="orders-page">
      <h1>My Orders</h1>
      {orders.length === 0 && <div className="empty">You have no orders.</div>}
      <div className="order-grid">
        {orders.map((o) => (
          <article className="order-card" key={o.id}>
            <div>
              <small>ORDER #{o.id}</small>
              <span className={`status ${o.status}`}>{o.status}</span>
            </div>
            <p>{new Date(o.created_at).toLocaleDateString()}</p>
            <p>{o.item_count} items · <b>{formatMoney(o.total)}</b></p>
            <Link to={`/orders/${o.id}`}>View Details →</Link>
          </article>
        ))}
      </div>
    </main>
  );
}

function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);

  const load = () =>
    apiFetch(`/api/orders/${id}/`)
      .then((r) => r.ok ? r.json() : null)
      .then(setOrder)
      .catch(() => setOrder(null));

  useEffect(() => { load(); }, [id]);

  const cancel = async () => {
    const r = await apiFetch(`/api/orders/${id}/cancel/`, { method: "POST" });
    if (r.ok) load();
  };

  if (!order) return <main className="detail"><div className="empty">Order not found.</div></main>;

  return (
    <main className="order-detail">
      <h1>Order #{order.id}</h1>
      <span className={`status ${order.status}`}>{order.status}</span>
      <div className="order-layout">
        <section>
          {(order.items || []).map((i) => (
            <div className="order-item" key={i.id}>
              <img src={getImage(i)} alt="" />
              <div>
                <b>{i.title}</b>
                <small>{i.model_code}</small>
                <p>{i.quantity} × {formatMoney(i.price)}</p>
              </div>
              <span className={`status ${i.status}`}>{i.status}</span>
            </div>
          ))}
        </section>
        <aside className="cart-summary">
          <h3>Delivery</h3>
          <p>
            {order.address?.full_name}<br />
            {order.address?.address}<br />
            {order.address?.city}, {order.address?.state} {order.address?.pincode}
          </p>
          <p><span>Choice</span><b>{order.delivery_type}</b></p>
          <p><span>Payment</span><b>{order.payment_method}</b></p>
          <p><span>Total</span><b>{formatMoney(order.total)}</b></p>
          {order.can_cancel && <button className="remove" onClick={cancel}>Cancel Order</button>}
        </aside>
      </div>
    </main>
  );
}

function SellerDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    apiFetch("/api/seller/dashboard/")
      .then((r) => r.ok ? r.json() : null)
      .then(setData)
      .catch(() => setData(null));
  }, []);

  if (!data) {
    return <main className="seller"><div className="empty">Seller access required. Log in as seller.</div></main>;
  }

  const chart = data.chart || [];
  const max = Math.max(1, ...chart.map((d) => d.sales || 0));

  return (
    <main className="seller">
      <div className="seller-heading">
        <h1>Seller Dashboard</h1>
        <Link className="primary" to="/seller/products">My Products</Link>
      </div>
      <div className="dashboard-cards">
        <article><small>Total Sales</small><b>{formatMoney(data.total_sales)}</b></article>
        <article><small>Total Orders</small><b>{data.total_orders}</b></article>
        <article><small>Items Sold</small><b>{data.items_sold}</b></article>
        <article><small>Still to Ship</small><b>{data.still_to_ship}</b></article>
      </div>
      <section className="seller-panels">
        <div className="panel">
          <h3>Last 7 Days</h3>
          <div className="chart">
            {chart.map((d) => (
              <div key={d.date}>
                <i style={{ height: `${Math.max(8, (d.sales || 0) / max * 100)}%` }} />
                <small>{d.date.slice(5)}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <h3>Items by Status</h3>
          {(data.items_by_status || []).map((s) => (
            <p key={s.status}><span>{s.status}</span><b>{s.count}</b></p>
          ))}
        </div>
        <div className="panel">
          <h3>Top Gadgets</h3>
          {(data.top_gadgets || []).map((p) => (
            <p key={p.title}><span>{p.title}</span><b>{p.quantity}</b></p>
          ))}
        </div>
      </section>
    </main>
  );
}

function SellerProducts() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");

  const load = () =>
    apiFetch(`/api/seller/products/?search=${encodeURIComponent(search)}`)
      .then((r) => r.ok ? r.json() : { results: [] })
      .then((d) => setProducts(d.results || d))
      .catch(() => setProducts([]));

  useEffect(() => { load(); }, []);

  const remove = async (id) => {
    if (confirm("Delete this gadget?")) {
      await apiFetch(`/api/seller/products/${id}/`, { method: "DELETE" });
      load();
    }
  };

  return (
    <main className="seller">
      <div className="seller-heading">
        <h1>My Products</h1>
        <Link className="primary" to="/seller/products/new">Add Gadget</Link>
      </div>
      <div className="search seller-search">
        <FiSearch />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load()}
          placeholder="Search your gadgets"
        />
      </div>
      <div className="seller-table">
        {products.map((p) => (
          <div className="seller-row" key={p.id}>
            <img src={getImage(p)} alt="" />
            <b>{p.title}</b>
            <span>{p.model_code}</span>
            <strong>{formatMoney(p.price)}</strong>
            <Link to={`/seller/products/${p.id}/edit`}>Edit</Link>
            <button className="remove" onClick={() => remove(p.id)}>Delete</button>
          </div>
        ))}
      </div>
    </main>
  );
}

function SellerProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    brand: "",
    model_code: "",
    category: "Mobiles",
    price: "",
    imageUrl: "",
    specs: "",
    warranty: "",
    availability: "In Stock",
    description: "",
    is_refurbished: false,
  });

  useEffect(() => {
    if (id) {
      apiFetch(`/api/seller/products/${id}/`)
        .then((r) => r.ok ? r.json() : null)
        .then((d) => d && setForm({ ...d, imageUrl: d.imageUrl || d.image_url || "" }))
        .catch(() => {});
    }
  }, [id]);

  const change = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = async (event) => {
    event.preventDefault();
    const payload = { ...form, price: Number(form.price) };
    const path = id ? `/api/seller/products/${id}/` : "/api/seller/products/";

    const r = await apiFetch(path, {
      method: id ? "PATCH" : "POST",
      body: JSON.stringify(payload),
    });

    if (r.ok) navigate("/seller/products");
    else alert(getErrorMessage(await r.json()));
  };

  return (
    <main className="seller">
      <form className="product-form" onSubmit={save}>
        <h1>{id ? "Edit Gadget" : "Add Gadget"}</h1>
        {Object.keys(form).filter((k) => k !== "is_refurbished").map((key) => (
          <label key={key}>
            {key.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
            {key === "specs" || key === "description" ? (
              <textarea value={form[key] || ""} onChange={(e) => change(key, e.target.value)} />
            ) : key === "category" ? (
              <select value={form[key]} onChange={(e) => change(key, e.target.value)}>
                {["Mobiles", "Laptops", "Audio", "Cameras", "Smart Home"].map((c) => <option key={c}>{c}</option>)}
              </select>
            ) : key === "availability" ? (
              <select value={form[key]} onChange={(e) => change(key, e.target.value)}>
                <option>In Stock</option>
                <option>Out of Stock</option>
              </select>
            ) : (
              <input
                type={key === "price" ? "number" : "text"}
                value={form[key] ?? ""}
                onChange={(e) => change(key, e.target.value)}
                required
              />
            )}
          </label>
        ))}
        <label className="checkbox">
          <input
            type="checkbox"
            checked={Boolean(form.is_refurbished)}
            onChange={(e) => change("is_refurbished", e.target.checked)}
          />
          Certified Refurbished
        </label>
        <button className="primary">Save</button>
      </form>
    </main>
  );
}

function SellerOrders() {
  const [rows, setRows] = useState([]);

  const load = () =>
    apiFetch("/api/seller/orders/")
      .then((r) => r.ok ? r.json() : [])
      .then((d) => setRows(Array.isArray(d) ? d : d.results || []))
      .catch(() => setRows([]));

  useEffect(() => { load(); }, []);

  const advance = async (id) => {
    await apiFetch(`/api/seller/orders/${id}/advance/`, { method: "PATCH" });
    load();
  };

  return (
    <main className="seller">
      <h1>Seller Orders</h1>
      <div className="seller-table">
        {rows.map((row) => (
          <div className="seller-row" key={row.id}>
            <b>#{row.order_number}</b>
            <span>{row.title}</span>
            <span>Qty {row.quantity}</span>
            <strong>{formatMoney(row.amount)}</strong>
            <span className={`status ${row.status}`}>{row.status}</span>
            {row.status !== "delivered" && row.status !== "cancelled" && (
              <button className="primary" onClick={() => advance(row.id)}>Move Forward</button>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}

function NotFound() {
  return (
    <main className="detail">
      <div className="empty">
        <h1>404</h1>
        <p>Page not found.</p>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <>
      <Nav />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/products" element={<ProductList />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/cart" element={<Protected><Cart /></Protected>} />
        <Route path="/checkout" element={<Protected><Checkout /></Protected>} />
        <Route path="/orders" element={<Protected><Orders /></Protected>} />
        <Route path="/orders/:id" element={<Protected><OrderDetail /></Protected>} />
        <Route path="/seller" element={<Protected><SellerDashboard /></Protected>} />
        <Route path="/seller/products" element={<Protected><SellerProducts /></Protected>} />
        <Route path="/seller/products/new" element={<Protected><SellerProductForm /></Protected>} />
        <Route path="/seller/products/:id/edit" element={<Protected><SellerProductForm /></Protected>} />
        <Route path="/seller/orders" element={<Protected><SellerOrders /></Protected>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
