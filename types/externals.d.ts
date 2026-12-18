declare module 'jsbarcode' {
  function JsBarcode(element: SVGElement | HTMLCanvasElement | HTMLImageElement | string, data: string, options?: Record<string, any>): void;
  export = JsBarcode;
}
