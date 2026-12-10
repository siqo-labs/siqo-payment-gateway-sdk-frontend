# SIQO Test Shop Shopify theme

Use the theme only on the confirmed Shopify development store.

1. Create and translate the test products using the fixture instructions in [../fixtures/](../fixtures/). Publish them to the Online Store channel. Use the store's existing test shipping setup or add a dev-only rate that covers the acceptance address.
2. Publish English and Chinese (Simplified) in **Settings → Languages**, and enable both for the development store's market. Shopify serves the storefront locale files and the stored product translations separately.
3. From this folder, run `shopify theme check` and then `shopify theme dev --store <confirmed-development-store.myshopify.com>`. Open the development theme preview. Keep the live theme untouched.
4. The theme ships in dark red. Use **Customize → Theme settings → Colors → Color scheme** to switch between SIQO Dark Red and SIQO Light.
5. Open the catalog, add a product and update its quantity. Switch to the other language in the cart and check that the item, quantity, currency, and subtotal are preserved. Proceed using native hosted checkout. Select SIQO only if it is enabled in test mode on the confirmed store.
6. Verify the SIQO handoff, cancellation, pending display, and eventual native order status after verified sandbox settlement. A Shopify test gateway can verify the native theme-to-checkout connection independently.

Verify at 375, 768, 1024, and 1440 px in both languages and check both schemes.

The theme is independent of the offsite payments app. See the [app README](../README.md) for the SIQO server setup.
