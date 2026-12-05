import { describe, it, expect } from "vitest";
import type { Invoice, Order, Payment, Product, Customer } from "@/types";
import { EMPTY_DATA } from "@/lib/storage";
import {
  invoiceStatus,
  paidAmountForInvoice,
  applyInventoryForOrder,
  applyCustomerSpend,
} from "@/lib/business";
import { calcLineTotals, todayIsoDate } from "@/lib/utils";

const product = (over: Partial<Product> = {}): Product => ({
  id: "p1",
  name: "P",
  sku: "",
  category: "",
  description: "",
  purchasePrice: 1,
  sellingPrice: 2,
  stock: 10,
  lowStockThreshold: 5,
  supplierId: "",
  ...over,
});

const invoice = (over: Partial<Invoice> = {}): Invoice => ({
  id: "i1",
  invoiceNumber: "INV-1",
  customerId: "c1",
  items: [],
  subtotal: 100,
  discount: 0,
  tax: 0,
  total: 100,
  issueDate: todayIsoDate(),
  dueDate: "2099-01-01",
  paymentStatus: "unpaid",
  notes: "",
  ...over,
});

const payment = (amount: number, over: Partial<Payment> = {}): Payment => ({
  id: "pay1",
  customerId: "c1",
  invoiceId: "i1",
  amount,
  method: "cash",
  date: todayIsoDate(),
  reference: "",
  notes: "",
  ...over,
});

describe("invoiceStatus", () => {
  it("classifies unpaid, partial, paid and overdue", () => {
    expect(invoiceStatus(invoice({}), [])).toBe("unpaid");
    expect(invoiceStatus(invoice({}), [payment(50)])).toBe("partial");
    expect(invoiceStatus(invoice({}), [payment(100)])).toBe("paid");
    expect(invoiceStatus(invoice({ dueDate: "2000-01-01" }), [])).toBe("overdue");
  });

  it("treats amounts within tolerance as paid", () => {
    expect(invoiceStatus(invoice({}), [payment(99.995)])).toBe("paid");
  });

  it("reports a partially-paid overdue invoice as overdue", () => {
    const status = invoiceStatus(invoice({ dueDate: "2000-01-01" }), [payment(50)]);
    expect(status).toBe("overdue");
  });
});

describe("paidAmountForInvoice", () => {
  it("sums payments for the given invoice only", () => {
    const payments: Payment[] = [
      payment(40, { id: "a", invoiceId: "i1" }),
      payment(60, { id: "b", invoiceId: "i1" }),
      payment(999, { id: "c", invoiceId: "other" }),
    ];
    expect(paidAmountForInvoice(payments, "i1")).toBe(100);
  });
});

describe("calcLineTotals", () => {
  it("applies discount, tax and money rounding", () => {
    const totals = calcLineTotals(
      [
        { quantity: 3, unitPrice: 1.01 },
        { quantity: 2, unitPrice: 1.01 },
      ],
      1,
      10,
    );
    expect(totals.subtotal).toBe(5.05);
    expect(totals.discount).toBe(1);
    expect(totals.tax).toBe(0.41);
    expect(totals.total).toBe(4.46);
  });
});

describe("applyInventoryForOrder", () => {
  const pending: Order = {
    id: "o1",
    orderNumber: "ORD-1",
    customerId: "c1",
    items: [{ productId: "p1", name: "P", quantity: 3, unitPrice: 2 }],
    subtotal: 6,
    discount: 0,
    tax: 0,
    total: 6,
    paymentStatus: "unpaid",
    status: "pending",
    date: todayIsoDate(),
    notes: "",
    inventoryApplied: false,
  };

  it("does not change stock while pending", () => {
    const r = applyInventoryForOrder([product({ id: "p1", stock: 10 })], pending);
    expect(r.products[0].stock).toBe(10);
  });

  it("deducts stock on completion and restores on cancel", () => {
    let r = applyInventoryForOrder([product({ id: "p1", stock: 10 })], { ...pending, status: "completed" });
    expect(r.products[0].stock).toBe(7);
    expect(r.order.inventoryApplied).toBe(true);

    r = applyInventoryForOrder(r.products, { ...r.order, status: "cancelled" }, r.order);
    expect(r.products[0].stock).toBe(10);
  });

  it("is idempotent when completing an already-completed order", () => {
    let r = applyInventoryForOrder([product({ id: "p1", stock: 10 })], { ...pending, status: "completed" });
    r = applyInventoryForOrder(r.products, { ...r.order, status: "completed" }, r.order);
    expect(r.products[0].stock).toBe(7);
  });
});

describe("applyCustomerSpend", () => {
  it("sums payments per customer", () => {
    const data = structuredClone(EMPTY_DATA);
    data.customers = [
      customer("c1"),
      customer("c2"),
    ] as Customer[];
    data.payments = [
      payment(100, { invoiceId: "i1", customerId: "c1" }),
      payment(50, { invoiceId: "i2", customerId: "c1" }),
      payment(20, { invoiceId: "i3", customerId: "c2" }),
    ];
    const out = applyCustomerSpend(data);
    const c1 = out.customers.find((c) => c.id === "c1")!;
    const c2 = out.customers.find((c) => c.id === "c2")!;
    expect(c1.totalSpent).toBe(150);
    expect(c2.totalSpent).toBe(20);
  });
});

function customer(id: string): Customer {
  return {
    id,
    name: id,
    company: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
    tags: [],
    status: "customer",
    createdAt: "",
    lastInteraction: "",
    totalSpent: 0,
  };
}
