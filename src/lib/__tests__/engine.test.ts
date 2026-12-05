import { describe, it, expect } from "vitest";
import type { AppData, Product, Automation } from "@/types";
import { EMPTY_DATA } from "@/lib/storage";
import { runAutomations } from "@/lib/automation/engine";

const base = (): AppData => structuredClone(EMPTY_DATA);

const product = (over: Partial<Product> = {}): Product => ({
  id: "p1",
  name: "P",
  sku: "",
  category: "",
  description: "",
  purchasePrice: 1,
  sellingPrice: 2,
  stock: 3,
  lowStockThreshold: 5,
  supplierId: "",
  ...over,
});

const automation = (over: Partial<Automation> = {}): Automation => ({
  id: "a1",
  name: "Auto",
  enabled: true,
  trigger: "stock.below_threshold",
  action: "create_notification",
  actionTitle: "Alert",
  actionBody: "",
  createdAt: "",
  ...over,
});

describe("runAutomations", () => {
  it("de-duplicates low-stock alerts across stock levels", () => {
    let data = base();
    data.products = [product({ stock: 3 })];
    data.automations = [automation()];

    let r = runAutomations(data);
    expect(r.notifications.filter((n) => n.type === "low_stock").length).toBe(1);

    // Stock drops further: the alert must not be duplicated.
    r = runAutomations({ ...r, products: [product({ stock: 2 })] });
    expect(r.notifications.filter((n) => n.type === "low_stock").length).toBe(1);
  });

  it("fires the overdue-invoice automation once per invoice", () => {
    let data = base();
    data.invoices = [
      {
        id: "i1",
        invoiceNumber: "INV-1",
        customerId: "c1",
        items: [],
        subtotal: 100,
        discount: 0,
        tax: 0,
        total: 100,
        issueDate: "2020-01-01",
        dueDate: "2020-01-02",
        paymentStatus: "unpaid",
        notes: "",
      },
    ];
    data.automations = [automation({ id: "a2", trigger: "invoice.overdue" })];

    let r = runAutomations(data);
    expect(r.notifications.filter((n) => n.signature === "invoice.overdue:i1").length).toBe(1);

    r = runAutomations(r);
    expect(r.notifications.filter((n) => n.signature === "invoice.overdue:i1").length).toBe(1);
  });

  it("caps the notification list", () => {
    let data = base();
    data.products = Array.from({ length: 300 }, (_, i) => product({ id: `p${i}`, stock: 1 }));
    data.automations = [automation()];
    const r = runAutomations(data);
    expect(r.notifications.length).toBeLessThanOrEqual(200);
  });
});
