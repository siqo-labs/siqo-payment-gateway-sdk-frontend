# Shopify sample catalog

Use the confirmed development store. Verify each SKU against [products.csv](products.csv) before importing and confirm that any matching SKU belongs to the specified handle. Shopify imports by handle, so preserve these handles and use **Overwrite products with matching handles** only for the existing test fixtures. Import to the Online Store channel. The prices are in the store's configured currency.

1. Create an automated collection with handle `siqo-test-shop` and the condition **Product tag is equal to siqo-demo**. Make the collection available on the development store's Online Store channel.
2. The import adds each product's image and alt text from the published integrations site. If an image is missing, upload its WebP from [theme assets](../theme/assets) in the product's Media section and set the alt text from the table below. Keep a single matching image per product when rerunning setup.
3. In Shopify settings, add Simplified Chinese for the development store. In Translate & Adapt, add the product translations below and translate the collection name to **测试商品**. Publish the language for the test market and verify it appears in the theme selector.
4. Confirm a native shipping rate is available for your test address and that the installed SIQO provider is available in test mode.

| SKU | 中文名称 | 中文描述 | Image | Image alt text |
| --- | --- | --- | --- | --- |
| SIQO-DEMO-01 | 桌垫 | 石墨灰桌垫，采用编织表面与缝线包边。 | desk-mat.webp | Graphite woven desk mat with stitched edges |
| SIQO-DEMO-02 | 旅行收纳包 | 黑色防撕裂收纳包，配有珊瑚红拉链头，可收纳随身小物。 | travel-pouch.webp | Black ripstop travel pouch with a coral zipper pull |
| SIQO-DEMO-03 | 保温水瓶 | 黑色不锈钢保温水瓶，配有旋盖与珊瑚红饰圈。 | insulated-bottle.webp | Black insulated stainless-steel bottle with a coral accent by the cap |

To remove the fixtures from the store, archive the three products with these SKUs and remove the test collection from the Online Store channel. This preserves the test order history.

[Shopify product CSV import](https://help.shopify.com/en/manual/products/import-export/import-products)
