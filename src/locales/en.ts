// src/locales/en.ts
const en = {
  translation: {
    // We will add keys here as we extract them
    welcome: "Welcome",
    // Example Key: Navbar Links
    navHome: "Home",
    navCatalogue: "Catalogue",
    navContact: "Contact",
    // Example Key: Footer
    footerCopyright: "© {{year}} Tulip Wear by Wiam. All rights reserved.", // Example with interpolation
    // ... more keys will be added
    errorLoadingProducts: "Error loading products",
    heroTitle: "Tulip wear by wiam", // Keep as is or translate if desired
    heroSubtitle: "Dress up like a princess",
    heroButton: "Discover the Collection",
    searchTitle: "Search for Items",
    searchNoResults: "No matches.",
    searchResultsCount: "Found {{count}} matches.", // {{count}} is for interpolation
    loadingProducts: "Loading products...",
    productGridTitleResults: "Search Results",
    productGridTitlePopular: "Our Popular Items",
    categoriesTitle: "Browse by Category",
    catalogueTitle: "Our Catalogue",
    catalogueSubtitle: "Explore our complete collection of elegant clothing and accessories.",
    catalogueSearchNoResults: "No items found.", // Use general key if same as Index page
    catalogueSearchResultsCount: "{{count}} item(s) found.", // Use general key if same
    catalogueCategoryAll: "All",
    catalogueLoadingProducts: "Loading products...", // Use general key if same
    catalogueGridTitleResults: "Search Results", // Use general key if same
    catalogueGridTitleCategory: "Items - {{category}}", // Title when category is selected
    catalogueGridTitleAll: "All Our Items", // Title when no category/search
    // Product Card Specific
    productCardSeeDetails: "See details",
    currencySymbol: "DA",
    orderFormGoBack: "← Go back",
    orderFormTitle: "Order: {{productName}}", // Interpolate product name
    orderFormUnitPrice: "(Unit Price)",
    orderFormAvailableSizes: "Available Sizes: {{sizes}}", // Interpolate sizes string
    orderFormAvailableColors: "Available Colors: {{colors}}", // Interpolate colors string
    orderFormNoColors: "No specific colors listed for this product.",
    orderFormConfigureItemsTitle: "Configure Items",
    orderFormLabelSize: "Size *",
    orderFormErrorSizeRequired: "Size required",
    orderFormPlaceholderSize: "Select size",
    orderFormLabelColor: "Color *",
    orderFormErrorColorRequired: "Color required",
    orderFormPlaceholderColor: "Select color",
    orderFormNoProductColors: "N/A", // Text when product has no colors listed
    orderFormLabelQuantity: "Quantity *",
    orderFormErrorQuantityMin: "Min 1",
    orderFormAddItemButton: "Add Item Configuration",
    orderFormContactAddressTitle: "Contact & Address",
    orderFormLabelFullName: "Full Name *",
    orderFormPlaceholderFullName: "Enter your full name",
    orderFormErrorFullNameRequired: "Full name is required",
    orderFormLabelPhone: "Phone Number *",
    orderFormPlaceholderPhone: "Enter your 10-digit phone number",
    orderFormErrorPhoneRequired: "Phone number is required",
    orderFormErrorPhonePattern: "Invalid phone number (10 digits)",
    orderFormLabelWilaya: "Wilaya *",
    orderFormPlaceholderWilaya: "Select Wilaya",
    orderFormErrorWilayaRequired: "Wilaya is required",
    orderFormLabelDaira: "Daira *",
    orderFormPlaceholderDaira: "Select Daira",
    orderFormErrorDairaRequired: "Daira is required",
    orderFormLabelCommune: "Commune *",
    orderFormPlaceholderCommune: "Select Commune",
    orderFormErrorCommuneRequired: "Commune is required",
    orderFormDeliveryMethodTitle: "Delivery Method *",
    orderFormErrorDeliveryMethodRequired: "Please select a delivery method",
    orderFormDeliveryMethodHome: "Home Delivery",
    orderFormDeliveryMethodDesk: "Desk Delivery (Stop Desk)",
    orderFormDeliveryMethodInfo: "Select Wilaya to enable delivery options.",
    orderFormSummaryTitle: "Order Summary",
    orderFormSummaryProducts: "Products Total:",
    orderFormSummaryDeliveryFee: "Delivery Fee:",
    orderFormSummaryPlaceholderFee: "(Select Wilaya & Method)",
    orderFormSummaryTotal: "Total Price:",
    orderFormSummaryDeliveryTime: "Expect Delivery in 7-10 days", // Delivery time text
    orderFormSubmitButton: "Confirm Order",
    orderFormSubmittingButton: "Submitting Order...",
    orderFormSuccessTitle: "Ordered Successfully!",
    orderFormSuccessOrderId: "Order number: {{orderId}}", // Interpolate ID
    orderFormSuccessInfo: "We will call you later to confirm your order.",
    orderFormPdfGenerating: "Generating...",
    orderFormPdfDownload: "Download Receipt (PDF)",
    orderFormPdfHomeButton: "Go To Home",
    orderFormAlertAddItem: "Please add at least one item.",
    orderFormAlertSelectDelivery: "Please select a delivery method.",
    orderFormAlertAddressError: "Error finding complete address details.",
    orderFormAlertSubmitError: "Error submitting order.",
    receiptTitle: "Order Receipt",
    receiptSubtitle: "Thank you for your purchase!",
    receiptOrderSummaryTitle: "Order Summary",
    receiptCustomerInfoTitle: "Customer Information",
    receiptDeliveryAddressTitle: "Delivery Address",
    receiptItemsOrderedTitle: "Items Ordered",
    receiptFooterThanks: "Thank you for your order!",
    receiptFooterContact: "Questions? Contact us at [Your Contact Info]", // Replace placeholder
    receiptDeliveryTime: "Expect delivery in 7-10 days",
    productDetailLoading: "Loading product...", // More specific than 'Loading products...'
    productDetailErrorNotFound: "Product not found",
    productDetailErrorLoading: "Error loading product details", // More specific
    productDetailDescriptionTitle: "Description",
    productDetailSizesTitle: "Available sizes",
    productDetailColorsTitle: "Available colors",
    productDetailOrderButton: "Order Now",
    productDetailCartButton: "Add to Cart",
    productDetailCartRemoveButton: "Remove from Cart",
    productDetailCartSuccess: "Product added to cart successfully!",
    productDetailCartFailure: "Failed to add product to cart.",
    productGridNoProducts: "No products to display in this section.",
    stockErrorMessage: "Your order exceeded the the number of piece in our of stock",
    outOfStock: "Out of stock",
    availablestock: "Available stock",
    cartPageStockErrorInsufficient: "Insufficient stock for {{productName}}. You ordered {{orderedQuantity}}, but only {{availableStock}} are available.",
    orderFormPaymentMethodTitle: "Payment Method",
    orderFormPaymentMethodCash: "Cash on Delivery",
    orderFormPaymentMethodCard: "BaridiMob",
    orderFormPaymentMethodCcp: "CCP",
    orderFormPaymentMethodError: "Please select a payment method",
    orderFormPaymentMethodInfo: "Choose the payment method that suits you.",
    orderFormPaymentMethodErrorRequired: "Please select a payment method",
    orderFormAlertSelectPayment: "Please select a payment method.",
    summerSaleTitle: "Summer Collection will be available starting from next week",
    stayTuned: "Stay Tuned!",

  },
};
export default en;