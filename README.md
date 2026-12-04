# bizd-selectrange

SAPUI5 single-field From/To range picker: **one field** that opens a popover with From and To inputs (with optional Value Help and `code (name)` display), plus Clear / Cancel / Apply.

UI5 library name: **`bizd.selectrange`** · control: **`bizd.selectrange.SelectRangePicker`**

---

## Use it in a UI5 app

### 1. Install and wire the library (once per app)

```bash
npm install @bizd/selectrange
```

In `ui5.yaml`, include the dependency in `builder.settings.includeDependency` so `ui5 build` copies it to `dist/resources/bizd/selectrange`:

```yaml
builder:
  settings:
    includeDependency:
      - bizd.selectrange
```

In `webapp/index.html`, map `bizd.selectrange` in `data-sap-ui-resourceroots`:

```html
data-sap-ui-resourceroots='{"my.app": "./", "bizd.selectrange": "./resources/bizd/selectrange"}'
```

### 2. Use it in any view

```xml
<mvc:View xmlns:mvc="sap.ui.core.mvc" xmlns:m="sap.m" xmlns:sr="bizd.selectrange">

    <m:Label text="Customer Code" labelFor="customerCodeFilter"/>
    <sr:SelectRangePicker
        id="customerCodeFilter"
        popupTitle="Customer Code Range"
        fromLabel="From Customer"
        toLabel="To Customer"
        rangeValueHelpRequest="onCustomerRangeValueHelp"/>
```

### 3. Read it and handle Value Help in the controller

```js
onCustomerRangeValueHelp: function (oEvent) {
    var sTarget = oEvent.getParameter("target"); // "from" | "to"
    var oPicker = this.byId("customerCodeFilter");
    // Open your Value Help dialog, then call:
    oPicker.setDraftValue(sTarget, oBP.CardCode, oBP.CardName);
}

// In loadData:
var oRange = this.byId("customerCodeFilter").getRange(); // { from: "C0001", to: "C0010" }
if (oRange.from && oRange.to) {
    if (oRange.from === oRange.to) {
        aFilters.push("CardCode eq '" + oRange.from + "'");
    } else {
        aFilters.push("CardCode ge '" + oRange.from + "' and CardCode le '" + oRange.to + "'");
    }
}
```

### Properties

| Property           | Type    | Default | Notes |
|--------------------|---------|---------|-------|
| `width`            | CSSSize | `100%`  | |
| `placeholder`      | string  | "Any code — pick a code or range" | |
| `popupTitle`       | string  | "Code Range" | |
| `fromLabel`        | string  | "From" | |
| `toLabel`          | string  | "To" | |
| `fromPlaceholder`  | string  | "Select From" | |
| `toPlaceholder`    | string  | "Select To" | |
| `hintText`         | string  | "Enter or pick From and To. Leave To empty for one item." | |
| `emptySummaryText` | string  | "No code selected — all codes" | |
| `rangeSeparator`   | string  | `" → "` | Separator between From and To in the summary/field |
| `valueHelpIconSrc` | URI     | `sap-icon://value-help` | |

### Develop and release

```bash
npm install
npm start       # demo page with live sources
npm run build   # builds dist/resources/bizd/selectrange
```
