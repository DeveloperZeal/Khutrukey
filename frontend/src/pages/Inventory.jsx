import { useMemo, useState } from "react";
import PageHeader from "../components/ui/PageHeader";
import KpiCard from "../components/ui/KpiCard";
import Pagination from "../components/ui/Pagination";
import Modal from "../components/ui/Modal";
import Menu from "../components/ui/Menu";
import Icon from "../components/ui/Icon";
import { useData } from "../store/useData";
import { useToast } from "../store/toast-context";
import { useRoute, navigate } from "../lib/router";
import { formatNPR, formatAmount, formatNumber } from "../lib/format";
import { stockStatus, STOCK_LABEL } from "../lib/inventory";

const PAGE_SIZE = 8;
const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "in", label: "In Stock" },
  { key: "low", label: "Low Stock" },
  { key: "out", label: "Out of Stock" },
];
const SORTS = {
  name: { label: "Name (A–Z)", fn: (a, b) => a.name.localeCompare(b.name) },
  stockAsc: { label: "Stock: low to high", fn: (a, b) => a.stock - b.stock },
  stockDesc: { label: "Stock: high to low", fn: (a, b) => b.stock - a.stock },
  value: {
    label: "Retail value",
    fn: (a, b) => b.stock * b.price - a.stock * a.price,
  },
};
const BADGE = { in: "green", low: "amber", out: "red" };

