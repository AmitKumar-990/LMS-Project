export const cartKey = () =>
  "cart-" + JSON.parse(localStorage.getItem("user") || "{}")._id;
export const items = () => JSON.parse(localStorage.getItem(cartKey()) || "[]");
