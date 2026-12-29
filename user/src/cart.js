import { inr } from "../money";
export const cartKey = () =>
  "cart-" + JSON.parse(localStorage.getItem("user") || "{}")._id;
