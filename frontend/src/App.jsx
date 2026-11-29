import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api";
import "./App.css";

const nav = [
  ["Overview", "◫"],
  ["Transactions", "⇄"],
  ["Payments", "◉"],
  ["Orders", "▤"],
  ["Refunds", "↶"],
  ["Settlements", "⇣"],
  ["Webhooks", "⌁"],
  ["Settings", "⚙"],
];
const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format((Number(value) || 0) / 100);
const date = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
const token = () =>
  globalThis.crypto?.randomUUID?.() ||
  `fp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const readable = (value) =>
  value ? `${value[0]}${value.slice(1).toLowerCase()}` : "Unknown";
const EMPTY_LIST = [];

function Icon({ children }) {
  return (
    <span className="nav-icon" aria-hidden="true">
      {children}
    </span>
  );
}
function Badge({ value }) {
  return (
    <span className={`badge ${(value || "unknown").toLowerCase()}`}>
      {readable(value)}
    </span>
  );
}
function Blank({ title, detail }) {
  return (
    <div className="blank">
      <div className="blank-icon">⌁</div>
      <strong>{title}</strong>
      <span>{detail}</span>
    </div>
  );
}
function Loading() {
  return (
    <div className="loading">
      <i />
      <i />
      <i />
    </div>
  );
}

function Auth({ onAuth, flash }) {
  const [mode, setMode] = useState("login");
  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [registration, setRegistration] = useState(null);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const result = await api.register({ name, email });
        setRegistration(result);
        flash(
          "Account created. Review the credential issue below before trying to sign in.",
          "success",
        );
      } else {
        const merchant = await api.me(key.trim());
        onAuth(key.trim(), merchant);
      }
    } catch (err) {
      flash(err.message, "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-shell">
      <section className="auth-brand">
        <div className="brand-mark">
          f<span>.</span>
        </div>
        <div className="auth-copy">
          <div className="eyebrow">PAYMENTS, IN MOTION</div>
          <h1>
            Money moves
            <br />
            with <em>clarity.</em>
          </h1>
          <p>A calm, clear view of every payment your business receives.</p>
        </div>
        <div className="auth-foot">FlowPay · Merchant console</div>
      </section>
      <section className="auth-pane">
        <div className="auth-top">
          <span>Already have an account?</span>
          <button
            className="link-btn"
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login");
              setRegistration(null);
            }}
          >
            {mode === "login" ? "Create account" : "Sign in"}
          </button>
        </div>
        <form className="auth-form" onSubmit={submit}>
          <div className="eyebrow">MERCHANT CONSOLE</div>
          <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
          <p className="subtext">
            {mode === "login"
              ? "Enter your FlowPay API key to continue."
              : "Start by registering your merchant profile."}
          </p>
          {mode === "signup" && (
            <>
              <label>
                Business name
                <input
                  required
                  maxLength="100"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Acme Studio"
                />
              </label>
              <label>
                Business email
                <input
                  type="email"
                  required
                  maxLength="100"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                />
              </label>
            </>
          )}
          {mode === "login" && (
            <label>
              API key
              <input
                required
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder="fp_test_…"
                autoComplete="off"
              />
            </label>
          )}
          <button className="primary wide" disabled={busy}>
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Continue to dashboard"
                : "Create merchant account"}{" "}
            <span>→</span>
          </button>
          {registration && (
            <div className="notice warning">
              <b>Backend credential issue</b>
              <p>
                The register endpoint returns <code>apiKeyHash</code> (a hash)
                instead of the raw API key required by sign in. The returned
                value cannot authenticate. Ask the backend to return the
                generated API key once, or create a valid key through a secure
                admin path.
              </p>
              <details>
                <summary>
                  Registration response (sensitive values hidden)
                </summary>
                <code>
                  Merchant {registration.merchant?.id} ·{" "}
                  {registration.merchant?.email}
                </code>
              </details>
            </div>
          )}
          <div className="auth-secure">
            <span>⌑</span> Your API key is stored only in this browser session.
          </div>
        </form>
        <div className="auth-legal">
          Protected merchant access <span>·</span> API key authentication
        </div>
      </section>
    </main>
  );
}

function Table({ columns, rows, onRow }) {
  if (!rows.length)
    return (
      <Blank
        title="Nothing here yet"
        detail="Records will appear here when your API has data."
      />
    );
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={row.id || i}
              onClick={() => onRow?.(row)}
              className={onRow ? "clickable" : ""}
            >
              {columns.map((c) => (
                <td key={c.key}>
                  {c.render ? c.render(row) : (row[c.key] ?? "—")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Modal({ title, close, children }) {
  return (
    <div
      className="scrim"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <section className="modal">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={close} aria-label="Close">
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function App() {
  const [credential, setCredential] = useState(
    () => sessionStorage.getItem("flowpay-key") || "",
  );
  const [merchant, setMerchant] = useState(null);
  const [page, setPage] = useState("Overview");
  const [data, setData] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [modal, setModal] = useState("");
  const [selected, setSelected] = useState(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [filters, setFilters] = useState({ status: "", from: "", to: "" });
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({});
  const flash = useCallback((message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 4200);
  }, []);
  const logout = useCallback(() => {
    sessionStorage.removeItem("flowpay-key");
    setCredential("");
    setMerchant(null);
    setData({});
  }, []);

  const load = useCallback(async () => {
    if (!credential) return;
    setBusy(true);
    setError("");
    try {
      const [
        me,
        orders,
        payments,
        transactions,
        ledger,
        refunds,
        settlements,
        webhooks,
      ] = await Promise.all([
        api.me(credential),
        api.orders(credential),
        api.payments(credential),
        api.transactions(credential, filters),
        api.ledger(credential),
        api.refunds(credential),
        api.settlements(credential),
        api.webhooks(credential),
      ]);
      setMerchant(me);
      setData({
        orders,
        payments,
        transactions,
        ledger,
        refunds,
        settlements,
        webhooks,
      });
    } catch (err) {
      setError(err.message);
      if (/api key|unauthorized|401/i.test(err.message)) logout();
    } finally {
      setBusy(false);
    }
  }, [credential, filters, logout]);
  useEffect(() => {
    load();
  }, [load]);

  function authenticated(key, profile) {
    sessionStorage.setItem("flowpay-key", key);
    setCredential(key);
    setMerchant(profile);
    flash(`Welcome back, ${profile.name}.`);
  }
  const transactions = data.transactions || EMPTY_LIST;
  const payments = data.payments || EMPTY_LIST;
  const orders = data.orders || EMPTY_LIST;
  const succeeded = payments.filter((p) => p.status === "SUCCESS");
  const settledVolume = succeeded.reduce((sum, p) => sum + p.amount, 0);
  const successRate = payments.length
    ? Math.round((succeeded.length / payments.length) * 100)
    : 0;
  const filteredRows = useMemo(() => {
    const list =
      page === "Transactions"
        ? transactions
        : page === "Payments"
          ? payments
          : page === "Orders"
            ? orders
            : page === "Refunds"
              ? data.refunds || []
              : page === "Settlements"
                ? data.settlements || []
                : data.webhooks || [];
    if (!search.trim()) return list;
    const query = search.toLowerCase();
    return list.filter((row) =>
      Object.values(row).some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(query),
      ),
    );
  }, [page, transactions, payments, orders, data, search]);

  async function perform(action, success) {
    setBusy(true);
    try {
      await action();
      setModal("");
      setForm({});
      setSelected(null);
      flash(success);
      await load();
    } catch (err) {
      flash(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function submitModal(e) {
    e.preventDefault();
    if (modal === "createOrder")
      return perform(
        () =>
          api.createOrder(credential, {
            amount: Math.round(Number(form.amount) * 100),
            recipient: form.recipient,
          }),
        "Order created",
      );
    if (modal === "createPayment")
      return perform(async () => {
        const payment = await api.createPayment(
          credential,
          {
            orderId: form.orderId,
            method: form.method || "UPI",
            scenario: form.scenario || "SUCCESS",
          },
          token(),
        );
        if (form.process === "yes")
          await api.processPayment(credential, payment.id);
      }, "Payment created");
    if (modal === "createRefund")
      return perform(
        () =>
          api.createRefund(
            credential,
            {
              paymentId: form.paymentId,
              amount: Math.round(Number(form.amount) * 100),
            },
            token(),
          ),
        "Refund submitted",
      );
    if (modal === "settle")
      return perform(
        () => api.createSettlement(credential, token()),
        "Settlement request submitted",
      );
  }

  if (!credential || !merchant)
    return (
      <>
        <Auth onAuth={authenticated} flash={flash} />
        {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      </>
    );

  const title = page === "Overview" ? "Good morning" : page;
  const subtitle =
    page === "Overview"
      ? "Here’s what’s happening with your payments today."
      : {
          Transactions: "Review activity across your payment lifecycle.",
          Payments: "Track and process payment attempts.",
          Orders: "Create and manage payment orders.",
          Refunds: "Review refunds against successful payments.",
          Settlements: "View settlement history and move available funds.",
          Webhooks: "Review delivery attempts for configured webhook events.",
          Settings: "Manage your merchant profile and webhook destination.",
        }[page];
  const paymentCols = [
    { key: "id", label: "Payment ID" },
    { key: "orderId", label: "Order" },
    { key: "method", label: "Method" },
    { key: "amount", label: "Amount", render: (r) => money(r.amount) },
    {
      key: "status",
      label: "Status",
      render: (r) => <Badge value={r.status} />,
    },
    { key: "createdAt", label: "Created", render: (r) => date(r.createdAt) },
  ];
  const orderCols = [
    { key: "id", label: "Order ID" },
    { key: "recipient", label: "Recipient" },
    { key: "amount", label: "Amount", render: (r) => money(r.amount) },
    { key: "currency", label: "Currency" },
    {
      key: "status",
      label: "Status",
      render: (r) => <Badge value={r.status} />,
    },
    { key: "createdAt", label: "Created", render: (r) => date(r.createdAt) },
  ];
  const transactionCols = [
    { key: "id", label: "Payment ID" },
    { key: "orderId", label: "Order" },
    { key: "method", label: "Method" },
    { key: "amount", label: "Gross amount", render: (r) => money(r.amount) },
    {
      key: "status",
      label: "Status",
      render: (r) => <Badge value={r.status} />,
    },
    { key: "createdAt", label: "Created", render: (r) => date(r.createdAt) },
  ];
  const cols =
    page === "Orders"
      ? orderCols
      : page === "Payments"
        ? paymentCols
        : page === "Transactions"
          ? transactionCols
          : page === "Refunds"
            ? [
                { key: "id", label: "Refund ID" },
                { key: "paymentId", label: "Payment" },
                {
                  key: "amount",
                  label: "Amount",
                  render: (r) => money(r.amount),
                },
                {
                  key: "createdAt",
                  label: "Created",
                  render: (r) => date(r.createdAt),
                },
              ]
            : page === "Settlements"
              ? [
                  { key: "id", label: "Settlement ID" },
                  {
                    key: "amount",
                    label: "Amount",
                    render: (r) => money(r.amount),
                  },
                  {
                    key: "status",
                    label: "Status",
                    render: (r) => <Badge value={r.status} />,
                  },
                  {
                    key: "createdAt",
                    label: "Created",
                    render: (r) => date(r.createdAt),
                  },
                ]
              : [
                  { key: "id", label: "Event ID" },
                  { key: "eventId", label: "Event" },
                  {
                    key: "status",
                    label: "Status",
                    render: (r) => <Badge value={r.status} />,
                  },
                  { key: "attempts", label: "Attempts" },
                  { key: "lastError", label: "Last error" },
                  {
                    key: "createdAt",
                    label: "Created",
                    render: (r) => date(r.createdAt),
                  },
                  {
                    key: "retry",
                    label: "",
                    render: (r) =>
                      r.status !== "DELIVERED" ? (
                        <button
                          className="text-action"
                          onClick={(e) => {
                            e.stopPropagation();
                            perform(
                              () => api.retryWebhook(credential, r.id),
                              "Webhook queued for retry",
                            );
                          }}
                        >
                          Retry
                        </button>
                      ) : (
                        "—"
                      ),
                  },
                ];

  return (
    <div className="app-shell">
      <aside
        className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileNav ? "mobile-open" : ""}`}
      >
        <div className="brand">
          <div className="brand-mark small">
            f<span>.</span>
          </div>
          <span className="brand-name">flowpay</span>
          <button
            className="collapse-btn"
            onClick={() => setCollapsed(!collapsed)}
            title="Collapse sidebar"
          >
            ‹
          </button>
        </div>
        <div className="workspace">
          <div className="workspace-avatar">
            {merchant.name?.[0]?.toUpperCase() || "F"}
          </div>
          <div className="workspace-copy">
            <b>{merchant.name}</b>
            <small>Test workspace</small>
          </div>
          <span className="chevron">⌄</span>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {nav.map(([label, glyph]) => (
            <button
              key={label}
              className={`nav-item ${page === label ? "active" : ""}`}
              title={collapsed ? label : ""}
              onClick={() => {
                setPage(label);
                setSearch("");
                setMobileNav(false);
              }}
            >
              <Icon>{glyph}</Icon>
              <span>{label}</span>
              {label === "Webhooks" &&
                data.webhooks?.some((w) => w.status === "FAILED") && (
                  <i className="nav-dot" />
                )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="support-card">
            <div className="support-icon">✳</div>
            <b>Need a hand?</b>
            <p>Our support team is here to help.</p>
            <a href="mailto:support@flowpay.local">
              Get support <span>↗</span>
            </a>
          </div>
          <button className="profile-mini" onClick={() => setPage("Settings")}>
            <div className="avatar">{merchant.name?.[0]?.toUpperCase()}</div>
            <div className="profile-text">
              <b>{merchant.name}</b>
              <small>{merchant.email}</small>
            </div>
            <span>···</span>
          </button>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileNav(!mobileNav)}
          >
            ☰
          </button>
          <div className="crumb">
            <span>FlowPay</span>
            <i>/</i>
            <b>{page}</b>
          </div>
          <div className="top-actions">
            <div className="environment">
              <i /> Test mode
            </div>
            <button className="icon-btn" title="Refresh data" onClick={load}>
              ↻
            </button>
            <button className="icon-btn" title="Sign out" onClick={logout}>
              ↗
            </button>
            <div className="top-avatar">
              {merchant.name?.[0]?.toUpperCase()}
            </div>
          </div>
        </header>
        <div className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                {page === "Overview"
                  ? "OVERVIEW  /  ACCOUNT ACTIVITY"
                  : `WORKSPACE  /  ${page.toUpperCase()}`}
              </div>
              <h1>
                {title}
                {page === "Overview" && (
                  <>
                    , {merchant.name?.split(" ")[0]}{" "}
                    <span className="wave">✳</span>
                  </>
                )}
              </h1>
              <p>{subtitle}</p>
            </div>
            <div className="heading-actions">
              {busy && (
                <span className="sync-label">
                  <i /> Syncing
                </span>
              )}
              {page === "Overview" && (
                <button className="secondary" onClick={load}>
                  ↻ <span>Refresh</span>
                </button>
              )}
            </div>
          </div>
          {error && (
            <div className="notice error">
              <b>Couldn’t load your account data</b>
              <span>{error}</span>
              <button className="text-action" onClick={load}>
                Try again
              </button>
            </div>
          )}
          {page === "Overview" && (
            <>
              <div className="metrics">
                <Metric
                  label="Available balance"
                  value={money(merchant.balance)}
                  note="From your settled payment ledger"
                  icon="◈"
                />
                <Metric
                  label="Payment volume"
                  value={money(settledVolume)}
                  note={`${succeeded.length} successful payments`}
                  icon="↗"
                />
                <Metric
                  label="Payment success rate"
                  value={`${successRate}%`}
                  note={`${payments.length} total attempts`}
                  icon="◉"
                />
                <Metric
                  label="Open orders"
                  value={orders
                    .filter((o) => o.status === "CREATED")
                    .length.toLocaleString()}
                  note={`${orders.length} orders in total`}
                  icon="▤"
                />
              </div>
              <div className="overview-grid">
                <section className="panel chart-panel">
                  <div className="panel-title">
                    <div>
                      <h3>Payment activity</h3>
                      <p>Latest payment attempts from your account</p>
                    </div>
                    <span className="range-tag">All time</span>
                  </div>
                  <ActivityChart payments={payments} />
                </section>
                <section className="panel health-panel">
                  <div className="panel-title">
                    <div>
                      <h3>Payment health</h3>
                      <p>Distribution by current status</p>
                    </div>
                    <span className="health-mark">◉</span>
                  </div>
                  <StatusBreakdown payments={payments} />
                  <div className="health-foot">
                    <span>
                      <i className="green-dot" /> Success rate
                    </span>
                    <b>{successRate}%</b>
                  </div>
                </section>
              </div>
              <section className="panel table-panel">
                <div className="panel-title">
                  <div>
                    <h3>Recent transactions</h3>
                    <p>Your latest payment activity</p>
                  </div>
                  <button
                    className="text-action"
                    onClick={() => setPage("Transactions")}
                  >
                    View all <span>→</span>
                  </button>
                </div>
                <Table
                  columns={transactionCols.slice(0, 6)}
                  rows={payments.slice(0, 5)}
                  onRow={(row) => setSelected(row)}
                />
              </section>
              <div className="quick-row">
                <div>
                  <span className="eyebrow">QUICK ACTIONS</span>
                  <strong>Keep your payment operations moving.</strong>
                </div>
                <button
                  className="secondary"
                  onClick={() => {
                    setModal("createOrder");
                    setForm({});
                  }}
                >
                  ＋ Create order
                </button>
                <button
                  className="primary"
                  onClick={() => {
                    setModal("createPayment");
                    setForm({
                      method: "UPI",
                      scenario: "SUCCESS",
                      process: "yes",
                    });
                  }}
                >
                  ＋ Create payment
                </button>
                <button
                  className="secondary"
                  disabled={!merchant.balance}
                  onClick={() => setModal("settle")}
                >
                  ⇣ Settle balance
                </button>
              </div>
            </>
          )}
          {[
            "Transactions",
            "Payments",
            "Orders",
            "Refunds",
            "Settlements",
            "Webhooks",
          ].includes(page) && (
            <section className="panel list-panel">
              <div className="list-toolbar">
                <div>
                  <h3>
                    {page === "Transactions"
                      ? "All transactions"
                      : page === "Payments"
                        ? "All payments"
                        : `All ${page.toLowerCase()}`}
                  </h3>
                  <p>{filteredRows.length} records returned by the API</p>
                </div>
                <div className="toolbar-actions">
                  {["Transactions"].includes(page) && (
                    <>
                      <select
                        aria-label="Filter status"
                        value={filters.status}
                        onChange={(e) =>
                          setFilters({ ...filters, status: e.target.value })
                        }
                      >
                        <option value="">All statuses</option>
                        {["CREATED", "PENDING", "SUCCESS", "FAILED"].map(
                          (s) => (
                            <option key={s}>{s}</option>
                          ),
                        )}
                      </select>
                      <input
                        aria-label="From date"
                        type="date"
                        value={filters.from}
                        onChange={(e) =>
                          setFilters({ ...filters, from: e.target.value })
                        }
                      />
                      <input
                        aria-label="To date"
                        type="date"
                        value={filters.to}
                        onChange={(e) =>
                          setFilters({ ...filters, to: e.target.value })
                        }
                      />
                    </>
                  )}
                  {["Orders", "Payments"].includes(page) && (
                    <input
                      className="search-input"
                      placeholder={`Search ${page.toLowerCase()}…`}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  )}
                  {page === "Orders" && (
                    <button
                      className="primary"
                      onClick={() => {
                        setModal("createOrder");
                        setForm({});
                      }}
                    >
                      ＋ Create order
                    </button>
                  )}
                  {page === "Payments" && (
                    <button
                      className="primary"
                      onClick={() => {
                        setModal("createPayment");
                        setForm({
                          method: "UPI",
                          scenario: "SUCCESS",
                          process: "yes",
                        });
                      }}
                    >
                      ＋ New payment
                    </button>
                  )}
                  {page === "Refunds" && (
                    <button
                      className="primary"
                      onClick={() => {
                        setModal("createRefund");
                        setForm({});
                      }}
                    >
                      ＋ Initiate refund
                    </button>
                  )}
                  {page === "Settlements" && (
                    <button
                      disabled={!merchant.balance}
                      className="primary"
                      onClick={() => setModal("settle")}
                    >
                      ⇣ Settle balance
                    </button>
                  )}
                </div>
              </div>
              {busy && !filteredRows.length ? (
                <Loading />
              ) : (
                <Table
                  columns={cols}
                  rows={filteredRows}
                  onRow={(row) => setSelected(row)}
                />
              )}
              {page === "Transactions" && (
                <div className="table-foot">
                  Status and date filters are applied by the transactions API.
                  Pagination and text search are not provided by the backend.
                </div>
              )}
            </section>
          )}
          {page === "Settings" && (
            <Settings
              merchant={merchant}
              credential={credential}
              onSave={async (patch) => {
                await perform(
                  () => api.updateMe(credential, patch),
                  "Merchant profile updated",
                );
              }}
              onLogout={logout}
            />
          )}
          <footer className="app-footer">
            <span>FlowPay Merchant Console</span>
            <span>
              <i className="green-dot" /> API connected{" "}
              <span className="footer-sep">·</span> Test environment
            </span>
          </footer>
        </div>
      </main>
      {selected && (
        <Modal title="Record details" close={() => setSelected(null)}>
          <div className="detail-list">
            {Object.entries(selected).map(([key, value]) => (
              <div key={key}>
                <span>
                  {key.replace(/[A-Z]/g, (m) => ` ${m.toLowerCase()}`)}
                </span>
                <b>
                  {key.toLowerCase().includes("amount") ||
                  key === "fee" ||
                  key === "refunded"
                    ? money(value)
                    : key.toLowerCase().includes("at")
                      ? date(value)
                      : String(value ?? "—")}
                </b>
              </div>
            ))}
          </div>
          {selected.status === "CREATED" && page === "Payments" && (
            <button
              className="primary wide"
              onClick={() =>
                perform(
                  () => api.processPayment(credential, selected.id),
                  "Payment processing started",
                )
              }
            >
              Process payment
            </button>
          )}
          {selected.status === "PENDING" && page === "Payments" && (
            <button
              className="primary wide"
              onClick={() =>
                perform(
                  () => api.checkPayment(credential, selected.id),
                  "Payment status refreshed",
                )
              }
            >
              Check payment status
            </button>
          )}
        </Modal>
      )}
      {modal && (
        <Modal
          title={
            modal === "createOrder"
              ? "Create an order"
              : modal === "createPayment"
                ? "Create a payment"
                : modal === "createRefund"
                  ? "Initiate a refund"
                  : "Settle available balance"
          }
          close={() => setModal("")}
        >
          {modal === "settle" ? (
            <>
              <p className="modal-copy">
                This will settle the full available balance of{" "}
                <b>{money(merchant.balance)}</b>. This action cannot be undone.
              </p>
              <div className="modal-actions">
                <button className="secondary" onClick={() => setModal("")}>
                  Cancel
                </button>
                <button
                  className="primary"
                  disabled={busy || !merchant.balance}
                  onClick={() =>
                    perform(
                      () => api.createSettlement(credential, token()),
                      "Settlement created",
                    )
                  }
                >
                  {busy ? "Submitting…" : "Confirm settlement"}
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={submitModal} className="modal-form">
              {modal === "createOrder" && (
                <>
                  <label>
                    Amount (INR)
                    <input
                      required
                      type="number"
                      min="1"
                      step="0.01"
                      value={form.amount || ""}
                      onChange={(e) =>
                        setForm({ ...form, amount: e.target.value })
                      }
                      placeholder="1,250.00"
                    />
                    <small>Minimum ₹1.00. Amount is sent in paise.</small>
                  </label>
                  <label>
                    Recipient
                    <input
                      required
                      maxLength="100"
                      value={form.recipient || ""}
                      onChange={(e) =>
                        setForm({ ...form, recipient: e.target.value })
                      }
                      placeholder="Customer or purpose"
                    />
                  </label>
                </>
              )}
              {modal === "createPayment" && (
                <>
                  <label>
                    Order ID
                    <select
                      required
                      value={form.orderId || ""}
                      onChange={(e) =>
                        setForm({ ...form, orderId: e.target.value })
                      }
                    >
                      <option value="">Select an unpaid order</option>
                      {orders
                        .filter((o) => o.status === "CREATED")
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.id} · {money(o.amount)}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Payment method
                    <select
                      value={form.method}
                      onChange={(e) =>
                        setForm({ ...form, method: e.target.value })
                      }
                    >
                      {["UPI", "CARD", "WALLET", "NETBANKING"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Bank outcome (test mode)
                    <select
                      value={form.scenario}
                      onChange={(e) =>
                        setForm({ ...form, scenario: e.target.value })
                      }
                    >
                      {["SUCCESS", "FAILURE", "TIMEOUT", "DELAYED"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                    <small>Test scenarios are defined by the backend.</small>
                  </label>
                  <label className="check-label">
                    <input
                      type="checkbox"
                      checked={form.process === "yes"}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          process: e.target.checked ? "yes" : "no",
                        })
                      }
                    />{" "}
                    Process immediately
                  </label>
                </>
              )}
              {modal === "createRefund" && (
                <>
                  <label>
                    Successful payment
                    <select
                      required
                      value={form.paymentId || ""}
                      onChange={(e) =>
                        setForm({ ...form, paymentId: e.target.value })
                      }
                    >
                      <option value="">Choose a payment</option>
                      {succeeded
                        .filter((p) => p.refunded < p.amount)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.id} · remaining {money(p.amount - p.refunded)}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Refund amount (INR)
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={form.amount || ""}
                      onChange={(e) =>
                        setForm({ ...form, amount: e.target.value })
                      }
                      placeholder="250.00"
                    />
                  </label>
                  <div className="notice warning compact">
                    Refunds are deducted from available balance and cannot be
                    reversed.
                  </div>
                </>
              )}
              {modal !== "settle" && (
                <div className="modal-actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setModal("")}
                  >
                    Cancel
                  </button>
                  <button className="primary" disabled={busy}>
                    {busy ? "Submitting…" : "Confirm"}
                  </button>
                </div>
              )}
            </form>
          )}
        </Modal>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      {mobileNav && (
        <button
          className="mobile-shade"
          onClick={() => setMobileNav(false)}
          aria-label="Close menu"
        />
      )}
    </div>
  );
}

function Metric({ label, value, note, icon }) {
  return (
    <section className="panel metric">
      <div className="metric-top">
        <span>{label}</span>
        <span className="metric-icon">{icon}</span>
      </div>
      <b>{value}</b>
      <small>{note}</small>
    </section>
  );
}
function ActivityChart({ payments }) {
  const points = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return {
        key: d.toLocaleDateString("en-CA"),
        label: d.toLocaleDateString("en-IN", { weekday: "short" }),
        value: 0,
      };
    });
    payments.forEach((p) => {
      const key = new Date(p.createdAt).toLocaleDateString("en-CA");
      const day = days.find((d) => d.key === key);
      if (day && p.status === "SUCCESS") day.value += Number(p.amount || 0);
    });
    return days;
  }, [payments]);
  const max = Math.max(...points.map((p) => p.value), 1);
  if (!payments.length)
    return (
      <Blank
        title="Payment activity appears here"
        detail="Create a payment or connect payment traffic to see activity."
      />
    );
  return (
    <div className="chart">
      <div className="chart-grid">
        <span>{money(max)}</span>
        <span>{money(max / 2)}</span>
        <span>₹0</span>
      </div>
      <div className="chart-bars">
        {points.map((p, i) => (
          <div className="bar-col" key={p.key}>
            <div className="bar-track">
              <div
                className={`bar ${i === points.length - 1 ? "today" : ""}`}
                style={{ height: `${Math.max((p.value / max) * 100, 3)}%` }}
                title={money(p.value)}
              />
            </div>
            <span>{p.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
function StatusBreakdown({ payments }) {
  const statuses = ["SUCCESS", "PENDING", "CREATED", "FAILED"];
  const count = (status) => payments.filter((p) => p.status === status).length;
  return (
    <div className="status-breakdown">
      {statuses.map((status) => (
        <div className="status-row" key={status}>
          <div>
            <i className={`status-dot ${status.toLowerCase()}`} />
            <span>{readable(status)}</span>
          </div>
          <div className="status-count">
            <b>{count(status)}</b>
            <small>
              {payments.length
                ? Math.round((count(status) / payments.length) * 100)
                : 0}
              %
            </small>
          </div>
        </div>
      ))}
    </div>
  );
}
function Settings({ merchant, credential, onSave, onLogout }) {
  const [name, setName] = useState(merchant.name || "");
  const [email, setEmail] = useState(merchant.email || "");
  const [webhookUrl, setWebhookUrl] = useState(merchant.webhookUrl || "");
  const [showKey, setShowKey] = useState(false);
  return (
    <div className="settings-grid">
      <section className="panel settings-card">
        <div className="panel-title">
          <div>
            <h3>Merchant profile</h3>
            <p>
              Update the account information associated with your workspace.
            </p>
          </div>
        </div>
        <form
          className="settings-form"
          onSubmit={(e) => {
            e.preventDefault();
            onSave({ name, email, webhookUrl: webhookUrl || null });
          }}
        >
          <label>
            Business name
            <input
              required
              maxLength="100"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Business email
            <input
              type="email"
              required
              maxLength="100"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Webhook destination URL
            <input
              maxLength="100"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="http://localhost/webhook"
            />
            <small>
              Backend permits HTTP(S) destinations on configured hosts (default:
              localhost, 127.0.0.1, backend).
            </small>
          </label>
          <button className="primary">Save profile</button>
        </form>
      </section>
      <section className="panel settings-card">
        <div className="panel-title">
          <div>
            <h3>Developer access</h3>
            <p>Your API key authenticates requests to this console.</p>
          </div>
        </div>
        <div className="key-field">
          <span>
            {showKey
              ? credential
              : `${credential.slice(0, 8)}••••••••••••${credential.slice(-4)}`}
          </span>
          <button className="text-action" onClick={() => setShowKey(!showKey)}>
            {showKey ? "Hide" : "Reveal"}
          </button>
        </div>
        <small className="settings-help">
          The credential remains in this browser session and clears when you
          sign out.
        </small>
        <div className="settings-divider" />
        <div className="setting-line">
          <div>
            <b>Environment</b>
            <small>Test mode API access</small>
          </div>
          <span className="environment">
            <i /> Test
          </span>
        </div>
        <div className="setting-line">
          <div>
            <b>Webhook secret</b>
            <small>Secret is hidden by the API.</small>
          </div>
          <span className="locked">⌑ Protected</span>
        </div>
        <button className="secondary signout" onClick={onLogout}>
          Sign out of FlowPay
        </button>
      </section>
    </div>
  );
}

export default App;
