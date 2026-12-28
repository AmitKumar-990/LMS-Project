const formatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
export const inr = (value) => formatter.format(value);
export const netSales = (payments) =>
  payments.reduce((total, p) => total + p.netPaise, 0) / 100;
