export function buyerLocale(value: unknown): "en" | "zh-CN" {
  if (typeof value === "string" && /^zh(?:-hans(?:-[a-z]{2})?|-(?:cn|sg|my))?$/i.test(value.trim().replaceAll("_", "-"))) {
    return "zh-CN";
  }
  return "en";
}

const english = {
  documentTitle: "SIQO Checkout",
  checkout: "Checkout",
  poweredBy: "Powered by",
  payingWith: "Pay with crypto",
  chooseAsset: "Choose a coin and network before continuing to SIQO.",
  assetChoice: "Payment method",
  assetLabel: "Cryptocurrency and network",
  unavailable: "Crypto payments are temporarily unavailable. Return to checkout to choose another payment method.",
  invalidAsset: "This option is no longer available. Choose another coin and network.",
  paymentFailed: "SIQO could not start your payment. Try again or return to checkout.",
  summary: "Order summary",
  orderTotal: "Order total",
  continueToSiqo: "Continue to SIQO",
  submitting: "Connecting to SIQO…",
  handoff: "Complete your payment on SIQO’s hosted page.",
  returnToCheckout: "Return to checkout",
  testMode: "Test mode",
  noRealFunds: "This payment session uses the sandbox.",
  waiting: "Waiting for confirmation",
  checkingPayment: "Checking payment status",
  checkingHelp: "This page checks for confirmation automatically and takes you back to Shopify when an update is available.",
  checkAgain: "Check again",
  refreshing: "Checking…",
};

const simplifiedChinese: typeof english = {
  documentTitle: "SIQO 结账",
  checkout: "结账",
  poweredBy: "技术支持",
  payingWith: "使用加密货币支付",
  chooseAsset: "选择加密货币和网络，然后前往 SIQO。",
  assetChoice: "支付方式",
  assetLabel: "加密货币和网络",
  unavailable: "加密货币支付暂不可用。请返回结账页面选择其他支付方式。",
  invalidAsset: "此选项已不可用。请选择其他加密货币和网络。",
  paymentFailed: "SIQO 无法发起支付。请重试或返回结账页面。",
  summary: "订单摘要",
  orderTotal: "订单总额",
  continueToSiqo: "前往 SIQO",
  submitting: "正在连接 SIQO…",
  handoff: "在 SIQO 托管的页面上完成支付。",
  returnToCheckout: "返回结账",
  testMode: "测试模式",
  noRealFunds: "此支付使用沙盒环境。",
  waiting: "等待支付确认",
  checkingPayment: "正在确认支付状态",
  checkingHelp: "此页面会自动查询支付状态，并在状态更新后带您返回 Shopify。",
  checkAgain: "重新查询",
  refreshing: "正在查询…",
};

export function buyerCopy(locale: unknown) {
  return buyerLocale(locale) === "zh-CN" ? simplifiedChinese : english;
}