function HardwareModal({ item, onClose, onSave }) {
  const editing = Boolean(item);
  const [form, setForm] = useState(() => ({
    name: item?.name ?? "",
    code: item?.code ?? "",
    price: item ? String(item.price) : "",
    costPrice: item ? String(item.costPrice) : "",
    stock: item ? String(item.stock) : "0",
    restockLevel: item ? String(item.restockLevel) : "10",
  }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");
  const set = (key) => (event) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = "Enter a hardware name.";
    if (!form.code.trim()) next.code = "Enter a code.";
    const num = (key, min = 0) => {
      const value = Number(form[key]);
      if (form[key] === "" || !Number.isFinite(value) || value < min)
        next[key] = "Enter a valid number.";
      return value;
    };
    const price = num("price", 0.01);
    const costPrice = num("costPrice", 0.01);
    const stock = num("stock", 0);
    const restockLevel = num("restockLevel", 0);
    if (!next.stock && !Number.isInteger(stock))
      next.stock = "Enter a whole number.";
    if (!next.restockLevel && !Number.isInteger(restockLevel))
      next.restockLevel = "Enter a whole number.";
    if (!next.price && !next.costPrice && price < costPrice)
      next.price = "Price is below cost.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    setServerError("");
    try {
      await onSave({
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        price,
        costPrice,
        stock,
        restockLevel,
      });
    } catch (err) {
      setServerError(err.message);
      setSaving(false);
    }
  };

  const field = (key, label, props = {}) => (
    <label className={`field ${props.full ? "field--full" : ""}`}>
      <span className="field__label">{label}</span>
      <input
        className={`input ${errors[key] ? "input--error" : ""}`}
        value={form[key]}
        onChange={set(key)}
        {...props.input}
      />
      {errors[key] && <span className="field__error">{errors[key]}</span>}
    </label>
  );

  return (
    <Modal title={editing ? `Edit ${item.name}` : "Add Item"} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {serverError && (
          <div className="banner banner--error">
            <Icon name="alert" size={16} />
            {serverError}
          </div>
        )}
        <div className="form-grid">
          {field("name", "Name", { full: true, input: { autoFocus: true } })}
          {field("code", "Code", { input: { placeholder: "KHT-XXX-00" } })}
          {field("price", "Price (NPR)", {
            input: {
              type: "number",
              min: 0,
              step: "0.01",
              inputMode: "decimal",
            },
          })}
          {field("costPrice", "Cost Price (NPR)", {
            input: {
              type: "number",
              min: 0,
              step: "0.01",
              inputMode: "decimal",
            },
          })}
          {field("stock", "Stock", {
            input: { type: "number", min: 0, step: 1, inputMode: "numeric" },
          })}
          {field("restockLevel", "Restock Level", {
            input: { type: "number", min: 0, step: 1, inputMode: "numeric" },
          })}
        </div>
        <div className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--dark" disabled={saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Add Item"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Inventory() {
  const { inventory, addHardware, updateHardware, removeHardware } = useData();
  const toast = useToast();
  const { params } = useRoute();
  const [status, setStatus] = useState(() =>
    STATUS_FILTERS.some((f) => f.key === params.get("status"))
      ? params.get("status")
      : "all",
  );
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("name");
  const [page, setPage] = useState(1);
  const [checked, setChecked] = useState(new Set());
  const [modal, setModal] = useState(null); // {mode:'edit'|'delete', item?, ids?}
  const [busy, setBusy] = useState(false);

  const totals = useMemo(
    () => ({
      cost: inventory.reduce((a, i) => a + i.stock * i.costPrice, 0),
      retail: inventory.reduce((a, i) => a + i.stock * i.price, 0),
      alerts: inventory.filter((i) => stockStatus(i) !== "in").length,
    }),
    [inventory],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inventory
      .filter((i) => status === "all" || stockStatus(i) === status)
      .filter(
        (i) => !q || `${i.id} ${i.name} ${i.code}`.toLowerCase().includes(q),
      )
      .sort(SORTS[sort].fn);
  }, [inventory, status, query, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const allOnPage = rows.length > 0 && rows.every((r) => checked.has(r.id));

  const resetPage = (fn) => (value) => {
    fn(value);
    setPage(1);
  };
  const toggleRow = (id) =>
    setChecked((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  const togglePage = () =>
    setChecked((prev) => {
      const n = new Set(prev);
      rows.forEach((r) => (allOnPage ? n.delete(r.id) : n.add(r.id)));
      return n;
    });

  const save = async (data) => {
    if (modal.item) {
      await updateHardware(modal.item.id, data);
      toast(`${data.name} updated.`);
    } else {
      await addHardware(data);
      toast(`${data.name} added.`);
    }
    setModal(null);
  };

  const confirmDelete = async () => {
    setBusy(true);
    try {
      await removeHardware(modal.ids);
      toast(
        `${modal.ids.length} ${modal.ids.length === 1 ? "item" : "items"} removed.`,
      );
      setChecked(new Set());
      setModal(null);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Inventory"
        actions={
          <button
            type="button"
            className="btn btn--dark"
            onClick={() => setModal({ mode: "add" })}
          >
            <Icon name="plus" size={15} /> Add Item
          </button>
        }
      />

      <div className="grid-3">
        <KpiCard
          label="Stock Cost"
          value={formatNPR(totals.cost, { decimals: 0 })}
          icon="receipt"
        />
        <KpiCard
          tone="green"
          label="Retail Value"
          value={formatNPR(totals.retail, { decimals: 0 })}
          icon="tag"
        />
        <KpiCard
          tone="gold"
          label="Low Stock Alerts"
          value={`${totals.alerts} ${totals.alerts === 1 ? "item" : "items"}`}
          icon="alert"
        />
      </div>

      <div className="toolbar toolbar--spaced">
        <label className="search">
          <Icon name="search" size={16} />
          <input
            className="input"
            type="search"
            placeholder="Search hardware or code…"
            value={query}
            onChange={(e) => resetPage(setQuery)(e.target.value)}
            aria-label="Search inventory"
          />
        </label>
        <div className="pill-group">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`pill ${status === f.key ? "is-active" : ""}`}
              onClick={() => resetPage(setStatus)(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="toolbar__right">
          <select
            className="select select--compact"
            value={sort}
            onChange={(e) => resetPage(setSort)(e.target.value)}
            aria-label="Sort by"
          >
            {Object.entries(SORTS).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {checked.size > 0 && (
        <div className="bulkbar" role="region" aria-label="Bulk actions">
          <strong>{checked.size} selected</strong>
          <button
            type="button"
            className="btn btn--ghost btn--sm btn--danger"
            onClick={() => setModal({ mode: "delete", ids: [...checked] })}
          >
            <Icon name="trash" size={14} /> Delete
          </button>
          <button
            type="button"
            className="link-btn"
            onClick={() => setChecked(new Set())}
          >
            Clear
          </button>
        </div>
      )}

      <div className="table-card">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 40 }}>
                  <input
                    type="checkbox"
                    checked={allOnPage}
                    onChange={togglePage}
                    aria-label="Select all on this page"
                  />
                </th>
                <th>ID</th>
                <th>Name</th>
                <th>Code</th>
                <th className="num">Price (NPR)</th>
                <th className="num">Cost Price (NPR)</th>
                <th className="num">Stock</th>
                <th className="num">Restock Level</th>
                <th>Status</th>
                <th style={{ width: 56 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => {
                const st = stockStatus(item);
                return (
                  <tr key={item.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={checked.has(item.id)}
                        onChange={() => toggleRow(item.id)}
                        aria-label={`Select ${item.name}`}
                      />
                    </td>
                    <td className="mono">{item.id}</td>
                    <td>
                      <p className="cell-title">{item.name}</p>
                    </td>
                    <td className="mono">{item.code}</td>
                    <td className="num">{formatAmount(item.price)}</td>
                    <td className="num">{formatAmount(item.costPrice)}</td>
                    <td className="num">{formatNumber(item.stock)}</td>
                    <td className="num">{formatNumber(item.restockLevel)}</td>
                    <td>
                      <span className={`badge badge--${BADGE[st]}`}>
                        <span className="dot" />
                        {STOCK_LABEL[st]}
                      </span>
                    </td>
                    <td>
                      <Menu
                        trigger={({ toggle, props }) => (
                          <button
                            type="button"
                            className="icon-btn icon-btn--sm"
                            onClick={toggle}
                            aria-label={`Actions for ${item.name}`}
                            {...props}
                          >
                            <Icon name="dots" size={18} />
                          </button>
                        )}
                      >
                        {(close) => (
                          <>
                            <button
                              type="button"
                              className="menu__item"
                              role="menuitem"
                              disabled={item.stock <= 0}
                              onClick={() => {
                                close();
                                navigate(
                                  `/transactions/new?item=${encodeURIComponent(item.id)}`,
                                );
                              }}
                            >
                              <Icon name="swap" size={15} /> Record sale
                            </button>
                            <button
                              type="button"
                              className="menu__item"
                              role="menuitem"
                              onClick={() => {
                                close();
                                setModal({ mode: "edit", item });
                              }}
                            >
                              <Icon name="edit" size={15} /> Edit details
                            </button>
                            <button
                              type="button"
                              className="menu__item menu__item--danger"
                              role="menuitem"
                              onClick={() => {
                                close();
                                setModal({ mode: "delete", ids: [item.id] });
                              }}
                            >
                              <Icon name="trash" size={15} /> Delete
                            </button>
                          </>
                        )}
                      </Menu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <p className="table-empty">
              {inventory.length === 0
                ? "No hardware yet."
                : "No hardware matches your filters."}
            </p>
          )}
        </div>
        <div className="table-foot">
          <span>
            {filtered.length === 0
              ? "Showing 0 items"
              : `Showing ${(safePage - 1) * PAGE_SIZE + 1}–${(safePage - 1) * PAGE_SIZE + rows.length} of ${filtered.length} items`}
          </span>
          <Pagination
            page={safePage}
            totalPages={totalPages}
            onChange={setPage}
          />
        </div>
      </div>

      {(modal?.mode === "edit" || modal?.mode === "add") && (
        <HardwareModal
          item={modal?.item}
          onClose={() => setModal(null)}
          onSave={save}
        />
      )}
      {modal?.mode === "delete" && (
        <Modal title="Delete hardware?" onClose={() => setModal(null)}>
          <p className="modal__text">
            {modal.ids.length === 1
              ? "This item"
              : `These ${modal.ids.length} items`}{" "}
            will be removed from inventory. Past transactions are kept in the
            ledger.
          </p>
          <div className="modal__foot">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setModal(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--dark btn--danger-solid"
              onClick={confirmDelete}
              disabled={busy}
            >
              {busy ? "Deleting…" : "Delete"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
