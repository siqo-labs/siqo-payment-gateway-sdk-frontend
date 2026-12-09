const platforms = {
  woocommerce: {
    name: "WooCommerce",
    checkout: "Choose a network for the SIQO payment method in WooCommerce checkout.",
    paid: "Processing · paid",
    cancelled: "Cancelled · unpaid",
  },
  shopify: {
    name: "Shopify",
    checkout: "Select SIQO as the payment method in Shopify checkout and continue to the SIQO buyer page.",
    paid: "Paid",
    cancelled: "No successful payment",
  },
};

const requestedPlatform = new URLSearchParams(location.search).get("platform");
const platform = requestedPlatform === "shopify" ? "shopify" : "woocommerce";
const copy = platforms[platform];
const title = `${copy.name} checkout demo`;
const guide = `${platform}.html`;

document.title = `${title} | SIQO`;
document.querySelector("#demo-title").textContent = title;
document.querySelector(`nav a[href="${guide}"]`).setAttribute("aria-current", "location");
const guideLink = document.querySelector("#return-guide");
guideLink.href = guide;
guideLink.textContent = `Back to the ${copy.name} setup guide`;

const demo = document.querySelector("#demo");
const heading = document.querySelector("#step-title");
const description = document.querySelector("#step-description");
const form = document.querySelector("#checkout-form");
const assetField = document.querySelector("#asset-field");
const asset = document.querySelector("#asset");
const paymentActions = document.querySelector("#payment-actions");
const resultActions = document.querySelector("#result-actions");
let stage = "checkout";

function show(next, title, message, focus = true) {
  stage = next;
  heading.textContent = title;
  description.textContent = message;
  form.hidden = next !== "checkout" && next !== "choose";
  assetField.hidden = next !== "choose" && platform === "shopify";
  paymentActions.hidden = next !== "payment";
  resultActions.hidden = next !== "result";
  if (focus) heading.focus();
}

function start(focus) {
  form.reset();
  show("checkout", `${copy.name} checkout`, copy.checkout, focus);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (platform === "shopify" && stage === "checkout") {
    show("choose", "Choose a payment network", "Choose the cryptocurrency network on the SIQO buyer page.");
    return;
  }
  show("payment", "SIQO payment page", `The sample order is MYR 19.00. Try paying with ${asset.value}, or cancel to see the unpaid result.`);
});

document.querySelector("#complete").addEventListener("click", () => {
  show("result", "Simulated payment confirmed", `${copy.name} result: ${copy.paid}.`);
});
document.querySelector("#cancel").addEventListener("click", () => {
  show("result", "Simulated payment cancelled", `${copy.name} result: ${copy.cancelled}.`);
});
document.querySelector("#restart").addEventListener("click", () => start(true));
demo.hidden = false;
start(false);
