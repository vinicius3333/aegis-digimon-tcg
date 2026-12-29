export function getCareerProductName(productId: string): string {
  return productId.replace(/^BT0?(\d+)-0?(\d+)-V/, "BT$1-$2 v");
}
